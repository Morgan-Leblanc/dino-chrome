import { eq } from 'drizzle-orm';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { bearer, username } from 'better-auth/plugins';
import { config } from '../config/app.js';
import { db } from '../db/index.js';
import * as schema from '../db/schema.js';
import { generateAccountName } from './accountName.js';
import { buildSocialProviders } from './socialProviders.js';
import { LIMITS } from './validation.js';

/** Google / Discord: each provider is on only when its client id and secret are set. */
export const socialProviders = buildSocialProviders(process.env);

const isAccountNameTaken = async (candidate) => {
  const [found] = await db
    .select({ id: schema.user.id })
    .from(schema.user)
    .where(eq(schema.user.username, candidate))
    .limit(1);
  return Boolean(found);
};

/**
 * Users created by a Google/Discord sign-in arrive without an account name: one is generated,
 * and the provider name is only a suggestion until the player picks a pseudo (profileCompleted).
 */
const completeSocialUser = async (user) => {
  if (user.username) return { data: user };

  const accountName = await generateAccountName(user, isAccountNameTaken);
  const suggestedPseudo = (user.name ?? '').trim().slice(0, LIMITS.username.max) || accountName;

  return {
    data: {
      ...user,
      name: suggestedPseudo,
      username: accountName,
      displayUsername: accountName,
      profileCompleted: false
    }
  };
};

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
  // Empty unless GOOGLE_* / DISCORD_* are set (see lib/socialProviders.js). Sign-up is open:
  // a first Google/Discord sign-in creates the account.
  socialProviders,
  account: {
    accountLinking: {
      enabled: true,
      // A provider sign-in joins an existing user only when both e-mails are verified
      // (unverified provider e-mails are replaced by placeholders before this check).
      trustedProviders: [],
      requireLocalEmailVerified: true,
      allowDifferentEmails: false
    }
  },
  user: {
    additionalFields: {
      // false until a player created by Google/Discord has chosen the pseudo shown in rankings.
      profileCompleted: { type: 'boolean', required: false, defaultValue: true, input: false }
    }
  },
  databaseHooks: {
    user: { create: { before: completeSocialUser } }
  },
  // Accounts are created through POST /api/auth/register (accountName + username + password),
  // so the raw e-mail sign-up endpoint is not exposed over HTTP.
  disabledPaths: ['/sign-up/email'],
  // The client sends the session token as `Authorization: Bearer <token>`.
  plugins: [username(), bearer()],
  logger: { level: config.isTest ? 'error' : 'warn' },
  telemetry: { enabled: false }
});
