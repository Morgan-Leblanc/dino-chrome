import { sql } from 'drizzle-orm';
import { db, pool } from '../db/index.js';

beforeEach(async () => {
  await db.execute(sql`TRUNCATE TABLE "scores", "game_runs", "session", "account", "verification", "user" CASCADE`);
});

afterAll(async () => {
  await pool.end();
});
