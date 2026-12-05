import api, { TOKEN_STORAGE_KEY } from '../../lib/api';
import { authService } from './authService';

describe('authService.logout', () => {
  it('clears the token immediately and revokes the session with it', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'tok');
    const post = vi.spyOn(api, 'post').mockImplementation(async () => {
      expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();
      return { data: { success: true } };
    });

    await authService.logout();

    expect(post).toHaveBeenCalledWith('/api/auth/logout', null, { headers: { Authorization: 'Bearer tok' } });
  });

  it('does not call the API without a token', async () => {
    const post = vi.spyOn(api, 'post');
    await authService.logout();
    expect(post).not.toHaveBeenCalled();
  });

  it('swallows server errors', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'tok');
    vi.spyOn(api, 'post').mockRejectedValue({ message: 'down', status: 500 });
    await expect(authService.logout()).resolves.toBeUndefined();
  });
});
