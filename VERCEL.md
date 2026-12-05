# Déploiement Vercel

Monorepo avec deux projets Vercel sur le même dépôt (Root Directory différent pour chacun).

## Projet 1 : front (`client/`)

- Root Directory : `client`
- Framework, Build Command et Output Directory : fixés par [client/vercel.json](client/vercel.json) (`vite`, `npm run build`, `dist`), qui remplace le preset Create React App choisi à l'origine dans le dashboard.
- Rewrites : toutes les routes renvoient `index.html` (SPA : `/launcher` ou `/game` rechargés fonctionnent).
- Node.js : `24.x`

Variable d'environnement :

- `VITE_API_URL=https://api.your-domain.com`

> Migration depuis Create React App : renommer `REACT_APP_API_URL` en `VITE_API_URL`. Tant que ce n'est pas fait, le client lit encore `REACT_APP_API_URL` (Vite est configuré pour l'exposer), donc rien ne casse. Les variables sont injectées au build : redéployer après le changement.

## Projet 2 : API (`server/`)

- Root Directory : `server`
- Framework Preset : `Other`
- Node.js : `24.x`
- Build Command : défaut Vercel (ou `npm run db:migrate` pour migrer à chaque déploiement)

Variables d'environnement :

- `FRONTEND_URL=https://your-domain.com`
- `FRONTEND_URLS=https://your-domain.com,https://your-frontend-project.vercel.app`
- `DATABASE_URL` et `DATABASE_URL_UNPOOLED` (injectées par l'intégration Neon)
- `BETTER_AUTH_SECRET=...` (32 caractères minimum, `openssl rand -base64 32`)
- `BETTER_AUTH_URL=https://api.your-domain.com`

Connexion Google / Discord (facultatif, chaque fournisseur s'active seul quand ses deux variables sont présentes) :

- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
- `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`

URL de redirection autorisées à déclarer :

| Fournisseur | Production | Local |
| --- | --- | --- |
| Google (Cloud Console > Identifiants > Client OAuth « Application Web ») | `https://dino-chrome-server.vercel.app/api/auth/callback/google` | `http://localhost:5001/api/auth/callback/google` |
| Discord (Developer Portal > OAuth2 > Redirects) | `https://dino-chrome-server.vercel.app/api/auth/callback/discord` | `http://localhost:5001/api/auth/callback/discord` |

Google n'a pas besoin d'« origine JavaScript autorisée » (tout passe par des redirections serveur). Les previews Vercel ont une URL changeante : la connexion sociale n'y fonctionne pas sauf à déclarer leur URL. Appliquer la migration `0002_social_sign_in` avant de déployer.

En production, `http://localhost:3000` n'est plus autorisé par CORS : seules les origines de `FRONTEND_URL(S)` le sont.

## Domaines

- Domaine principal sur le projet front (`your-domain.com`), sous-domaine API sur le projet server (`api.your-domain.com`).
- Si l'URL Vercel par défaut du front sert aussi, l'ajouter à `FRONTEND_URLS`, sinon l'API répond par une erreur CORS.

## Base de données (Neon)

Appliquer le schéma avant le premier déploiement, puis après chaque nouvelle migration de [server/drizzle](server/drizzle) :

```bash
DATABASE_URL_UNPOOLED=postgres://... npm run db:migrate
```

`DATABASE_URL*` et `BETTER_AUTH_SECRET` ne vont que sur le projet server, jamais sur le front.
