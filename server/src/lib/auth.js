import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { bearer, username } from 'better-auth/plugins';
import { config } from '../config/app.js';
import { db } from '../db/index.js';
import * as schema from '../db/schema.js';

export const auth = betterAuth({
  appName: 'Dino Chrome',
  secret: config.auth.secret,
  baseURL: config.auth.baseURL,
  basePath: '/api/auth',
  trustedOrigins: config.allowedOrigins,
  database: drizzleAdapter(db, {
    provider: 'pg',
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification
    }
  }),
  emailAndPassword: {
    enabled: true
  },
  // Accounts are created through POST /api/auth/register (accountName + username + password),
  // so the raw e-mail sign-up endpoint is not exposed over HTTP.
  disabledPaths: ['/sign-up/email'],
  // The client sends the session token as `Authorization: Bearer <token>`.
  plugins: [username(), bearer()],
  logger: { level: config.isTest ? 'error' : 'warn' },
  telemetry: { enabled: false }
});
