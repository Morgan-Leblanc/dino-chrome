import { createHash, randomBytes } from 'node:crypto';
import { jest } from '@jest/globals';
import request from 'supertest';

export const CLIENT_ORIGIN = 'http://localhost:3000';

export const OAUTH_ENV = {
  GOOGLE_CLIENT_ID: 'google-test-id',
  GOOGLE_CLIENT_SECRET: 'google-test-secret',
  DISCORD_CLIENT_ID: 'discord-test-id',
  DISCORD_CLIENT_SECRET: 'discord-test-secret'
};

export const newVerifier = () => randomBytes(32).toString('base64url');
export const challengeOf = (verifier) => createHash('sha256').update(verifier).digest('base64url');

const unsignedJwt = (payload) => [{ alg: 'none', typ: 'JWT' }, payload, 'sig']
  .map((part, i) => (i < 2 ? Buffer.from(JSON.stringify(part)).toString('base64url') : part))
  .join('.');

/**
 * Fake Google and Discord token/profile endpoints. `profiles[provider]` is the profile returned
 * by the next callback (Google: id_token claims, Discord: /users/@me body).
 */
export const mockProviders = () => {
  const profiles = {};
  const realFetch = globalThis.fetch;
  const json = (body) => new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });

  const spy = jest.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = decodeURIComponent(typeof input === 'string' ? input : input.url ?? String(input));
    if (url.startsWith('https://oauth2.googleapis.com/token')) {
      return json({ access_token: 'g-access', token_type: 'Bearer', expires_in: 3600, id_token: unsignedJwt(profiles.google) });
    }
    if (url.startsWith('https://discord.com/api/oauth2/token')) {
      return json({ access_token: 'd-access', token_type: 'Bearer', expires_in: 3600, scope: 'identify email' });
    }
    if (url.startsWith('https://discord.com/api/users/@me')) return json(profiles.discord);
    return realFetch(input, init);
  });

  return { profiles, restore: () => spy.mockRestore() };
};

const cookieHeader = (response) => (response.headers['set-cookie'] ?? []).map((c) => c.split(';')[0]).join('; ');

/**
 * Runs the whole browser flow against the API: start -> provider (simulated) -> Better Auth
 * callback -> /oauth/complete. Returns every hop so tests can check redirects and cookies.
 */
export const runOAuthFlow = async (app, provider, { origin = CLIENT_ORIGIN, verifier = newVerifier() } = {}) => {
  const start = await request(app)
    .get(`/api/auth/oauth/${provider}`)
    .query({ origin, challenge: challengeOf(verifier) });
  if (start.status !== 302) throw new Error(`start failed: ${start.status} ${JSON.stringify(start.body)}`);

  const authorize = new URL(start.headers.location);
  const callback = await request(app)
    .get(`/api/auth/callback/${provider}`)
    .query({ code: 'provider-code', state: authorize.searchParams.get('state') })
    .set('Cookie', cookieHeader(start));

  const result = { start, authorize, callback, verifier };
  const afterCallback = new URL(callback.headers.location);
  if (!afterCallback.pathname.endsWith('/api/auth/oauth/complete')) return result;

  const complete = await request(app)
    .get(`${afterCallback.pathname}${afterCallback.search}`)
    .set('Cookie', cookieHeader(callback));
  const final = new URL(complete.headers.location);
  return { ...result, complete, final, code: new URLSearchParams(final.hash.slice(1)).get('code') };
};

/** Full sign-in: flow + code exchange. Returns { token, user }. */
export const signInWith = async (app, provider) => {
  const { code, verifier, callback } = await runOAuthFlow(app, provider);
  if (!code) throw new Error(`sign-in failed, callback went to ${callback.headers.location}`);
  const response = await request(app).post('/api/auth/oauth/exchange').send({ code, verifier });
  if (response.status !== 200) throw new Error(`exchange failed: ${response.status} ${JSON.stringify(response.body)}`);
  return response.body.data;
};
