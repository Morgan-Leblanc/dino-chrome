# Vercel deployment

This repository is configured as a monorepo with two Vercel projects:

- `client/` for the Create React App frontend
- `server/` for the Express API

This matches Vercel's monorepo guidance: import the same Git repository twice and set a different Root Directory for each project. Vercel also supports npm workspaces at the repository root, which are declared in [package.json](/package.json).

## Project 1: frontend

- Vercel project name: `dino-chrome-web`
- Root Directory: `client`
- Framework Preset: `Create React App`
- Node.js Version: `24.x`
- Build Command: keep Vercel default
- Output Directory: keep Vercel default

Environment variables:

- `REACT_APP_API_URL=https://api.your-domain.com`

## Project 2: backend

- Vercel project name: `dino-chrome-api`
- Root Directory: `server`
- Framework Preset: `Other`
- Node.js Version: `24.x`
- Build Command: keep Vercel default

Environment variables:

- `FRONTEND_URL=https://your-domain.com`
- `FRONTEND_URLS=https://your-domain.com,https://your-frontend-project.vercel.app`
- `DATABASE_URL` and `DATABASE_URL_UNPOOLED` (injected by the Neon integration from the Vercel Marketplace)
- `BETTER_AUTH_SECRET=...` (at least 32 characters, e.g. `openssl rand -base64 32`)
- `BETTER_AUTH_URL=https://api.your-domain.com`

## Domains

- Attach your main domain to the frontend project, for example `your-domain.com`
- Attach an API subdomain to the backend project, for example `api.your-domain.com`
- If you keep using the default Vercel frontend URL, add it to `FRONTEND_URLS` too, otherwise the API will reject the browser with a CORS error.

## Database (Neon)

Apply the schema before the first deployment, then after every new migration in [server/drizzle](/server/drizzle):

```bash
DATABASE_URL_UNPOOLED=postgres://... npm run db:migrate
```

Alternatively set the backend Build Command to `npm run db:migrate`.

## Notes

- The backend uses Express in [server/src/server.js](/server/src/server.js), which Vercel supports with zero configuration when the app is exported or uses a port listener.
- The frontend remains a static CRA deployment.
- `DATABASE_URL*` and `BETTER_AUTH_SECRET` must only be configured on the backend Vercel project, never on the frontend project.
