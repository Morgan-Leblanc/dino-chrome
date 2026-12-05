import request from 'supertest';
import app from '../server.js';
import { db } from '../db/index.js';
import { sql, eq } from 'drizzle-orm';
import { gameRuns, scores } from '../db/schema.js';

export const registerUser = async ({
  accountName = 'testuser',
  username = 'Test User',
  password = 'password123'
} = {}) => {
  const response = await request(app)
    .post('/api/auth/register')
    .send({ accountName, username, password });

  if (response.status !== 201) {
    throw new Error(`register failed: ${response.status} ${JSON.stringify(response.body)}`);
  }

  return response.body.data;
};

/** Inserts a score straight into the database (no game run), to set up rankings. */
export const seedScore = async (userId, score, createdAt = new Date()) => {
  const [row] = await db.insert(scores).values({ userId, score, createdAt }).returning();
  return row;
};

/** Moves the start of a run `seconds` into the past (simulates a game that lasted that long). */
export const ageRun = async (runId, seconds) => {
  await db
    .update(gameRuns)
    .set({ startedAt: sql`now() - make_interval(secs => ${seconds})` })
    .where(eq(gameRuns.id, runId));
};
