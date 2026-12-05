import { API_URL } from '../../lib/env';
import type { SocialProvider } from './authService';

/**
 * Google/Discord sign-in, client side (the API side is described in server/src/services/oauthService.js).
 *
 * The client and the API live on two domains, so the API cannot hand over its session cookie.
 * Instead it redirects back to /auth/callback#code=<one-time code>. The code is bound to a random
 * verifier kept in this tab's sessionStorage (its SHA-256 went to the API at the start), so a code
 * read from the URL is useless elsewhere. The fragment is erased as soon as the page reads it and
 * the session token itself never appears in any URL.
 */

export const OAUTH_VERIFIER_KEY = 'oauth-verifier';
export const OAUTH_CALLBACK_PATH = '/auth/callback';

const toBase64Url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export const createVerifier = () => toBase64Url(crypto.getRandomValues(new Uint8Array(32)));

export const challengeFor = async (verifier: string) =>
  toBase64Url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))));

/** URL of the API route that starts the provider sign-in for this tab. */
export const buildStartUrl = (provider: SocialProvider, challenge: string, origin = window.location.origin) => {
  const params = new URLSearchParams({ origin, challenge });
  return `${API_URL}/api/auth/oauth/${provider}?${params.toString()}`;
};

/** Leaves the app for the provider (full-page navigation: the API sets its state cookie first-party). */
export const startSocialSignIn = async (provider: SocialProvider, navigate = (url: string) => window.location.assign(url)) => {
  const verifier = createVerifier();
  sessionStorage.setItem(OAUTH_VERIFIER_KEY, verifier);
  navigate(buildStartUrl(provider, await challengeFor(verifier)));
};

export interface CallbackParams {
  code: string | null;
  error: string | null;
}

/** Reads ?error= (sent by Better Auth) and #code= / #error= (sent by the API). Pure. */
export const readCallbackParams = ({ search, hash }: { search: string; hash: string }): CallbackParams => {
  const query = new URLSearchParams(search);
  const fragment = new URLSearchParams(hash.replace(/^#/, ''));
  return { code: fragment.get('code'), error: query.get('error') ?? fragment.get('error') };
};

/** Removes the code/error from the address bar (and so from history) right away. */
export const clearCallbackUrl = () => {
  window.history.replaceState(window.history.state, '', window.location.pathname);
};

export const readVerifier = () => sessionStorage.getItem(OAUTH_VERIFIER_KEY);

/** The verifier works once: dropped as soon as the callback page has read it. */
export const forgetVerifier = () => sessionStorage.removeItem(OAUTH_VERIFIER_KEY);

const ERROR_MESSAGES: Record<string, string> = {
  access_denied: 'Connexion annulée.',
  account_not_linked:
    'Cet e-mail est déjà utilisé par un autre compte Dino Game : connecte-toi avec la méthode choisie à sa création.',
  provider_unavailable: 'Ce mode de connexion n’est pas disponible pour le moment.'
};

export const oauthErrorMessage = (code: string | null) =>
  (code && ERROR_MESSAGES[code]) || 'La connexion a échoué, réessaie.';
