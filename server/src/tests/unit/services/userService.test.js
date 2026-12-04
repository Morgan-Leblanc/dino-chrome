import UserService from '../../../services/userService.js';
import AuthService from '../../../services/authService.js';

describe('UserService', () => {
  it('findById returns the sanitized user', async () => {
    const { user } = await AuthService.register({
      accountName: 'testuser',
      username: 'Test User',
      password: 'password123'
    });

    const found = await UserService.findById(user.id);
    expect(found).toMatchObject({ id: user.id, accountName: 'testuser', username: 'Test User' });
  });

  it('findById returns null for an unknown id', async () => {
    expect(await UserService.findById('missing')).toBeNull();
  });

  it('findById requires an id', async () => {
    await expect(UserService.findById()).rejects.toThrow('UserId est requis');
  });
});
