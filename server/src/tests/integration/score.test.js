import request from 'supertest';
import { eq } from 'drizzle-orm';
import app from '../../server.js';
import { db } from '../../db/index.js';
import { scores } from '../../db/schema.js';
import { registerUser } from '../helpers.js';

const saveScore = (token, score) => request(app)
  .post('/api/scores/savescore')
  .set('Authorization', `Bearer ${token}`)
  .send({ score });

describe('Score routes', () => {
  let token;
  let user;

  beforeEach(async () => {
    ({ token, user } = await registerUser());
  });

  describe('POST /api/scores/savescore', () => {
    it('saves a score for the authenticated user', async () => {
      const response = await saveScore(token, 100);

      expect(response.status).toBe(201);
      expect(response.body.data).toMatchObject({ score: 100, userId: user.id });
    });

    it('ignores a userId sent in the body', async () => {
      const other = await registerUser({ accountName: 'other' });
      const response = await request(app)
        .post('/api/scores/savescore')
        .set('Authorization', `Bearer ${token}`)
        .send({ score: 5, userId: other.user.id });

      expect(response.status).toBe(201);
      expect(response.body.data.userId).toBe(user.id);
    });

    it('does not insert the same score twice for a game saved twice in a row', async () => {
      const [first, second] = await Promise.all([saveScore(token, 42), saveScore(token, 42)]);
      const third = await saveScore(token, 42);

      expect([first.status, second.status].sort()).toEqual([200, 201]);
      expect(third.status).toBe(200);
      expect(third.body.data.id).toBe(first.body.data.id);
      expect(second.body.data.id).toBe(first.body.data.id);

      const rows = await db.select().from(scores).where(eq(scores.userId, user.id));
      expect(rows).toHaveLength(1);
    });

    it('still saves a different score, or the same score of another player', async () => {
      const other = await registerUser({ accountName: 'other' });

      expect((await saveScore(token, 42)).status).toBe(201);
      expect((await saveScore(token, 43)).status).toBe(201);
      expect((await saveScore(other.token, 42)).status).toBe(201);

      expect(await db.select().from(scores)).toHaveLength(3);
    });

    it.each([[{}], [{ score: 'abc' }], [{ score: -1 }], [{ score: 1.5 }], [{ score: 10_000_001 }], [{ score: '12' }]])(
      'returns 400 for invalid payload %j',
      async (body) => {
        const response = await request(app)
          .post('/api/scores/savescore')
          .set('Authorization', `Bearer ${token}`)
          .send(body);

        expect(response.status).toBe(400);
        expect(response.body).toEqual({ success: false, error: expect.stringMatching(/Score invalide/) });
      }
    );

    it('returns 400 for a malformed JSON body', async () => {
      const response = await request(app)
        .post('/api/scores/savescore')
        .set('Authorization', `Bearer ${token}`)
        .set('Content-Type', 'application/json')
        .send('{"score": 1');

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ success: false, error: 'Corps de requête JSON invalide' });
    });

    it('returns 401 without token', async () => {
      const response = await request(app).post('/api/scores/savescore').send({ score: 100 });
      expect(response.status).toBe(401);
    });

    it('returns 401 with an invalid token', async () => {
      const response = await saveScore('not-a-real-token', 100);
      expect(response.status).toBe(401);
    });
  });

  describe('GET /api/scores/me', () => {
    it("returns the authenticated user's 3 best scores", async () => {
      for (const score of [10, 50, 30, 40]) {
        await saveScore(token, score);
      }

      const response = await request(app).get('/api/scores/me').set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.data.map((entry) => entry.score)).toEqual([50, 40, 30]);
      expect(response.body.data[0]).toHaveProperty('createdAt');
    });

    it('requires authentication', async () => {
      const response = await request(app).get('/api/scores/me');
      expect(response.status).toBe(401);
      expect(response.body).toEqual({ success: false, error: 'Connexion requise' });
    });
  });

  describe('GET /api/scores/topscore/:userId (legacy)', () => {
    it("returns the authenticated user's 3 best scores", async () => {
      for (const score of [10, 50, 30, 40]) {
        await saveScore(token, score);
      }

      const response = await request(app)
        .get(`/api/scores/topscore/${user.id}`)
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.map((entry) => entry.score)).toEqual([50, 40, 30]);
      expect(response.body[0]).toHaveProperty('createdAt');
    });

    it('requires authentication', async () => {
      const response = await request(app).get(`/api/scores/topscore/${user.id}`);
      expect(response.status).toBe(401);
    });
  });

  describe('GET /api/scores/leaderboard', () => {
    it('returns the 10 best scores with usernames, best first', async () => {
      const second = await registerUser({ accountName: 'second', username: 'Second' });

      for (let i = 1; i <= 6; i += 1) {
        await saveScore(token, i * 10);
        await saveScore(second.token, i * 10 + 5);
      }

      const response = await request(app).get('/api/scores/leaderboard');

      expect(response.status).toBe(200);
      expect(response.body.data).toHaveLength(10);
      expect(response.body.data[0]).toMatchObject({ score: 65, username: 'Second' });
      expect(response.body.data[1]).toMatchObject({ score: 60, username: 'Test User' });
      const values = response.body.data.map((entry) => entry.score);
      expect(values).toEqual([...values].sort((a, b) => b - a));
    });

    it('returns an empty list when there are no scores', async () => {
      const response = await request(app).get('/api/scores/leaderboard');
      expect(response.body).toEqual({ success: true, data: [] });
    });
  });
});
