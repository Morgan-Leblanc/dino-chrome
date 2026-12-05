import AuthService, { sanitizeUser } from '../../../services/authService.js';
import { HttpError } from '../../../lib/httpError.js';

describe('AuthService', () => {
  it('register creates a user and returns a token without secrets', async () => {
    const result = await AuthService.register({
      accountName: 'testuser',
      username: 'Test User',
      password: 'password123'
    });

    expect(result.token).toEqual(expect.any(String));
    expect(result.user).toMatchObject({ accountName: 'testuser', username: 'Test User' });
    expect(result.user).not.toHaveProperty('password');
  });

  it('register rejects a duplicate account name with AuthError 409', async () => {
    const data = { accountName: 'dup', username: 'A', password: 'password123' };
    await AuthService.register(data);

    await expect(AuthService.register(data)).rejects.toMatchObject({
      name: 'HttpError',
      status: 409
    });
  });

  it('login returns a token for valid credentials', async () => {
    await AuthService.register({ accountName: 'testuser', username: 'Test User', password: 'password123' });
    const result = await AuthService.login('testuser', 'password123');

    expect(result.token).toEqual(expect.any(String));
    expect(result.user.accountName).toBe('testuser');
  });

  it('login throws AuthError 401 for bad credentials', async () => {
    await expect(AuthService.login('ghost', 'password123')).rejects.toBeInstanceOf(HttpError);
  });

  it('sanitizeUser falls back to username when displayUsername is missing', () => {
    const createdAt = new Date();
    expect(sanitizeUser({ id: 'u1', username: 'acc', name: 'Name', createdAt, email: 'x@y.z' }))
      .toEqual({ id: 'u1', accountName: 'acc', username: 'Name', needsProfile: false, createdAt });
  });

  it('sanitizeUser flags players who still have to choose a pseudo', () => {
    expect(sanitizeUser({ id: 'u1', username: 'acc', name: 'Name', profileCompleted: false }).needsProfile).toBe(true);
  });
});
