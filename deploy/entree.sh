#!/usr/bin/env bash
# Entrée web commune : un Caddy à part (/opt/entree) remplace celui d'un site déjà en place,
# pour que chaque site puisse être arrêté ou mis à jour sans couper les autres.
set -euo pipefail

DIR=${ENTREE_DIR:-/opt/entree}
IMAGE=caddy:2-alpine

say() { printf '\n\033[1;32m%s\033[0m\n' "$*"; }
die() { printf '\n\033[1;31m%s\033[0m\n' "$*" >&2; exit 1; }
confirm() { local answer; read -rp "$1 (oui/non) " answer </dev/tty; [ "$answer" = oui ]; }
label() { docker inspect -f "{{index .Config.Labels \"com.docker.compose.$2\"}}" "$1"; }
variable() { docker inspect -f '{{range .Config.Env}}{{println .}}{{end}}' "$1" | sed -n "s/^$2=//p"; }
entree() { docker compose --project-directory "$DIR" -f "$DIR/compose.yml" "$@"; }

# Réponse de chaque adresse, certificat vérifié. 000 : pas de réponse.
answers() {
  local domain
  for domain in $DOMAINS; do
    echo "$domain $(curl -s --noproxy '*' -m 8 -o /dev/null -w '%{http_code}' --resolve "$domain:443:127.0.0.1" "https://$domain/" || true)"
  done
}

remettre() {
  # shellcheck disable=SC1091
  . "$DIR/avant"
  entree rm -sf caddy >/dev/null 2>&1 || true
  [ -z "${COMPOSE_EDITED:-}" ] || sed -i '/# Remplacé par l.entrée commune/d' "$COMPOSE_EDITED"
  docker inspect "$OLD" >/dev/null 2>&1 || die "Le conteneur $OLD n'existe plus : relancez ce site avec sa commande habituelle, il recréera son Caddy."
  docker update --restart="$POLICY" "$OLD" >/dev/null
  docker start "$OLD" >/dev/null
}

installer() {
  [ "$(id -u)" = 0 ] || die 'Lancez cette commande en tant que root.'
  [ ! -e "$DIR/compose.yml" ] || die "L'entrée commune est déjà installée dans $DIR."
  local old project service file env email networks name line var before after i volume policy
  old=$(docker ps --filter publish=443 --format '{{.Names}} {{.Image}}' | awk '$2 ~ /(^|\/)caddy(:|@|$)/ && !n++ { print $1 }')
  [ -n "$old" ] || die 'Aucun Caddy dans Docker ne reçoit les visiteurs sur ce serveur.'
  project=$(label "$old" project); service=$(label "$old" service)
  [ -n "$project" ] || die "$old n'a pas été créé par Docker Compose."
  file=$(docker inspect -f '{{range .Mounts}}{{if eq .Destination "/etc/caddy/Caddyfile"}}{{.Source}}{{end}}{{end}}' "$old")
  [ -f "$file" ] || die 'Le Caddyfile actuel est introuvable.'
  docker exec "$old" cat /etc/caddy/Caddyfile | cmp -s - "$file" || die "$file a changé depuis le démarrage de $old. Voyez d'abord cette différence."
  ! grep -qE '^[[:space:]]*(import|root|file_server|php_fastcgi)\b' "$file" || die 'Ce Caddyfile utilise d’autres fichiers : le passage doit être préparé à la main.'

  mkdir -p "$DIR/caddy/sites"
  # Réglages généraux (premier bloc) : seul l'e-mail est repris.
  if [ "$(grep -m1 -vE '^[[:space:]]*(#|$)' "$file")" = '{' ]; then
    ! awk '/^\{/{g=1;next} g&&/^\}/{exit} g' "$file" | grep -vE '^[[:space:]]*(#|$|email )' | grep -q . || die 'Ce Caddyfile a des réglages généraux particuliers : le passage doit être préparé à la main.'
    awk '!done && /^\{/{g=1} !g; g&&/^\}/{g=0;done=1}' "$file" > "$DIR/caddy/sites/$project.caddy"
    email=$(awk '/^\{/{g=1;next} g&&/^\}/{exit} g&&$1=="email"{print $2}' "$file")
  else
    cp "$file" "$DIR/caddy/sites/$project.caddy"; email=''
  fi
  # Les variables sont remplacées par leur valeur : l'entrée ne dépend plus de l'autre projet.
  for var in $(grep -oE '\{\$[A-Za-z_0-9]+\}' "$file" | tr -d '{$}' | sort -u); do
    env=$(variable "$old" "$var")
    [ -n "$env" ] || die "La variable $var est vide dans $old."
    env=$(printf '%s' "$env" | sed 's/[&|\\]/\\&/g')
    sed -i "s|{\$$var}|$env|g" "$DIR/caddy/sites/$project.caddy"
    email=$(printf '%s' "$email" | sed "s|{\$$var}|$env|g")
  done
  # « web:3000 » devient « ecotrack-web-1:3000 » : un autre site peut aussi avoir un service « web ».
  while read -r name line; do
    sed -i -E "/reverse_proxy/ s#(^|[[:space:]/])$line:([0-9])#\1$name:\2#g" "$DIR/caddy/sites/$project.caddy"
  done < <(docker ps --filter "label=com.docker.compose.project=$project" --format '{{.Names}} {{.Label "com.docker.compose.service"}}')
  { if [ -n "$email" ]; then printf '{\n\temail %s\n}\n\n' "$email"; fi; echo 'import sites/*.caddy'; } > "$DIR/caddy/Caddyfile"

  networks=$(docker inspect -f '{{range $n, $_ := .NetworkSettings.Networks}}{{println $n}}{{end}}' "$old" | grep .)
  {
    cat <<'Y'
# Entrée web commune à tous les sites du serveur. Un fichier par site dans caddy/sites/.
name: entree
services:
  caddy:
    image: caddy:2-alpine
    restart: unless-stopped
    logging: { driver: json-file, options: { max-size: 10m, max-file: '3' } }
    ports: ['80:80', '443:443']
    volumes: ['./caddy:/etc/caddy:ro', 'data:/data']
Y
    i=0; printf '    networks:\n      default: {}\n'
    for name in $networks; do i=$((i + 1)); printf '      site%s: {}\n' "$i"; done
    printf 'volumes:\n  data:\nnetworks:\n  default: { name: entree }\n'
    i=0; for name in $networks; do i=$((i + 1)); printf '  site%s: { external: true, name: %s }\n' "$i" "$name"; done
  } > "$DIR/compose.yml"
  policy=$(docker inspect -f '{{.HostConfig.RestartPolicy.Name}}' "$old")
  printf 'OLD=%s\nPOLICY=%s\n' "$old" "${policy:-no}" > "$DIR/avant"

  # Tant que rien n'est basculé, une erreur efface seulement cette préparation.
  abandon() { mv "$DIR" "$DIR.abandon-$(date +%H%M%S)"; die "$1"; }
  docker run --rm -v "$DIR/caddy:/etc/caddy:ro" "$IMAGE" caddy validate --config /etc/caddy/Caddyfile >/dev/null 2>&1 || abandon 'La nouvelle configuration n’est pas valide. Rien n’a été changé.'
  DOMAINS=$(sed -nE 's/^([^[:space:]#{(].*)\{[[:space:]]*$/\1/p' "$DIR/caddy/sites/$project.caddy" | tr ', ' '\n\n' | sed -E 's#^https?://##; s#[:/].*##' | grep . | sort -u)
  before=$(answers)
  say "Adresses de $project aujourd'hui :"; echo "$before"
  ! grep -q ' 000$' <<< "$before" || abandon 'Une adresse ne répond déjà pas : réglez cela d’abord. Rien n’a été changé.'
  echo; cat "$DIR/caddy/sites/$project.caddy"
  confirm "Remplacer $old par l'entrée commune ? $project sera coupé quelques secondes." || abandon 'Annulé. Rien n’a été changé.'

  entree create >/dev/null 2>&1 || abandon 'La préparation a échoué. Rien n’a été changé.'
  volume=$(docker inspect -f '{{range .Mounts}}{{if eq .Destination "/data"}}{{.Name}}{{end}}{{end}}' "$old")
  # Reprend les certificats : aucun nouveau à demander.
  if [ -n "$volume" ]; then docker run --rm -v "$volume:/de:ro" -v entree_data:/vers "$IMAGE" cp -a /de/. /vers/ || abandon 'La copie des certificats a échoué. Rien n’a été changé.'; fi

  trap 'remettre; echo "Interrompu : ancienne entrée remise."; exit 1' INT TERM HUP
  # Sans cela, l'ancien Caddy pourrait reprendre les ports au redémarrage du serveur.
  docker update --restart=no "$old" >/dev/null
  docker stop "$old" >/dev/null
  after=''
  if entree up -d >/dev/null 2>&1; then
    for i in $(seq 15); do after=$(answers); [ "$after" = "$before" ] && break; sleep 2; done
  fi
  if [ "$after" != "$before" ]; then
    echo "$after"; entree logs --tail 15 caddy || true
    remettre; mv "$DIR" "$DIR.abandon-$(date +%H%M%S)"
    die "Les réponses ne sont pas les mêmes qu'avant : $old a été remis en service."
  fi
  trap - INT TERM HUP
  say "L'entrée commune fonctionne. Mêmes réponses qu'avant :"; echo "$after"
  desactiver "$old" "$project" "$service"
}

# Empêche l'autre projet de relancer son Caddy au prochain déploiement.
desactiver() {
  local files dir envs target='' f args=(-p "$2")
  files=$(label "$1" project.config_files); dir=$(label "$1" project.working_dir); envs=$(label "$1" project.environment_file)
  args+=(--project-directory "$dir")
  for f in ${files//,/ }; do args+=(-f "$f"); if [ -f "$f" ] && grep -qE "^  $3:[[:space:]]*$" "$f"; then target=$f; fi; done
  for f in ${envs//,/ }; do args+=(--env-file "$f"); done
  if [ -n "$target" ] && docker compose "${args[@]}" config -q 2>/dev/null; then
    cp "$target" "$DIR/$(basename "$target").avant"
    sed -i -E "s/^  $3:[[:space:]]*$/&\n    profiles: [ancienne-entree] # Remplacé par l'entrée commune/" "$target"
    if docker compose "${args[@]}" config -q 2>/dev/null; then
      echo "COMPOSE_EDITED=$target" >> "$DIR/avant"
      say "Une ligne « profiles » ajoutée au service $3 dans $target : ce projet ne relancera plus son Caddy."
      echo 'Si ce projet est dans Git, enregistrez-y aussi cette ligne.'
      return
    fi
    cat "$DIR/$(basename "$target").avant" > "$target"
  fi
  say "À faire : dans le projet $2, ajoutez au service $3 la ligne « profiles: [ancienne-entree] »."
}

case "${1:-}" in
  installer) installer ;;
  annuler)
    [ -f "$DIR/avant" ] || die "Aucune entrée commune dans $DIR."
    confirm "Remettre l'ancien Caddy ? Les autres sites ne seront plus visibles." || exit 1
    remettre; mv "$DIR" "$DIR.annulee-$(date +%Y-%m-%d-%H%M%S)"; say 'Ancienne entrée remise.' ;;
  recharger) entree exec -T caddy caddy reload --config /etc/caddy/Caddyfile ;;
  etat) entree ps; ls "$DIR/caddy/sites" ;;
  *) echo 'Commandes : installer, annuler, recharger, etat' ;;
esac
