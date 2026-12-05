import request from 'supertest';
import { eq } from 'drizzle-orm';
import app from '../../server.js';
import { db } from '../../db/index.js';
import { scores } from '../../db/schema.js';
import { registerUser, seedScore } from '../helpers.js';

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
    const at = (minutes) => new Date(Date.UTC(2026, 0, 1, 0, minutes));

    it("lists each player's best score once, best first, with its rank", async () => {
      const second = await registerUser({ accountName: 'second', username: 'Second' });
      const third = await registerUser({ accountName: 'third', username: 'Third' });

      // Test User has the 6 best games, but must appear only once.
      for (let i = 1; i <= 6; i += 1) await seedScore(user.id, 1000 + i, at(i));
      await seedScore(second.user.id, 900, at(10));
      await seedScore(second.user.id, 950, at(11));
      await seedScore(third.user.id, 500, at(12));

      const response = await request(app).get('/api/scores/leaderboard');

      expect(response.status).toBe(200);
      expect(response.body.data).toEqual([
        { rank: 1, username: 'Test User', score: 1006, createdAt: at(6).toISOString() },
        { rank: 2, username: 'Second', score: 950, createdAt: at(11).toISOString() },
        { rank: 3, username: 'Third', score: 500, createdAt: at(12).toISOString() }
      ]);
    });

    it('keeps the 10 best players only', async () => {
      for (let i = 1; i <= 12; i += 1) {
        const player = await registerUser({ accountName: `player${i}`, username: `P${i}` });
        await seedScore(player.user.id, i * 10);
        await seedScore(player.user.id, i * 10 - 5);
      }

      const { body } = await request(app).get('/api/scores/leaderboard');

      expect(body.data).toHaveLength(10);
      expect(body.data.map((entry) => entry.username)).toEqual(['P12', 'P11', 'P10', 'P9', 'P8', 'P7', 'P6', 'P5', 'P4', 'P3']);
      expect(body.data.map((entry) => entry.rank)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    });

    it('breaks a tie with the oldest best score, and dates a best score by its first occurrence', async () => {
      const second = await registerUser({ accountName: 'second', username: 'Second' });
      await seedScore(user.id, 300, at(5));
      await seedScore(second.user.id, 300, at(3));
      // Second reached 300 again later: its best score still dates from minute 3.
      await seedScore(second.user.id, 300, at(9));

      const { body } = await request(app).get('/api/scores/leaderboard');

      expect(body.data).toEqual([
        { rank: 1, username: 'Second', score: 300, createdAt: at(3).toISOString() },
        { rank: 2, username: 'Test User', score: 300, createdAt: at(5).toISOString() }
      ]);
    });

    it('returns an empty list when there are no scores', async () => {
      const response = await request(app).get('/api/scores/leaderboard');
      expect(response.body).toEqual({ success: true, data: [] });
    });
  });

  describe('GET /api/scores/me/rank', () => {
    const getRank = (authToken) => request(app).get('/api/scores/me/rank').set('Authorization', `Bearer ${authToken}`);

    it("returns the player's position and best score, even outside the top 10", async () => {
      for (let i = 1; i <= 11; i += 1) {
        const player = await registerUser({ accountName: `player${i}`, username: `P${i}` });
        await seedScore(player.user.id, 1000 + i);
      }
      await seedScore(user.id, 40, new Date(Date.UTC(2026, 0, 2)));
      await seedScore(user.id, 20);

      const response = await getRank(token);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        success: true,
        data: { rank: 12, score: 40, createdAt: new Date(Date.UTC(2026, 0, 2)).toISOString() }
      });
    });

    it('matches the rank shown in the leaderboard', async () => {
      const second = await registerUser({ accountName: 'second', username: 'Second' });
      await seedScore(second.user.id, 500);
      await seedScore(user.id, 100);

      expect((await getRank(token)).body.data).toMatchObject({ rank: 2, score: 100 });
      expect((await getRank(second.token)).body.data).toMatchObject({ rank: 1, score: 500 });
    });

    it('returns null before the first score', async () => {
      const response = await getRank(token);
      expect(response.status).toBe(200);
      expect(response.body).toEqual({ success: true, data: null });
    });

    it('requires authentication', async () => {
      const response = await request(app).get('/api/scores/me/rank');
      expect(response.status).toBe(401);
    });
  });
});
