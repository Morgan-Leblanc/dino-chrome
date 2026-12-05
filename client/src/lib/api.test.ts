import { AxiosError, AxiosHeaders, type InternalAxiosRequestConfig } from 'axios';
import api, { getErrorMessage, setUnauthorizedHandler, toApiError, TOKEN_STORAGE_KEY } from './api';

const makeAxiosError = (status: number, data: unknown) => {
  const config = { headers: new AxiosHeaders() } as InternalAxiosRequestConfig;
  return new AxiosError('Request failed', 'ERR', config, null, {
    status,
    statusText: '',
    headers: {},
    config,
    data
  });
};

describe('toApiError', () => {
  it('uses the server "error" field', () => {
    expect(toApiError(makeAxiosError(401, { success: false, error: 'Identifiants invalides' })))
      .toMatchObject({ message: 'Identifiants invalides', status: 401 });
  });

  it('falls back to the "message" field', () => {
    expect(toApiError(makeAxiosError(400, { message: 'Données manquantes' })).message)
      .toBe('Données manquantes');
  });

  it('falls back to the axios message', () => {
    expect(toApiError(makeAxiosError(500, undefined)).message).toBe('Request failed');
  });

  it('explains a network failure (no response)', () => {
    const config = { headers: new AxiosHeaders() } as InternalAxiosRequestConfig;
    expect(toApiError(new AxiosError('Network Error', 'ERR_NETWORK', config))).toEqual({
      message: 'Serveur injoignable, vérifie ta connexion',
      status: 0
    });
  });
});

describe('getErrorMessage', () => {
  it('returns the error message when present', () => {
    expect(getErrorMessage({ message: 'boom' }, 'fallback')).toBe('boom');
  });

  it('returns the fallback otherwise', () => {
    expect(getErrorMessage(null, 'fallback')).toBe('fallback');
    expect(getErrorMessage({ message: '' }, 'fallback')).toBe('fallback');
  });
});

describe('api interceptors', () => {
  const originalAdapter = api.defaults.adapter;

  afterEach(() => {
    if (originalAdapter) api.defaults.adapter = originalAdapter;
    setUnauthorizedHandler(null);
    localStorage.clear();
  });

  it('sends the stored token as a bearer header', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'abc');
    let sentAuth: unknown;
    api.defaults.adapter = async (config) => {
      sentAuth = config.headers.Authorization;
      return { data: {}, status: 200, statusText: 'OK', headers: {}, config };
    };

    await api.get('/api/users/me');
    expect(sentAuth).toBe('Bearer abc');
  });

  it('clears the token and notifies on 401 for an authenticated request', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'expired');
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);
    api.defaults.adapter = async (config) => {
      throw new AxiosError('Unauthorized', 'ERR', config, null, {
        status: 401, statusText: '', headers: {}, config, data: { message: 'Token invalide ou expiré' }
      });
    };

    await expect(api.get('/api/users/me')).rejects.toMatchObject({ status: 401, message: 'Token invalide ou expiré' });
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('does not log out on 401 from an anonymous request (bad login)', async () => {
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);
    api.defaults.adapter = async (config) => {
      throw new AxiosError('Unauthorized', 'ERR', config, null, {
        status: 401, statusText: '', headers: {}, config, data: { error: 'Identifiants invalides' }
      });
    };

    await expect(api.post('/api/auth/login', {})).rejects.toMatchObject({ message: 'Identifiants invalides' });
    expect(onUnauthorized).not.toHaveBeenCalled();
  });
});
