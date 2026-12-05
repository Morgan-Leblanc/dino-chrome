import { fromNodeHeaders } from 'better-auth/node';
import OAuthService, { CALLBACK_PATH, isTrustedOrigin } from '../services/oauthService.js';

const noStore = (res) => res.set('Cache-Control', 'no-store');

/** GET /api/auth/providers: enabled providers only (never ids nor secrets). */
export const listProviders = (req, res) => {
  res.status(200).json({ success: true, data: { providers: OAuthService.listProviders() } });
};

/** GET /api/auth/oauth/:provider (top-level navigation from the client). */
export const startSignIn = async (req, res) => {
  const { origin, challenge } = req.query;

  try {
    const { url, setCookies } = await OAuthService.start({ provider: req.params.provider, origin, challenge });
    noStore(res);
    res.append('Set-Cookie', setCookies);
    res.redirect(302, url);
  } catch (error) {
    // A trusted client gets its error page back; anything else gets a plain JSON error.
    if (!isTrustedOrigin(origin) || !(error?.status < 500)) throw error;
    const back = new URL(CALLBACK_PATH, origin);
    back.searchParams.set('error', error.status === 404 ? 'provider_unavailable' : 'invalid_request');
    res.redirect(302, back.toString());
  }
};

/** GET /api/auth/oauth/complete (Better Auth callbackURL). */
export const completeSignIn = async (req, res) => {
  const { redirect, clearCookies } = await OAuthService.complete({
    headers: fromNodeHeaders(req.headers),
    origin: req.query.origin,
    challenge: req.query.challenge
  });

  noStore(res);
  res.set('Referrer-Policy', 'no-referrer');
  for (const { name, attributes } of clearCookies) {
    res.clearCookie(name, {
      path: attributes?.path ?? '/',
      httpOnly: attributes?.httpOnly,
      secure: attributes?.secure,
      sameSite: attributes?.sameSite,
      domain: attributes?.domain
    });
  }
  res.redirect(302, redirect);
};

/** POST /api/auth/oauth/exchange { code, verifier } -> { token, user }. */
export const exchangeCode = async (req, res) => {
  noStore(res);
  res.status(200).json({ success: true, data: await OAuthService.exchange(req.body) });
};
