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

Au premier démarrage, la base est créée avec 23 produits de démonstration. **Prix, stocks et descriptions sont des exemples.** Pour repartir de zéro, arrêtez le serveur et supprimez `.data/`.

**Erreur « L’API ne répond pas » ou `ECONNREFUSED ...:4000` :** l'API est arrêtée. Vérifiez que `npm run dev` est lancé à la racine et non dans `apps/web`, puis cherchez la première erreur dans les lignes `[db]` et `[api]`. Causes fréquentes : port 4000 ou 5433 déjà utilisé, ou `DATABASE_URL` incorrecte dans `apps/api/.env`.

Tests de l'API (pendant que `npm run dev` tourne, sur une base de développement : ils y laissent des commandes de test) :

```bash
npm test
```

## Commandes et paiement

Le client commande sur le site, puis continue sur WhatsApp avec un message prérempli. Livraison : paiement d'avance par Wave ou Orange Money, et la commande ne peut pas partir tant qu'elle n'est pas marquée payée. Retrait : paiement d'avance ou sur place. La bannière montre les produits les plus vendus sur 90 jours (commandes payées), complétés par les produits « Mis en avant ».

## Personnaliser

| Quoi | Où |
| --- | --- |
| Produits, prix, photos, stocks, commandes | `/admin` |
| Zones et tarifs de livraison | `apps/api/src/orders/delivery.ts` |
| Téléphone, WhatsApp, e-mail, adresse | `apps/web/.env.local` (modèle : `.env.example`) |
| Catégories de départ | `apps/api/src/seed/demo-data.ts`, avant le premier démarrage |
| Couleurs et polices | `apps/web/src/app/globals.css` |

## Mettre en production

1. Prévoir une base PostgreSQL et un disque persistant pour les photos (`UPLOAD_DIR`).
2. Renseigner les variables de `apps/api/.env.example` et `NODE_ENV=production`. L'API refuse de démarrer si `DATABASE_URL`, `JWT_SECRET`, `ADMIN_EMAIL` ou `ADMIN_PASSWORD` manque. Les migrations s'appliquent au démarrage.
3. Renseigner les variables de `apps/web/.env.example` **avant** `npm run build` : `API_URL` et les `NEXT_PUBLIC_*` sont lues au build.
4. `npm run build`, puis `npm start -w api` et `npm start -w web`.
5. Servir le site en HTTPS (la session ne fonctionne pas sans) derrière un reverse proxy qui remplace l'en-tête `X-Forwarded-For`. Ne pas exposer l'API directement.

Après un changement d'entité : `npm run migration:generate -w api -- src/migrations/Nom`, puis exporter le fichier dans `src/migrations/index.ts`.

## Pas encore inclus

- Paiement en ligne automatique : le client choisit Wave ou Orange Money, l'encaissement se fait par WhatsApp, puis vous marquez la commande « payée » dans `/admin`.
- E-mails ou SMS de confirmation, et réinitialisation du mot de passe.
