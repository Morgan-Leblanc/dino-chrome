import api, { clearToken, getToken } from './api';

export interface AuthUser {
  id: string;
  _id: string;
  accountName: string;
  username: string;
  createdAt: string;
}

export interface AuthResponse {
  success: boolean;
  message?: string;
  data: {
    user: AuthUser;
    token: string;
  };
}

export const authService = {
  login: async (accountName: string, password: string): Promise<AuthResponse> => {
    const { data } = await api.post<AuthResponse>('/api/auth/login', {
      accountName,
      password
    });
    return data;
  },

  register: async (accountName: string, username: string, password: string): Promise<AuthResponse> => {
    const { data } = await api.post<AuthResponse>('/api/auth/register', {
      accountName,
      username,
      password
    });
    return data;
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
