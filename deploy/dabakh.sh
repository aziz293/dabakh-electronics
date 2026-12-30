#!/usr/bin/env bash
# Gestion du site sur le serveur. Sans argument : affiche l'aide.
set -euo pipefail

DIR=$(cd "$(dirname "$(readlink -f "$0")")/.." && pwd)
BACKUPS=${BACKUPS:-/var/backups/dabakh}
KEEP=14
cd "$DIR"

say() { printf '\n\033[1;32m%s\033[0m\n' "$*"; }
die() { printf '\n\033[1;31m%s\033[0m\n' "$*" >&2; exit 1; }
confirm() { local answer; read -rp "$1 (oui/non) " answer </dev/tty; [ "$answer" = oui ]; }
random() { openssl rand -hex "$1"; }
installed() { [ -f .env ] || die "Le site n'est pas encore installé. Lancez : $DIR/deploy/dabakh.sh installer"; }
setting() { sed -n "s/^$1=//p" .env; }

start() {
  say 'Construction du site (quelques minutes)…'
  docker compose build
  docker compose up -d --remove-orphans --wait --wait-timeout 300 || { docker compose logs --tail 40 api web; die 'Le démarrage a échoué. Les dernières lignes ci-dessus donnent la cause.'; }
  # Caddy ne relit pas sa configuration tout seul.
  docker compose exec -T dabakh-caddy caddy reload --config /etc/caddy/Caddyfile >/dev/null 2>&1 || docker compose restart dabakh-caddy
  docker image prune -f >/dev/null
}

check_dns() {
  local ip found
  ip=$(hostname -I | tr ' ' '\n' | grep -m1 -E '^[0-9]+\.') || true
  found=$(getent ahostsv4 "$1" | awk 'NR==1{print $1}') || true
  [ "$found" = "$ip" ] && return
  say "$1 pointe vers « ${found:-rien} », alors que ce serveur est $ip."
  echo "Chez votre vendeur de domaine, créez deux enregistrements A, pour « @ » et pour « www », vers $ip. Comptez de quelques minutes à quelques heures."
  confirm 'Continuer quand même ? Le HTTPS ne marchera pas avant.' || exit 1
}

shared() { [ -n "$(setting LOCAL_PORT)$(setting PROXY_NETWORK)" ]; }

# Conteneur Caddy d'un autre site qui reçoit déjà les visiteurs, et son réseau Docker.
front_caddy() {
  command -v docker >/dev/null || return 0
  docker ps --filter publish=443 --format '{{.Names}} {{.Image}}' | awk '$2 ~ /(^|\/)caddy(:|@|$)/ && $1 !~ /^dabakh-/ && !n++ { print $1 }'
}
front_network() { docker inspect -f '{{range $name, $_ := .NetworkSettings.Networks}}{{println $name}}{{end}}' "$1" | awk 'NF && $1 != "host" && $1 != "bridge" && !n++ { print $1 }'; }
# Lu dans le noyau (0A : en écoute), sans dépendre d'un outil qui peut manquer.
listening() {
  local table
  table=$(cat /proc/net/tcp /proc/net/tcp6 2>/dev/null) || [ -n "$table" ] || die 'Impossible de lire les ports utilisés.'
  awk -v port="$(printf ':%04X' "$1")" '$4 == "0A" && substr($2, length($2) - 4) == port { found = 1 } END { exit !found }' <<< "$table"
}

# Construire le site demande de la mémoire : à court, Linux pourrait arrêter l'autre site.
check_memory() {
  local free
  free=$(awk '/^(MemAvailable|SwapFree):/{sum+=$2} END{print int(sum/1024)}' /proc/meminfo)
  [ "$free" -ge 2500 ] || confirm "Il reste $free Mo de mémoire, 2500 sont conseillés pour construire le site. Continuer quand même ?" || exit 1
}

installer() {
  [ "$(id -u)" = 0 ] || die 'Lancez cette commande en tant que root.'
  check_memory
  if [ ! -f .env ]; then
    local domain email password port='' front network=''
    if listening 80 || listening 443; then
      say 'Ce serveur héberge déjà un site : il ne sera pas modifié.'
      front=$(front_caddy)
      if [ -n "$front" ]; then network=$(front_network "$front"); fi
      if [ -z "$network" ]; then
        port=8090
        while listening "$port"; do port=$((port + 1)); done
      fi
    fi
    read -rp 'Nom de domaine, sans https ni www (exemple : dabakh.com) : ' domain </dev/tty
    domain=$(echo "$domain" | tr 'A-Z' 'a-z' | sed -E 's#^https?://##; s#^www\.##; s#/.*$##; s#[[:space:]]##g')
    [[ $domain =~ ^([a-z0-9-]+\.)+[a-z]{2,}$ ]] || die 'Ce nom de domaine n’est pas valide.'
    read -rp 'E-mail de l’administrateur du site : ' email </dev/tty
    [[ $email =~ ^[A-Za-z0-9._+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$ ]] || die 'Cet e-mail n’est pas valide.'
    check_dns "$domain"
    password=$(random 10)
    install -m 600 /dev/null .env
    printf 'DOMAIN=%s\nADMIN_EMAIL=%s\nADMIN_PASSWORD=%s\nPOSTGRES_PASSWORD=%s\nJWT_SECRET=%s\n' "$domain" "$email" "$password" "$(random 24)" "$(random 32)" > .env
    if [ -n "$port" ]; then printf 'LOCAL_PORT=%s\nCOMPOSE_FILE=compose.yml:deploy/compose.partage.yml\n' "$port" >> .env; fi
    if [ -n "$network" ]; then printf 'PROXY_NETWORK=%s\nCOMPOSE_FILE=compose.yml:deploy/compose.partage-caddy.yml\n' "$network" >> .env; fi
  fi

  say 'Installation des outils…'
  export DEBIAN_FRONTEND=noninteractive
  apt-get update -qq
  apt-get install -y -qq ca-certificates curl git openssl cron >/dev/null
  if ! docker compose version >/dev/null 2>&1; then
    . /etc/os-release
    install -m 0755 -d /etc/apt/keyrings
    curl -fsSL "https://download.docker.com/linux/$ID/gpg" -o /etc/apt/keyrings/docker.asc
    chmod a+r /etc/apt/keyrings/docker.asc
    echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/$ID $VERSION_CODENAME stable" > /etc/apt/sources.list.d/docker.list
    chmod a+r /etc/apt/sources.list.d/docker.list
    apt-get update -qq
    apt-get install -y -qq docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin >/dev/null
  fi
  if ! shared; then
    apt-get install -y -qq ufw unattended-upgrades >/dev/null
    # Le port SSH réel d'abord, pour ne jamais se couper l'accès au serveur.
    local ssh
    for ssh in $(sshd -T 2>/dev/null | awk '$1=="port"{print $2}' | grep . || echo 22); do ufw allow "$ssh/tcp" >/dev/null; done
    ufw allow 80/tcp >/dev/null; ufw allow 443 >/dev/null
    ufw --force enable >/dev/null
  fi

  start
  ln -sf "$DIR/deploy/dabakh.sh" /usr/local/bin/dabakh
  install -d -m 700 "$BACKUPS"
  printf 'PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin\n15 3 * * * root /usr/local/bin/dabakh sauvegarder >> /var/log/dabakh-sauvegarde.log 2>&1\n' > /etc/cron.d/dabakh
  chmod 644 /etc/cron.d/dabakh

  if shared; then
    say 'Le site tourne, mais n’est pas encore visible depuis Internet.'
    if [ -n "$(setting PROXY_NETWORK)" ]; then echo 'Dernière étape : dabakh relier'
    else echo "Reliez $(setting DOMAIN) à http://127.0.0.1:$(setting LOCAL_PORT) dans le serveur web déjà en place, puis activez le HTTPS (voir README, « Serveur partagé »)."; fi
  else
    say 'Le site est en ligne.'
  fi
  echo "Boutique       : https://$(setting DOMAIN)"
  echo "Administration : https://$(setting DOMAIN)/admin"
  echo "E-mail         : $(setting ADMIN_EMAIL)"
  echo "Mot de passe   : $(setting ADMIN_PASSWORD)"
  echo 'Notez ce mot de passe dans un endroit sûr et ne le partagez pas.'
}

# Ajoute le domaine à la configuration du Caddy déjà en place. En cas d'erreur, elle est remise comme avant.
relier() {
  installed
  [ -n "$(setting PROXY_NETWORK)" ] || die 'Cette commande sert seulement quand un Caddy dans Docker reçoit déjà les visiteurs.'
  local front file domain names copy
  domain=$(setting DOMAIN)
  front=$(front_caddy)
  [ -n "$front" ] || die 'Le Caddy de l’autre site est introuvable. Est-il démarré ?'
  file=$(docker inspect -f '{{range .Mounts}}{{if eq .Destination "/etc/caddy/Caddyfile"}}{{.Source}}{{else if eq .Destination "/etc/caddy"}}{{.Source}}/Caddyfile{{end}}{{end}}' "$front")
  [ -f "$file" ] || die "Le fichier Caddyfile de $front n'est pas sur ce serveur : il faut modifier son projet."
  docker exec "$front" cat /etc/caddy/Caddyfile | cmp -s - "$file" || die "$file a changé depuis le démarrage de $front. Rien n'a été modifié : voyez d'abord cette différence."
  grep -qF "$domain" "$file" && die "$domain est déjà dans $file."
  check_dns "$domain"
  names=$domain
  if getent ahostsv4 "www.$domain" >/dev/null; then names="$domain, www.$domain"; fi

  echo "À la fin de $file, ce bloc sera ajouté :"
  local block
  block=$(printf '\n# Boutique Dabakh Electronics\n%s {\n\treverse_proxy dabakh-site:80\n}' "$names")
  echo "$block"
  confirm "Continuer ? Le site actuel reste en ligne." || exit 1
  install -d -m 700 "$BACKUPS"
  copy="$BACKUPS/Caddyfile-avant-$(date +%Y-%m-%d-%H%M%S)"
  cp "$file" "$copy"
  # Écrit dans le même fichier, sans le remplacer : le conteneur ne suit que celui-là.
  printf '%s\n' "$block" >> "$file"
  if ! docker exec "$front" caddy validate --config /etc/caddy/Caddyfile >/dev/null 2>&1 || ! docker exec "$front" caddy reload --config /etc/caddy/Caddyfile; then
    cat "$copy" > "$file"
    die 'Caddy a refusé ce changement. Sa configuration a été remise comme avant.'
  fi
  say "C'est relié : https://$domain (le certificat peut prendre une minute)."
  echo "Ancienne configuration : $copy"
  echo "Si l'autre site est redéployé depuis Git, ajoutez aussi ce bloc dans le Caddyfile de son projet : sinon il sera effacé."
}

sauvegarder() {
  installed
  local work file
  install -d -m 700 "$BACKUPS"
  file="$BACKUPS/dabakh-$(date +%Y-%m-%d-%H%M%S).tar.gz"
  work=$(mktemp -d "$BACKUPS/.en-cours-XXXXXX")
  # shellcheck disable=SC2064
  trap "rm -rf '$work'" EXIT
  docker compose exec -T db pg_dump -U dabakh -Fc dabakh > "$work/base.dump"
  docker compose exec -T api tar -C /data -cf - uploads > "$work/photos.tar"
  tar -C "$work" -czf "$work/archive.tar.gz" base.dump photos.tar
  mv "$work/archive.tar.gz" "$file"
  # Garde les plus récentes.
  find "$BACKUPS" -maxdepth 1 -name 'dabakh-*.tar.gz' | sort -r | tail -n +$((KEEP + 1)) | xargs -r rm -f
  rm -rf "$work"
  trap - EXIT
  echo "Sauvegarde : $file ($(du -h "$file" | cut -f1))"
}

photos() { docker compose exec -T api tar -C /data --no-same-owner -xf - uploads < "$1"; }

restaurer() {
  installed
  [ -f "${1:-}" ] || die "Indiquez une sauvegarde : $(ls "$BACKUPS"/dabakh-*.tar.gz 2>/dev/null || echo aucune)"
  local archive work
  archive=$(readlink -f "$1")
  work=$(mktemp -d)
  # shellcheck disable=SC2064
  trap "rm -rf '$work'" EXIT
  tar -C "$work" -xzf "$archive" base.dump photos.tar || die 'Ce fichier n’est pas une sauvegarde du site.'
  confirm 'Remplacer les produits, commandes et comptes actuels par ceux de cette sauvegarde ?' || exit 1
  sauvegarder
  trap "rm -rf '$work'" EXIT
  photos "$work/photos.tar"
  docker compose stop web api
  docker compose exec -T db pg_restore -U dabakh -d dabakh --clean --if-exists --single-transaction < "$work/base.dump" || { docker compose up -d --wait; die 'La restauration a échoué. Rien n’a été changé.'; }
  docker compose up -d --wait
  say 'Sauvegarde restaurée.'
}

importer() {
  installed
  [ -f "${1:-}" ] || die 'Indiquez le fichier créé sur votre Mac : dabakh importer /root/dabakh-catalogue.tar.gz'
  local archive work
  archive=$(readlink -f "$1")
  work=$(mktemp -d)
  # shellcheck disable=SC2064
  trap "rm -rf '$work'" EXIT
  tar -C "$work" -xzf "$archive" catalogue.sql uploads || die 'Ce fichier ne vient pas de « npm run exporter ».'
  confirm 'Remplacer les produits et les guides du site par ceux de ce fichier ? Les commandes sont gardées.' || exit 1
  sauvegarder
  trap "rm -rf '$work'" EXIT
  tar -C "$work" -cf "$work/photos.tar" uploads
  photos "$work/photos.tar"
  docker compose exec -T db psql -U dabakh -d dabakh -q -v ON_ERROR_STOP=1 < "$work/catalogue.sql" || die 'Import refusé. Rien n’a été changé.'
  say 'Produits, guides et photos importés.'
}

mise_a_jour() {
  installed
  sauvegarder
  git pull --ff-only
  # Relit ce script, qui vient peut-être de changer.
  exec "$DIR/deploy/dabakh.sh" demarrer
}

case "${1:-}" in
  installer) installer ;;
  relier) relier ;;
  demarrer) installed; start; say "Site à jour : https://$(setting DOMAIN)" ;;
  mettre-a-jour) mise_a_jour ;;
  sauvegarder) sauvegarder ;;
  restaurer) restaurer "${2:-}" ;;
  importer) importer "${2:-}" ;;
  etat) installed; docker compose ps; df -h / ;;
  journal) installed; docker compose logs --tail 100 "${@:2}" ;;
  *) cat <<'AIDE'
Commandes :
  dabakh mettre-a-jour       récupère la dernière version depuis GitHub
  dabakh relier              relie le domaine au Caddy d'un site déjà en place
  dabakh sauvegarder         sauvegarde maintenant (automatique chaque nuit)
  dabakh restaurer FICHIER   revient à une sauvegarde
  dabakh importer FICHIER    importe les produits et guides préparés sur votre Mac
  dabakh etat                état du site et espace disque
  dabakh journal [api|web]   derniers messages, pour comprendre une erreur
AIDE
  ;;
esac
