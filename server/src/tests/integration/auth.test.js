import request from 'supertest';
import app from '../../server.js';
import { registerUser } from '../helpers.js';

describe('Auth routes', () => {
  describe('POST /api/auth/register', () => {
    it('registers a new user and returns a session token', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({ accountName: 'testuser', username: 'Test User', password: 'password123' });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.token).toEqual(expect.any(String));
      expect(response.body.data.user).toMatchObject({
        accountName: 'testuser',
        username: 'Test User'
      });
      expect(response.body.data.user.id).toEqual(expect.any(String));
      expect(response.body.data.user).not.toHaveProperty('password');
      expect(response.body.data.user).not.toHaveProperty('email');
    });

    it('keeps the account name casing but treats it as case-insensitive', async () => {
      await registerUser({ accountName: 'TestUser' });

      const response = await request(app)
        .post('/api/auth/register')
        .send({ accountName: 'testuser', username: 'Other', password: 'password123' });

      expect(response.status).toBe(409);
      expect(response.body.error).toBe('Ce nom de compte existe déjà');
    });

    it('rejects missing fields', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({ accountName: 'testuser', password: 'password123' });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Tous les champs sont requis');
    });

    it('rejects passwords shorter than 8 characters', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({ accountName: 'testuser', username: 'Test', password: 'short' });

      expect(response.status).toBe(400);
      expect(response.body.error).toMatch(/8 caractères/);
    });

    it('rejects invalid account names', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({ accountName: 'bad name!', username: 'Test', password: 'password123' });

      expect(response.status).toBe(400);
      expect(response.body.error).toMatch(/nom de compte/);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await registerUser({ accountName: 'TestUser' });
    });

    it('logs in with valid credentials (account name is case-insensitive)', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({ accountName: 'testuser', password: 'password123' });

      expect(response.status).toBe(200);
      expect(response.body.data.token).toEqual(expect.any(String));
      expect(response.body.data.user).toMatchObject({ accountName: 'TestUser', username: 'Test User' });
    });

    it('rejects a wrong password', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({ accountName: 'TestUser', password: 'wrong-password' });

      expect(response.status).toBe(401);
      expect(response.body.error).toBe('Identifiants invalides');
    });

    it('rejects an unknown account', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({ accountName: 'nobody', password: 'password123' });

      expect(response.status).toBe(401);
    });

    it('rejects missing credentials', async () => {
      const response = await request(app).post('/api/auth/login').send({});
      expect(response.status).toBe(400);
    });
  });

  describe('Better Auth handler', () => {
    it('returns the session for a bearer token', async () => {
      const { token, user } = await registerUser();

      const response = await request(app)
        .get('/api/auth/get-session')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.user.id).toBe(user.id);
    });

    it('does not expose raw e-mail sign-up', async () => {
      const response = await request(app)
        .post('/api/auth/sign-up/email')
        .send({ email: 'a@b.co', password: 'password123', name: 'x' });

      expect(response.status).toBe(404);
    });
  });

  describe('POST /api/auth/logout', () => {
    it('revokes the session token', async () => {
      const { token } = await registerUser();

      const logout = await request(app)
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${token}`);
      expect(logout.status).toBe(200);

      const me = await request(app)
        .get('/api/users/me')
        .set('Authorization', `Bearer ${token}`);
      expect(me.status).toBe(401);
    });
  });
});

describe('Auth input validation', () => {
  const register = (body) => request(app).post('/api/auth/register').send(body);

  it.each([
    [{ accountName: 'ab', username: 'A', password: 'password123' }, /entre 3 et 30/],
    [{ accountName: 'a'.repeat(31), username: 'A', password: 'password123' }, /entre 3 et 30/],
    [{ accountName: 'valid_name', username: 'x'.repeat(31), password: 'password123' }, /pseudo/],
    [{ accountName: 'valid_name', username: 'A', password: 'p'.repeat(129) }, /trop long/],
    [{ accountName: ['array'], username: 'A', password: 'password123' }, /requis/]
  ])('rejects %j', async (body, message) => {
    const response = await register(body);
    expect(response.status).toBe(400);
    expect(response.body).toEqual({ success: false, error: expect.stringMatching(message) });
  });

  it('answers a too long login like a wrong password', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ accountName: 'x'.repeat(200), password: 'password123' });
    expect(response.status).toBe(401);
    expect(response.body).toEqual({ success: false, error: 'Identifiants invalides' });
  });

  it('rejects a malformed JSON body', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{nope');
    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });
});
