# Dino Chrome

Monorepo npm workspaces : `client/` (React, Create React App) et `server/` (API Express, Postgres via Drizzle, auth Better Auth).

## Développement local

```bash
npm install                      # à la racine (lockfile unique)
cp server/.env.example server/.env   # puis remplir (voir ci-dessous)
cp client/.env.example client/.env   # REACT_APP_API_URL=http://localhost:5001
npm run db:migrate               # applique server/drizzle/*.sql sur DATABASE_URL
npm run dev:server               # API sur :5001
npm start --workspace client     # front sur :3000
```

`server/.env` minimal : `DATABASE_URL=postgres://<user>@localhost:5432/dino_dev`, `BETTER_AUTH_SECRET` (`openssl rand -base64 32`), `BETTER_AUTH_URL=http://localhost:5001`.

## Vérifications

```bash
npm run lint && npm run typecheck
npm test            # Jest serveur (base locale dino_test, migrée par pretest) + tests client
npm run test:e2e    # Playwright : lance l'API et le front, utilise la base de server/.env
```

Base de test : `createdb dino_test` (ou `TEST_DATABASE_URL` vers une autre base).

## Déploiement Vercel + Neon

Deux projets Vercel sur ce dépôt (voir [VERCEL.md](VERCEL.md)) : `client` et `server`.

1. Sur le projet **server**, ajouter Neon via Vercel Marketplace : l'intégration injecte `DATABASE_URL` (poolée) et `DATABASE_URL_UNPOOLED`.
2. Variables à définir sur le projet **server** : `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` (URL publique de l'API), `FRONTEND_URL` / `FRONTEND_URLS` (origines autorisées, séparées par des virgules).
3. Variable du projet **client** : `REACT_APP_API_URL` (URL publique de l'API).
4. Migrations : `DATABASE_URL_UNPOOLED=<url neon> npm run db:migrate` depuis la racine (ou Build Command du projet server : `npm run db:migrate`).
