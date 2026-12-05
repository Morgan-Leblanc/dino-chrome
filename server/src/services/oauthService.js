import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { and, eq, lt, like } from 'drizzle-orm';
import { config } from '../config/app.js';
import { db } from '../db/index.js';
import { verification } from '../db/schema.js';
import { auth, socialProviders } from '../lib/auth.js';
import { HttpError } from '../lib/httpError.js';
import { sanitizeUser } from './authService.js';

/**
 * Google/Discord sign-in across two domains (client and API), without the session token ever
 * appearing in a URL:
 *
 * 1. The client keeps a random `verifier` in sessionStorage and navigates (top level) to
 *    GET /api/auth/oauth/:provider?origin=<client origin>&challenge=<base64url(sha256(verifier))>.
 * 2. Better Auth handles state + PKCE with the provider; its callback opens a session (cookie on
 *    the API domain) and redirects to GET /api/auth/oauth/complete.
 * 3. /complete turns that session into a one-time code (60 s, single use, bound to the challenge),
 *    drops the API cookie and redirects to <origin>/auth/callback#code=<code>.
 *    A fragment is never sent to a server nor in a Referer; the client erases it at once.
 * 4. The client POSTs { code, verifier } to /api/auth/oauth/exchange and gets the Bearer token.
 *    A code leaked from the URL is useless without the verifier, which never left the tab.
 */

export const CALLBACK_PATH = '/auth/callback';
const CODE_TTL_MS = 60 * 1000;
const CODE_PREFIX = 'oauth-exchange:';
const CHALLENGE_PATTERN = /^[A-Za-z0-9_-]{43}$/;
const CODE_PATTERN = /^[A-Za-z0-9_-]{43}$/;
const VERIFIER_PATTERN = /^[A-Za-z0-9_-]{43,128}$/;

const sha256 = (value) => createHash('sha256').update(value).digest();
const toBase64Url = (buffer) => buffer.toString('base64url');

export const listProviders = () => Object.keys(socialProviders);

/** Only origins trusted by CORS/Better Auth may receive the player back. */
export const isTrustedOrigin = (origin) => typeof origin === 'string' && config.allowedOrigins.includes(origin);

const parseChallenge = (challenge) => {
  if (typeof challenge !== 'string' || !CHALLENGE_PATTERN.test(challenge)) {
    throw new HttpError(400, 'Paramètre challenge invalide');
  }
  return challenge;
};

const clientCallback = (origin, params, asFragment = false) => {
  const url = new URL(CALLBACK_PATH, origin);
  const encoded = new URLSearchParams(params).toString();
  if (asFragment) url.hash = encoded;
  else url.search = encoded;
  return url.toString();
};

/** Step 1: provider authorization URL + Better Auth state cookie to forward. */
const start = async ({ provider, origin, challenge }) => {
  if (!listProviders().includes(provider)) throw new HttpError(404, 'Fournisseur de connexion indisponible');
  if (!isTrustedOrigin(origin)) throw new HttpError(400, 'Origine non autorisée');
  parseChallenge(challenge);

  const completeURL = new URL(`${config.auth.baseURL}/api/auth/oauth/complete`);
  completeURL.search = new URLSearchParams({ origin, challenge }).toString();

  const { headers, response } = await auth.api.signInSocial({
    body: {
      provider,
      callbackURL: completeURL.toString(),
      // Better Auth appends ?error=<code> to it.
      errorCallbackURL: clientCallback(origin, {}),
      disableRedirect: true
    },
    returnHeaders: true
  });

  return { url: response.url, setCookies: headers.getSetCookie() };
};

/** Better Auth cookies (session + cache) to expire once the session went to the client. */
const sessionCookies = async () => {
  const { authCookies } = await auth.$context;
  return [authCookies.sessionToken, authCookies.sessionData, authCookies.dontRememberToken].filter(Boolean);
};

/** Step 3: one-time code for the session opened by the provider callback. */
const complete = async ({ headers, origin, challenge }) => {
  if (!isTrustedOrigin(origin)) throw new HttpError(400, 'Origine non autorisée');
  if (typeof challenge !== 'string' || !CHALLENGE_PATTERN.test(challenge)) {
    return { redirect: clientCallback(origin, { error: 'invalid_request' }), clearCookies: await sessionCookies() };
  }

  const session = await auth.api.getSession({ headers });
  if (!session) {
    return { redirect: clientCallback(origin, { error: 'session_missing' }), clearCookies: await sessionCookies() };
  }

  const code = toBase64Url(randomBytes(32));
  await db.insert(verification).values({
    id: randomUUID(),
    identifier: `${CODE_PREFIX}${toBase64Url(sha256(code))}`,
    value: JSON.stringify({ token: session.session.token, challenge }),
    expiresAt: new Date(Date.now() + CODE_TTL_MS)
  });

  return { redirect: clientCallback(origin, { code }, true), clearCookies: await sessionCookies() };
};

const INVALID_CODE = 'Connexion expirée ou invalide, réessaie';

/** Step 4: { code, verifier } -> { token, user }. The code is consumed even when it fails. */
const exchange = async (body) => {
  const { code, verifier } = body ?? {};
  if (typeof code !== 'string' || !CODE_PATTERN.test(code) || typeof verifier !== 'string' || !VERIFIER_PATTERN.test(verifier)) {
    throw new HttpError(400, INVALID_CODE);
  }

  const [row] = await db
    .delete(verification)
    .where(eq(verification.identifier, `${CODE_PREFIX}${toBase64Url(sha256(code))}`))
    .returning();
  // Housekeeping: codes nobody came back for.
  await db.delete(verification).where(and(like(verification.identifier, `${CODE_PREFIX}%`), lt(verification.expiresAt, new Date())));

  if (!row || row.expiresAt.getTime() <= Date.now()) throw new HttpError(400, INVALID_CODE);

  const { token, challenge } = JSON.parse(row.value);
  const expected = Buffer.from(challenge);
  const actual = Buffer.from(toBase64Url(sha256(verifier)));
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) throw new HttpError(400, INVALID_CODE);

  const session = await auth.api.getSession({ headers: new Headers({ authorization: `Bearer ${token}` }) });
  if (!session) throw new HttpError(400, INVALID_CODE);

  return { token, user: sanitizeUser(session.user) };
};

const OAuthService = { listProviders, start, complete, exchange };

export default OAuthService;
