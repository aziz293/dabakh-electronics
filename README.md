# Dabakh Electronics

Boutique en ligne de téléphones, ordinateurs, appareils et accessoires électroniques.

- `apps/web` : boutique et administration (Next.js, Tailwind CSS)
- `apps/api` : API (NestJS, TypeORM, PostgreSQL)

## Démarrer

Il faut Node.js 22 ou plus. PostgreSQL est fourni pour le développement : rien d'autre à installer.

```bash
npm install
```

```bash
npm run dev
```

Lancez cette commande **à la racine** : elle démarre la base, l'API, puis le site. Attendez la ligne `[web] ✓ Ready`.

- Boutique : http://localhost:3000
- Administration : http://localhost:3000/admin (`admin@dabakh.local` / `dabakh-admin`, en développement seulement)

Au premier démarrage, la base est créée avec 23 produits de démonstration. **Prix et descriptions sont des exemples.** Pour repartir de zéro, arrêtez le serveur et supprimez `.data/`.

**Erreur « L’API ne répond pas » ou `ECONNREFUSED ...:4000` :** l'API est arrêtée. Vérifiez que `npm run dev` est lancé à la racine et non dans `apps/web`, puis cherchez la première erreur dans les lignes `[db]` et `[api]`. Causes fréquentes : port 4000 ou 5433 déjà utilisé, ou `DATABASE_URL` incorrecte dans `apps/api/.env`.

Tests de l'API (pendant que `npm run dev` tourne, sur une base de développement : ils y laissent des commandes de test) :

```bash
npm test
```

## Commandes et paiement

Le client laisse son nom et son numéro dans le panier. La commande est enregistrée dans `/admin`, puis WhatsApp s'ouvre avec la commande déjà écrite. Paiement et livraison se règlent dans la conversation. Ensuite, dans `/admin`, marquez la commande « vendue », ou annulez-la.

Il n'y a pas de quantité en stock : les articles sont pris chez les fournisseurs. Un produit, une couleur ou une capacité est « disponible » ou « indisponible ». Le réglage rapide est dans la liste des produits.

La bannière fait défiler les articles cochés « Produit vedette » et disponibles (8 au maximum).

## Fiches, comparateur, partage et reçus

- **Fiches techniques :** les champs proposés pour chaque rayon sont dans `apps/api/src/catalog/spec-sheets.ts`. Ils rangent la fiche, le PDF et le comparateur.
- **Aperçus de partage :** `/partage/<slug>` crée l'image affichée par WhatsApp et Facebook. Il faut un site en ligne et `NEXT_PUBLIC_SITE_URL` correct.
- **Vente hors site :** dans `/admin/commandes`, bouton « Vente hors site ». Elle crée une commande vendue avec son reçu. En cas d'erreur, annulez-la puis ressaisissez-la.
- **Reçus :** disponibles dès qu'une commande est « vendue ». Coordonnées, NINEA et RCCM dans `apps/api/src/shop.ts`. Toute personne qui a le lien d'un reçu peut l'ouvrir.

## Animations

Tout est dans `apps/web/src/lib/motion.ts` (relief, vol vers le panier, apparition au défilement) et à la fin de `globals.css`, sans bibliothèque. Elles sont coupées pour les personnes qui ont réduit les animations sur leur appareil. L'administration n'est pas animée.

## Couleurs

Un produit peut avoir jusqu'à 12 couleurs, chacune avec sa teinte et ses photos. Un clic sur une pastille change les photos, ou l'illustration s'il n'y en a aucune.

## Capacités

Un produit peut avoir jusqu'à 8 capacités, chacune avec son prix. S'il a aussi des couleurs, on choisit celles proposées dans chaque capacité. La boutique affiche « Dès » suivi du prix le plus bas, qui sert aussi au tri et aux filtres (`apps/api/src/catalog/variants.ts`).

## État et garantie

Chaque produit est neuf, reconditionné ou d'occasion, avec une garantie en mois (0 : sans garantie). Ces deux informations sont figées dans la commande et imprimées sur le reçu, avec la date de fin de garantie.

## Photos

À l'envoi, chaque photo est redressée, réduite à 1 600 pixels, enregistrée en JPEG et débarrassée de ses métadonnées, dont la position GPS (`apps/api/src/uploads/photo.ts`). Les photos envoyées avant cette version ne sont pas modifiées : retirez-les puis renvoyez-les.

## Guides

Dans `/admin/guides`. Cinq premiers guides sont fournis en brouillon : relisez-les, puis publiez-les. Tant qu'aucun guide n'est publié, la rubrique n'apparaît ni dans le menu, ni sur l'accueil.

## Personnaliser

| Quoi | Où |
| --- | --- |
| Produits, prix, photos, disponibilité, commandes | `/admin` |
| Tarifs de livraison affichés | `apps/api/src/orders/delivery.ts` |
| Téléphone, WhatsApp, e-mail, adresse | `apps/web/src/lib/site.ts` et `apps/api/src/shop.ts` |
| Catégories de départ | `apps/api/src/seed/demo-data.ts`, avant le premier démarrage |
| Couleurs et polices | `apps/web/src/app/globals.css` |

## Mettre en production

Prévu pour un serveur (VPS) Ubuntu ou Debian neuf, avec 4 Go de mémoire ou plus, et un nom de domaine dont les enregistrements A de `@` et `www` pointent vers le serveur. Sur le serveur, en root :

```bash
apt-get update && apt-get install -y git && git clone https://github.com/aziz293/dabakh-electronics.git /opt/dabakh
```

```bash
/opt/dabakh/deploy/dabakh.sh installer
```

L'installation demande le domaine et l'e-mail de l'administrateur, puis met en place Docker, le pare-feu, le HTTPS automatique (Caddy), le site et une sauvegarde chaque nuit. Le mot de passe administrateur est affiché à la fin. Les réglages et secrets sont dans `/opt/dabakh/.env`, jamais dans Git.

| Commande sur le serveur | Effet |
| --- | --- |
| `dabakh mettre-a-jour` | Sauvegarde, récupère la dernière version, reconstruit et relance |
| `dabakh sauvegarder` | Base et photos dans `/var/backups/dabakh` (14 dernières gardées) |
| `dabakh restaurer FICHIER` | Revient à une sauvegarde |
| `dabakh importer FICHIER` | Remplace produits, guides et photos par ceux de `npm run exporter` |
| `dabakh etat`, `dabakh journal api` | État et derniers messages |

Les sauvegardes sont sur le même serveur : copiez-en régulièrement une ailleurs.

**Serveur partagé :** si le port 80 ou 443 est déjà pris, l'installation ne touche ni au site existant ni au pare-feu. Dabakh écoute alors seulement sur `127.0.0.1:8090` (ou le port libre suivant, voir `LOCAL_PORT` dans `.env`). Il reste à relier le domaine dans le serveur web en place.

Si ce serveur web est un Caddy dans Docker, lancez d'abord `deploy/entree.sh installer`. Il crée une entrée web indépendante dans `/opt/entree`, avec les adresses et certificats du site existant, vérifie que celui-ci répond comme avant, sinon revient en arrière. `deploy/entree.sh annuler` remet l'ancien Caddy. Installez ensuite Dabakh, puis `dabakh relier`.

Avec nginx :

```nginx
server {
    listen 80;
    server_name dabakh.exemple www.dabakh.exemple;
    client_max_body_size 22m;
    location / {
        proxy_pass http://127.0.0.1:8090;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Puis le HTTPS, par exemple avec `certbot --nginx`.

**Changer de domaine :** modifiez `DOMAIN` dans `.env`, puis `dabakh demarrer`. `ADMIN_EMAIL` et `ADMIN_PASSWORD` ne servent qu'à créer le compte, au premier démarrage.

**Transférer le catalogue de votre ordinateur :** avec `npm run dev` lancé, `npm run exporter` crée `dabakh-catalogue.tar.gz` (produits, guides, photos ; ni commandes ni comptes).

**Autre hébergement :** voir `compose.yml` et les fichiers `.env.example`. L'API refuse de démarrer en production sans `DATABASE_URL`, `JWT_SECRET`, `ADMIN_EMAIL` et `ADMIN_PASSWORD`. Le HTTPS est obligatoire pour les sessions, et le proxy doit remplacer `X-Forwarded-For`.

Après un changement d'entité : `npm run migration:generate -w api -- src/migrations/Nom`, puis exporter le fichier dans `src/migrations/index.ts`.

## Pas encore inclus

- Paiement en ligne : l'encaissement se fait par WhatsApp.
- Réinitialisation du mot de passe client, et alerte si un client n'envoie pas son message WhatsApp.
