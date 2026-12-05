# Dino Game

Runner pixel art : on court dans la forêt, on saute les obstacles et on ramasse les parchemins.

Monorepo npm workspaces :

- `client/` : React 19 + Vite + TypeScript, Mantine 9, Redux Toolkit, react-router 7 ;
- `server/` : API Express 5, Postgres via Drizzle, authentification Better Auth (jeton bearer).

## Développement local

```bash
npm install                          # à la racine (lockfile unique)
cp server/.env.example server/.env   # puis remplir (voir ci-dessous)
cp client/.env.example client/.env   # VITE_API_URL=http://localhost:5001
npm run db:migrate                   # applique server/drizzle/*.sql sur DATABASE_URL
npm run dev:server                   # API sur :5001
npm run dev:client                   # front sur :3000
```

`server/.env` minimal : `DATABASE_URL=postgres://<user>@localhost:5432/dino_dev`, `BETTER_AUTH_SECRET` (`openssl rand -base64 32`), `BETTER_AUTH_URL=http://localhost:5001`.

Le client lit `VITE_API_URL` ; l'ancien nom `REACT_APP_API_URL` reste lu en secours.

## Vérifications

```bash
npm run lint && npm run typecheck
npm test            # Jest serveur (base locale dino_test, migrée par pretest) + Vitest client
npm run build:client
npm run test:e2e    # Playwright : lance l'API (:5101) et le front (:3100), base de server/.env
```

Base de test : `createdb dino_test` (ou `TEST_DATABASE_URL` vers une autre base).

## Organisation du client

- `src/features/game/engine/` : moteur sans React (simulation à pas fixe, collisions sur hitbox, testé seul) ;
- `src/features/game/` : rendu DOM (`renderer.ts`), boucle `requestAnimationFrame` (`useGameEngine`), contrôles, musique (`music/chiptune.ts` + `useGameMusic`), écrans ;
- `src/features/{auth,launcher,scores}/` : écrans et appels API ;
- `src/lib/` (client HTTP, variables d'env), `src/store/` (Redux, session persistée).

Commandes : Espace, flèche du haut ou W pour sauter, toucher l'écran sur mobile ; Échap ou P pour la pause. Le jeu se met en pause tout seul quand l'onglet est masqué.

## API

| Méthode | Route | Accès | Rôle |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | public, limité | inscription (ouvre une session) |
| POST | `/api/auth/login` | public, limité | connexion |
| POST | `/api/auth/logout` | jeton | révoque la session |
| GET | `/api/auth/providers` | public | fournisseurs Google/Discord activés (`{ providers: [...] }`, sans secret) |
| GET | `/api/auth/oauth/:provider` | navigation | démarre la connexion Google/Discord (`origin`, `challenge`) |
| GET | `/api/auth/oauth/complete` | navigation | retour de Better Auth : code à usage unique vers `<origin>/auth/callback#code=` |
| POST | `/api/auth/oauth/exchange` | public, limité | `{ code, verifier }` → `{ token, user }` |
| POST | `/api/users/me/username` | jeton | `{ username }` : choisit le pseudo (obligatoire avant de jouer après une 1re connexion Google/Discord) |
| POST | `/api/scores/runs` | jeton, limité | démarre une partie côté serveur, renvoie `runId` |
| POST | `/api/scores/savescore` | jeton, limité | `{ runId, score }` : un score par partie, refusé si la partie est inconnue, d'un autre joueur, déjà notée, expirée (> 2 h) ou si le score dépasse le plafond |
| GET | `/api/scores/me` | jeton | 3 meilleures parties du joueur |
| GET | `/api/scores/me/rank` | jeton | rang et meilleur score du joueur au classement (`null` sans score) |
| GET | `/api/scores/leaderboard` | public | top 10 des joueurs (meilleur score de chacun, égalité : le plus ancien d'abord) |
| GET | `/api/users/me` | jeton | profil |

Erreurs : toujours `{ "success": false, "error": "<message>" }`. Limites : 300 requêtes / 15 min par IP sur l'API, 20 tentatives d'auth / 15 min, 30 parties lancées / min, 20 scores / min.

Plafond anti-triche ([server/src/lib/scoreCeiling.js](server/src/lib/scoreCeiling.js)) : le moteur donne 60 points par seconde de jeu (l'accélération ×1,5 toutes les 10 s ne touche que les obstacles), donc pour `t` secondes mesurées par le serveur entre la création de la partie et l'envoi du score : `plafond = floor(60 × (1,02 × t + 10))` (10 s de latence au lancement, 2 % d'écart d'horloge).

## Crédits audio

La musique de fond est une boucle chiptune originale composée pour ce jeu (8 mesures, 140 BPM) et générée par le code en temps réel avec la Web Audio API ([client/src/features/game/music/chiptune.ts](client/src/features/game/music/chiptune.ts)) : aucun fichier audio ni œuvre tierce. Elle relève de la même licence que le reste du dépôt.

## Connexion Google / Discord

Chaque fournisseur ne s'active que si ses deux variables sont définies sur le projet **server** (`GOOGLE_CLIENT_ID` + `GOOGLE_CLIENT_SECRET`, `DISCORD_CLIENT_ID` + `DISCORD_CLIENT_SECRET`). Sans elles : aucun bouton, rien ne change. Le client demande la liste à `/api/auth/providers`.

- Inscription ouverte : la 1re connexion crée le compte avec un nom de compte généré (`marie_3fa9`) ; le joueur choisit ensuite son pseudo (écran `/welcome`), l'API refuse de lancer une partie avant.
- Liaison : une connexion rejoint un compte existant seulement si les deux e-mails sont vérifiés (ex. Google puis Discord avec le même e-mail vérifié). Un e-mail non vérifié (Discord `verified: false`) ou absent est remplacé par un e-mail factice : compte séparé, jamais de prise de contrôle. Les comptes « nom de compte + mot de passe » n'ont pas d'e-mail réel, ils ne sont donc jamais liés.
- Deux domaines : Better Auth gère state + PKCE avec le fournisseur et ouvre une session (cookie sur le domaine de l'API). `/api/auth/oauth/complete` la transforme en code à usage unique (60 s), supprime le cookie et renvoie vers `<client>/auth/callback#code=…`. Le fragment n'est envoyé à aucun serveur ni dans un Referer, le client l'efface immédiatement et échange le code contre le jeton avec un `verifier` gardé en `sessionStorage` (seul son SHA-256 a transité) : un code volé est inutilisable. Le jeton n'apparaît jamais dans une URL. Origines de retour limitées à `FRONTEND_URL(S)` (+ `localhost:3000` hors prod).
- Scopes : Google `openid email profile`, Discord `identify email`.
- URL de callback à déclarer : `<BETTER_AUTH_URL>/api/auth/callback/google` et `<BETTER_AUTH_URL>/api/auth/callback/discord` (voir [VERCEL.md](VERCEL.md)).

## Déploiement Vercel + Neon

Deux projets Vercel sur ce dépôt (voir [VERCEL.md](VERCEL.md)) : `client` et `server`.

1. Sur le projet **server**, ajouter Neon via Vercel Marketplace : l'intégration injecte `DATABASE_URL` (poolée) et `DATABASE_URL_UNPOOLED`.
2. Variables du projet **server** : `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` (URL publique de l'API), `FRONTEND_URL` / `FRONTEND_URLS` (origines autorisées, séparées par des virgules).
3. Variable du projet **client** : `VITE_API_URL` (URL publique de l'API).
4. Migrations : `DATABASE_URL_UNPOOLED=<url neon> npm run db:migrate` depuis la racine (ou Build Command du projet server : `npm run db:migrate`).
