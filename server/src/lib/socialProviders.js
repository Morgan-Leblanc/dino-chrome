import { randomUUID } from 'node:crypto';

/** Sign-in providers the client may offer, in display order. */
export const SOCIAL_PROVIDER_IDS = ['google', 'discord'];

const ENV_KEYS = {
  google: ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'],
  discord: ['DISCORD_CLIENT_ID', 'DISCORD_CLIENT_SECRET']
};

// Players without a usable e-mail still need a unique one for Better Auth (same as /register).
export const PLACEHOLDER_EMAIL_DOMAIN = 'users.dino-chrome.invalid';
export const placeholderEmail = () => `${randomUUID()}@${PLACEHOLDER_EMAIL_DOMAIN}`;
export const isPlaceholderEmail = (email = '') => email.endsWith(`@${PLACEHOLDER_EMAIL_DOMAIN}`);

/**
 * An e-mail the provider has not verified must never match (and so take over) an existing
 * account: it is replaced by a placeholder, which makes Better Auth create a separate account.
 */
const keepVerifiedEmailOnly = (email, verified) =>
  (email && verified === true ? {} : { email: placeholderEmail(), emailVerified: false });

const PROVIDER_OPTIONS = {
  google: {
    // Scopes: openid, email, profile (Better Auth defaults).
    prompt: 'select_account',
    mapProfileToUser: (profile) => keepVerifiedEmailOnly(profile.email, profile.email_verified)
  },
  discord: {
    // Scopes: identify, email (Better Auth defaults). `verified` is false for unconfirmed e-mails.
    mapProfileToUser: (profile) => keepVerifiedEmailOnly(profile.email, profile.verified)
  }
};

const read = (env, key) => env[key]?.trim() || undefined;

/**
 * Better Auth `socialProviders` option: a provider is enabled only when both its client id and
 * secret are set. Without any variable the object is empty and sign-in stays as before.
 */
export const buildSocialProviders = (env = process.env) =>
  Object.fromEntries(
    SOCIAL_PROVIDER_IDS.flatMap((id) => {
      const [clientIdKey, secretKey] = ENV_KEYS[id];
      const clientId = read(env, clientIdKey);
      const clientSecret = read(env, secretKey);
      return clientId && clientSecret ? [[id, { clientId, clientSecret, ...PROVIDER_OPTIONS[id] }]] : [];
    })
  );
