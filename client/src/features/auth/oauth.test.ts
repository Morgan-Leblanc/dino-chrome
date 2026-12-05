import { API_URL } from '../../lib/env';
import { buildStartUrl, challengeFor, OAUTH_VERIFIER_KEY, oauthErrorMessage, readCallbackParams, startSocialSignIn } from './oauth';

describe('oauth helpers', () => {
  it('computes the S256 challenge of RFC 7636', async () => {
    expect(await challengeFor('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk')).toBe('E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM');
  });

  it('builds the API start URL with the client origin and the challenge', () => {
    expect(buildStartUrl('google', 'abc', 'https://dino-chrome.vercel.app')).toBe(
      `${API_URL}/api/auth/oauth/google?origin=https%3A%2F%2Fdino-chrome.vercel.app&challenge=abc`
    );
  });

  it('keeps a fresh verifier in this tab and sends only its hash', async () => {
    const navigate = vi.fn();
    await startSocialSignIn('discord', navigate);

    const verifier = sessionStorage.getItem(OAUTH_VERIFIER_KEY);
    expect(verifier).toMatch(/^[A-Za-z0-9_-]{43}$/);
    const url = new URL(String(navigate.mock.calls[0]?.[0]), 'http://localhost');
    expect(url.pathname).toBe('/api/auth/oauth/discord');
    expect(url.searchParams.get('challenge')).toBe(await challengeFor(verifier ?? ''));
    expect(url.toString()).not.toContain(verifier);
  });

  it('reads the code from the fragment and errors from the query or the fragment', () => {
    expect(readCallbackParams({ search: '', hash: '#code=xyz' })).toEqual({ code: 'xyz', error: null });
    expect(readCallbackParams({ search: '?error=access_denied', hash: '' })).toEqual({ code: null, error: 'access_denied' });
    expect(readCallbackParams({ search: '', hash: '#error=session_missing' }).error).toBe('session_missing');
  });

  it('explains known errors and falls back to a generic message', () => {
    expect(oauthErrorMessage('access_denied')).toBe('Connexion annulée.');
    expect(oauthErrorMessage('whatever')).toBe('La connexion a échoué, réessaie.');
  });
});
