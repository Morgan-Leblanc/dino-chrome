import request from 'supertest';
import { OAUTH_ENV, challengeOf, newVerifier, CLIENT_ORIGIN } from '../oauthHelpers.js';

// No provider variables (even if a local .env defines some): sign-in must behave as before.
for (const key of Object.keys(OAUTH_ENV)) delete process.env[key];
const { default: app } = await import('../../server.js');

describe('Social sign-in without configuration', () => {
  it('lists no provider', async () => {
    const response = await request(app).get('/api/auth/providers');
    expect(response.status).toBe(200);
    expect(response.body.data.providers).toEqual([]);
  });

  it('sends the client back with an error instead of breaking', async () => {
    const response = await request(app)
      .get('/api/auth/oauth/google')
      .query({ origin: CLIENT_ORIGIN, challenge: challengeOf(newVerifier()) });
    expect(response.status).toBe(302);
    expect(response.headers.location).toBe(`${CLIENT_ORIGIN}/auth/callback?error=provider_unavailable`);
  });

  it('keeps account name + password registration and login working', async () => {
    const register = await request(app)
      .post('/api/auth/register')
      .send({ accountName: 'classic', username: 'Classic', password: 'password123' });
    expect(register.status).toBe(201);
    expect(register.body.data.user.needsProfile).toBe(false);

    const login = await request(app).post('/api/auth/login').send({ accountName: 'classic', password: 'password123' });
    expect(login.status).toBe(200);
  });
});
