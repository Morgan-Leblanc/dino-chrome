import request from 'supertest';
import app from '../../server.js';
import { registerUser } from '../helpers.js';

describe('User routes', () => {
  describe('GET /api/users/me', () => {
    it('returns the authenticated user profile', async () => {
      const { token, user } = await registerUser();

      const response = await request(app)
        .get('/api/users/me')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.user).toMatchObject({
        id: user.id,
        accountName: 'testuser',
        username: 'Test User'
      });
    });

    it('returns 401 without token', async () => {
      const response = await request(app).get('/api/users/me');
      expect(response.status).toBe(401);
    });
  });
});

describe('Unknown routes', () => {
  it('returns a JSON 404', async () => {
    const response = await request(app).get('/api/does-not-exist');
    expect(response.status).toBe(404);
    expect(response.body).toEqual({ success: false, error: 'Route introuvable' });
  });
});
