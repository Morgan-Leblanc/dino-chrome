import api, { clearToken, getToken } from '../../lib/api';

export interface AuthUser {
  id: string;
  accountName: string;
  username: string;
  /** true for a player created by Google/Discord who has not chosen a pseudo yet. */
  needsProfile?: boolean;
  createdAt: string;
}

interface AuthResponse {
  success: boolean;
  message?: string;
  data: { user: AuthUser; token: string };
}

export interface AuthSession {
  user: AuthUser;
  token: string;
}

export type SocialProvider = 'google' | 'discord';

export const authService = {
  /** Sign-in providers enabled on the API (none when it has no Google/Discord configuration). */
  getProviders: async (): Promise<SocialProvider[]> => {
    const { data } = await api.get<{ data: { providers: string[] } }>('/api/auth/providers');
    return data.data.providers.filter((id): id is SocialProvider => id === 'google' || id === 'discord');
  },

  /** Trades the one-time code of a Google/Discord sign-in (plus this tab's verifier) for a session. */
  exchangeOAuthCode: async (code: string, verifier: string): Promise<AuthSession> => {
    const { data } = await api.post<AuthResponse>('/api/auth/oauth/exchange', { code, verifier });
    return data.data;
  },

  setPseudo: async (username: string): Promise<AuthUser> => {
    const { data } = await api.post<{ user: AuthUser }>('/api/users/me/username', { username });
    return data.user;
  },

  login: async (accountName: string, password: string): Promise<AuthSession> => {
    const { data } = await api.post<AuthResponse>('/api/auth/login', { accountName, password });
    return data.data;
  },

  register: async (accountName: string, username: string, password: string): Promise<AuthSession> => {
    const { data } = await api.post<AuthResponse>('/api/auth/register', { accountName, username, password });
    return data.data;
  },

  /**
   * Clears the local token right away (so a quick re-login cannot be wiped later),
   * then revokes the session server-side on a best-effort basis.
   */
  logout: async (): Promise<void> => {
    const token = getToken();
    clearToken();
    if (!token) return;

    try {
      await api.post('/api/auth/logout', null, { headers: { Authorization: `Bearer ${token}` } });
    } catch {
      // The session may already be expired: nothing else to do.
    }
  }
};
