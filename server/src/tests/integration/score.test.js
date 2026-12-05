import request from 'supertest';
import { eq } from 'drizzle-orm';
import app from '../../server.js';
import { db } from '../../db/index.js';
import { gameRuns, scores } from '../../db/schema.js';
import { maxPlausibleScore, RUN_MAX_AGE_MS } from '../../lib/scoreCeiling.js';
import { ageRun, registerUser, seedScore } from '../helpers.js';

const startRun = (token) => request(app)
  .post('/api/scores/runs')
  .set('Authorization', `Bearer ${token}`)
  .send();

const saveScore = (token, runId, score) => request(app)
  .post('/api/scores/savescore')
  .set('Authorization', `Bearer ${token}`)
  .send({ runId, score });

/** Starts a run that began `seconds` ago and returns its id. */
const runStartedAgo = async (token, seconds = 60) => {
  const { body } = await startRun(token);
  await ageRun(body.data.runId, seconds);
  return body.data.runId;
};

describe('Score routes', () => {
  let token;
  let user;

  beforeEach(async () => {
    ({ token, user } = await registerUser());
  });

  describe('POST /api/scores/runs', () => {
    it('starts a run for the authenticated user', async () => {
      const response = await startRun(token);

      expect(response.status).toBe(201);
      expect(response.body.data.runId).toMatch(/^[0-9a-f-]{36}$/);
      const [run] = await db.select().from(gameRuns).where(eq(gameRuns.id, response.body.data.runId));
      expect(run).toMatchObject({ userId: user.id, consumed: false });
    });

    it('gives a different id to every run', async () => {
      const [a, b] = await Promise.all([startRun(token), startRun(token)]);
      expect(a.body.data.runId).not.toBe(b.body.data.runId);
    });

    it('forgets the expired runs of the player', async () => {
      const old = await runStartedAgo(token, RUN_MAX_AGE_MS / 1000 + 60);
      await startRun(token);

      expect(await db.select().from(gameRuns).where(eq(gameRuns.id, old))).toHaveLength(0);
    });

    it('returns 401 without token', async () => {
      const response = await request(app).post('/api/scores/runs');
      expect(response.status).toBe(401);
    });
  });

  describe('POST /api/scores/savescore', () => {
    it('saves a plausible score of a run and consumes the run', async () => {
      const runId = await runStartedAgo(token, 60);
      const response = await saveScore(token, runId, 3000);

      expect(response.status).toBe(201);
      expect(response.body.data).toMatchObject({ score: 3000, userId: user.id });
      const [run] = await db.select().from(gameRuns).where(eq(gameRuns.id, runId));
      expect(run.consumed).toBe(true);
    });

    it('accepts the ceiling itself for the elapsed time', async () => {
      const runId = await runStartedAgo(token, 30);
      const response = await saveScore(token, runId, maxPlausibleScore(30_000));
      expect(response.status).toBe(201);
    });

    it('refuses a score above what the run could reach, without consuming the run', async () => {
      const runId = await runStartedAgo(token, 30);
      const response = await saveScore(token, runId, maxPlausibleScore(30_000) + 100);

      expect(response.status).toBe(422);
      expect(response.body).toEqual({ success: false, error: expect.stringMatching(/impossible/) });
      expect(await db.select().from(scores)).toHaveLength(0);
      const [run] = await db.select().from(gameRuns).where(eq(gameRuns.id, runId));
      expect(run.consumed).toBe(false);
    });

    it('refuses a big score sent right after the run started', async () => {
      const { body } = await startRun(token);
      const response = await saveScore(token, body.data.runId, 50_000);
      expect(response.status).toBe(422);
    });

    it('refuses a save without run', async () => {
      const response = await request(app)
        .post('/api/scores/savescore')
        .set('Authorization', `Bearer ${token}`)
        .send({ score: 10 });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ success: false, error: expect.stringMatching(/Partie invalide/) });
    });

    it.each([['not-a-uuid'], [42], ['']])('refuses a malformed run id %j', async (runId) => {
      const response = await saveScore(token, runId, 10);
      expect(response.status).toBe(400);
    });

    it('refuses an unknown run', async () => {
      const response = await saveScore(token, '00000000-0000-4000-8000-000000000000', 10);
      expect(response.status).toBe(404);
    });

    it("refuses another player's run, and leaves it usable by its owner", async () => {
      const other = await registerUser({ accountName: 'other' });
      const runId = await runStartedAgo(other.token, 60);

      const stolen = await saveScore(token, runId, 100);
      expect(stolen.status).toBe(404);
      expect(stolen.body.error).toBe('Partie introuvable');

      expect((await saveScore(other.token, runId, 100)).status).toBe(201);
    });

    it('refuses a second score for a consumed run', async () => {
      const runId = await runStartedAgo(token, 60);
      expect((await saveScore(token, runId, 100)).status).toBe(201);

      const response = await saveScore(token, runId, 200);
      expect(response.status).toBe(409);
      expect(await db.select().from(scores)).toHaveLength(1);
    });

    it('answers the same save of a run twice (retry) without inserting it twice', async () => {
      const runId = await runStartedAgo(token, 60);
      const [first, second] = await Promise.all([saveScore(token, runId, 42), saveScore(token, runId, 42)]);
      const third = await saveScore(token, runId, 42);

      expect([first.status, second.status].sort()).toEqual([200, 201]);
      expect(third.status).toBe(200);
      expect(second.body.data.id).toBe(first.body.data.id);
      expect(third.body.data.id).toBe(first.body.data.id);
      expect(await db.select().from(scores).where(eq(scores.userId, user.id))).toHaveLength(1);
    });

    it('refuses an expired run', async () => {
      const runId = await runStartedAgo(token, RUN_MAX_AGE_MS / 1000 + 1);
      const response = await saveScore(token, runId, 100);

      expect(response.status).toBe(410);
      expect(response.body.error).toMatch(/expirée/);
    });

    it('ignores a userId sent in the body', async () => {
      const other = await registerUser({ accountName: 'other' });
      const runId = await runStartedAgo(token, 60);
      const response = await request(app)
        .post('/api/scores/savescore')
        .set('Authorization', `Bearer ${token}`)
        .send({ runId, score: 5, userId: other.user.id });

      expect(response.status).toBe(201);
      expect(response.body.data.userId).toBe(user.id);
    });

    it.each([[{}], [{ score: 'abc' }], [{ score: -1 }], [{ score: 1.5 }], [{ score: 10_000_001 }], [{ score: '12' }]])(
      'returns 400 for invalid score %j',
      async (body) => {
        const runId = await runStartedAgo(token, 60);
        const response = await request(app)
          .post('/api/scores/savescore')
          .set('Authorization', `Bearer ${token}`)
          .send({ runId, ...body });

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
      const response = await saveScore('not-a-real-token', '00000000-0000-4000-8000-000000000000', 100);
      expect(response.status).toBe(401);
    });
  });

  describe('GET /api/scores/me', () => {
    it("returns the authenticated user's 3 best scores", async () => {
      for (const score of [10, 50, 30, 40]) {
        await seedScore(user.id, score);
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
        await seedScore(user.id, score);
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
