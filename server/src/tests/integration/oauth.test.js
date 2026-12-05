import request from 'supertest';
import { eq } from 'drizzle-orm';
import { db } from '../../db/index.js';
import { account, user } from '../../db/schema.js';
import {
  CLIENT_ORIGIN,
  OAUTH_ENV,
  challengeOf,
  mockProviders,
  newVerifier,
  runOAuthFlow,
  signInWith
} from '../oauthHelpers.js';

// The providers are read when Better Auth is created: set them before loading the app.
Object.assign(process.env, OAUTH_ENV);
const { default: app } = await import('../../server.js');

const googleProfile = (overrides = {}) => ({
  sub: 'google-123',
  iss: 'https://accounts.google.com',
  aud: OAUTH_ENV.GOOGLE_CLIENT_ID,
  email: 'marie@example.com',
  email_verified: true,
  name: 'Marie Curie',
  picture: 'https://example.com/marie.png',
  ...overrides
});

const discordProfile = (overrides = {}) => ({
  id: '80351110224678912',
  username: 'marie',
  global_name: 'Marie',
  discriminator: '0',
  avatar: null,
  email: 'marie@example.com',
  verified: true,
  ...overrides
});

let providers;

beforeEach(() => {
  providers = mockProviders();
  providers.profiles.google = googleProfile();
  providers.profiles.discord = discordProfile();
});

afterEach(() => providers.restore());

describe('GET /api/auth/providers', () => {
  it('lists the configured providers without any secret', async () => {
    const response = await request(app).get('/api/auth/providers');

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({ providers: ['google', 'discord'] });
    expect(JSON.stringify(response.body)).not.toMatch(/secret|test-id/);
  });
});

describe('GET /api/auth/oauth/:provider', () => {
  it('redirects to the provider with state and PKCE handled by Better Auth', async () => {
    const response = await request(app)
      .get('/api/auth/oauth/google')
      .query({ origin: CLIENT_ORIGIN, challenge: challengeOf(newVerifier()) });

    expect(response.status).toBe(302);
    const location = new URL(response.headers.location);
    expect(location.origin).toBe('https://accounts.google.com');
    expect(location.searchParams.get('state')).toEqual(expect.any(String));
    expect(location.searchParams.get('code_challenge_method')).toBe('S256');
    expect(location.searchParams.get('redirect_uri')).toBe('http://localhost:5001/api/auth/callback/google');
    expect(location.searchParams.get('scope')).toBe('email profile openid');
    expect(response.headers['set-cookie'].join(';')).toMatch(/better-auth\.state=/);
  });

  it('asks Discord for identify + email only', async () => {
    const { authorize } = await runOAuthFlow(app, 'discord');
    expect(authorize.origin).toBe('https://discord.com');
    expect(authorize.searchParams.get('scope')).toBe('identify email');
  });

  it('refuses an origin that is not trusted (no open redirect)', async () => {
    const response = await request(app)
      .get('/api/auth/oauth/google')
      .query({ origin: 'https://evil.example', challenge: challengeOf(newVerifier()) });

    expect(response.status).toBe(400);
    expect(response.headers.location).toBeUndefined();
  });

  it('sends a trusted client back with an error for an unknown provider or a bad challenge', async () => {
    const unknown = await request(app).get('/api/auth/oauth/github').query({ origin: CLIENT_ORIGIN, challenge: challengeOf('x') });
    expect(unknown.headers.location).toBe(`${CLIENT_ORIGIN}/auth/callback?error=provider_unavailable`);

    const badChallenge = await request(app).get('/api/auth/oauth/google').query({ origin: CLIENT_ORIGIN, challenge: 'short' });
    expect(badChallenge.headers.location).toBe(`${CLIENT_ORIGIN}/auth/callback?error=invalid_request`);
  });
});

describe('Google / Discord sign-in flow', () => {
  it('creates an account on first sign-in, with a generated account name and a pseudo to choose', async () => {
    const flow = await runOAuthFlow(app, 'google');

    // The final URL only carries a one-time code, in the fragment; the API cookie is dropped.
    expect(flow.final.origin + flow.final.pathname).toBe(`${CLIENT_ORIGIN}/auth/callback`);
    expect(flow.final.search).toBe('');
    expect(flow.code).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(flow.complete.headers['set-cookie'].join(';')).toMatch(/better-auth\.session_token=;/);

    const response = await request(app).post('/api/auth/oauth/exchange').send({ code: flow.code, verifier: flow.verifier });
    expect(response.status).toBe(200);
    const { token, user: player } = response.body.data;
    expect(flow.final.toString()).not.toContain(token);
    expect(player).toMatchObject({ username: 'Marie Curie', needsProfile: true });
    expect(player.accountName).toMatch(/^mariecurie_[0-9a-f]{4}$/);
    expect(player).not.toHaveProperty('email');

    const profile = await request(app).get('/api/users/me').set('Authorization', `Bearer ${token}`);
    expect(profile.body.user.id).toBe(player.id);
  });

  it('accepts a code only once, with the right verifier, and within its lifetime', async () => {
    const flow = await runOAuthFlow(app, 'google');

    const wrong = await request(app).post('/api/auth/oauth/exchange').send({ code: flow.code, verifier: newVerifier() });
    expect(wrong.status).toBe(400);
    // A failed attempt burns the code.
    const retry = await request(app).post('/api/auth/oauth/exchange').send({ code: flow.code, verifier: flow.verifier });
    expect(retry.status).toBe(400);

    const other = await runOAuthFlow(app, 'google');
    await db.execute(`UPDATE verification SET expires_at = now() - interval '1 second' WHERE identifier LIKE 'oauth-exchange:%'`);
    const expired = await request(app).post('/api/auth/oauth/exchange').send({ code: other.code, verifier: other.verifier });
    expect(expired.status).toBe(400);
    expect(expired.body.error).toBe('Connexion expirée ou invalide, réessaie');
  });

  it('signs the same player in again without creating a duplicate', async () => {
    const first = await signInWith(app, 'google');
    const second = await signInWith(app, 'google');

    expect(second.user.id).toBe(first.user.id);
    expect(second.user.accountName).toBe(first.user.accountName);
    expect(await db.select().from(user)).toHaveLength(1);
  });

  it('must choose a pseudo before playing', async () => {
    const { token } = await signInWith(app, 'discord');
    const auth = { Authorization: `Bearer ${token}` };

    const blocked = await request(app).post('/api/scores/runs').set(auth);
    expect(blocked.status).toBe(403);

    const tooLong = await request(app).post('/api/users/me/username').set(auth).send({ username: 'x'.repeat(31) });
    expect(tooLong.status).toBe(400);

    const chosen = await request(app).post('/api/users/me/username').set(auth).send({ username: '  Dino Queen ' });
    expect(chosen.status).toBe(200);
    expect(chosen.body.user).toMatchObject({ username: 'Dino Queen', needsProfile: false });

    const run = await request(app).post('/api/scores/runs').set(auth);
    expect(run.status).toBe(201);
  });

  it('links Discord to the player created with Google when both e-mails are verified', async () => {
    const google = await signInWith(app, 'google');
    const discord = await signInWith(app, 'discord');

    expect(discord.user.id).toBe(google.user.id);
    const linked = await db.select().from(account).where(eq(account.userId, google.user.id));
    expect(linked.map((row) => row.providerId).sort()).toEqual(['discord', 'google']);
  });

  it('never links an unverified Discord e-mail: a separate account is created', async () => {
    const google = await signInWith(app, 'google');
    providers.profiles.discord = discordProfile({ verified: false });

    const discord = await signInWith(app, 'discord');

    expect(discord.user.id).not.toBe(google.user.id);
    const [created] = await db.select().from(user).where(eq(user.id, discord.user.id));
    expect(created.email).toMatch(/@users\.dino-chrome\.invalid$/);
    expect(created.emailVerified).toBe(false);
  });

  it('accepts a Discord account without e-mail', async () => {
    providers.profiles.discord = discordProfile({ email: null, verified: false, global_name: null, username: 'é' });
    const { user: player } = await signInWith(app, 'discord');
    expect(player.accountName).toMatch(/^joueur_[0-9a-f]{4}$/);
  });

  it('does not attach a provider to a password account (its e-mail is not verified)', async () => {
    const registered = await request(app)
      .post('/api/auth/register')
      .send({ accountName: 'marie', username: 'Marie', password: 'password123' });
    // Force the same e-mail: linking still requires a verified local e-mail.
    await db.update(user).set({ email: 'marie@example.com' }).where(eq(user.id, registered.body.data.user.id));

    const flow = await runOAuthFlow(app, 'google');

    expect(flow.callback.headers.location).toBe(`${CLIENT_ORIGIN}/auth/callback?error=account_not_linked`);
    expect(await db.select().from(user)).toHaveLength(1);
  });

  it('sends provider errors (e.g. access denied) back to the client', async () => {
    const start = await request(app).get('/api/auth/oauth/google').query({ origin: CLIENT_ORIGIN, challenge: challengeOf(newVerifier()) });
    const state = new URL(start.headers.location).searchParams.get('state');
    const cookie = start.headers['set-cookie'].map((c) => c.split(';')[0]).join('; ');

    const response = await request(app).get('/api/auth/callback/google').query({ error: 'access_denied', state }).set('Cookie', cookie);

    expect(response.status).toBe(302);
    expect(response.headers.location).toBe(`${CLIENT_ORIGIN}/auth/callback?error=access_denied`);
  });

  it('rejects a callback without the state cookie of the browser that started it', async () => {
    const start = await request(app).get('/api/auth/oauth/google').query({ origin: CLIENT_ORIGIN, challenge: challengeOf(newVerifier()) });
    const state = new URL(start.headers.location).searchParams.get('state');

    const response = await request(app).get('/api/auth/callback/google').query({ code: 'provider-code', state });

    expect(response.status).toBe(302);
    expect(response.headers.location).not.toContain('/api/auth/oauth/complete');
    expect(await db.select().from(user)).toHaveLength(0);
  });

  it('/oauth/complete without a session sends the client an error, and ignores untrusted origins', async () => {
    const challenge = challengeOf(newVerifier());
    const noSession = await request(app).get('/api/auth/oauth/complete').query({ origin: CLIENT_ORIGIN, challenge });
    expect(noSession.headers.location).toBe(`${CLIENT_ORIGIN}/auth/callback?error=session_missing`);

    const evil = await request(app).get('/api/auth/oauth/complete').query({ origin: 'https://evil.example', challenge });
    expect(evil.status).toBe(400);
  });
});
