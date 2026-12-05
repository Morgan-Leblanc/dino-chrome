import { useEffect, useRef, useState } from 'react';
import { Loader } from '@mantine/core';
import { Link } from 'react-router';
import { AuthLayout } from './AuthLayout';
import { authService } from './authService';
import { clearCallbackUrl, forgetVerifier, oauthErrorMessage, readCallbackParams, readVerifier } from './oauth';
import { useStartSession } from './useStartSession';

/** Back from Google/Discord: trades the one-time code for a session, or shows why it failed. */
export const OAuthCallbackPage = () => {
  const startSession = useStartSession();
  // Read once, before the effect cleans the URL and the verifier (initializers have no side effect).
  const [{ code, verifier, initialError }] = useState(() => {
    const params = readCallbackParams(window.location);
    const storedVerifier = readVerifier();
    const failed = Boolean(params.error || !params.code || !storedVerifier);
    return { code: params.code, verifier: storedVerifier, initialError: failed ? oauthErrorMessage(params.error) : '' };
  });
  const [error, setError] = useState(initialError);
  const handled = useRef(false);

  useEffect(() => {
    if (handled.current) return;
    handled.current = true;

    clearCallbackUrl();
    forgetVerifier();
    if (initialError || !code || !verifier) return;

    authService
      .exchangeOAuthCode(code, verifier)
      .then(startSession)
      .catch(() => setError(oauthErrorMessage(null)));
  }, [code, verifier, initialError, startSession]);

  return (
    <AuthLayout title={error ? 'Connexion impossible' : 'Connexion…'}>
      {error ? (
        <>
          <p role="alert">{error}</p>
          <p>
            <Link to="/login">Retour à la connexion</Link>
          </p>
        </>
      ) : (
        <Loader color="forest" aria-label="Connexion en cours" />
      )}
    </AuthLayout>
  );
};
