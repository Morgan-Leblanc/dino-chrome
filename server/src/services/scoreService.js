import { and, asc, desc, eq, gt, sql } from 'drizzle-orm';
import { db } from '../db/index.js';
import { scores, user } from '../db/schema.js';

const LEADERBOARD_SIZE = 10;
const TOP_SCORES_SIZE = 3;
// Same player + same score within this window = the same game sent twice.
const DUPLICATE_WINDOW_SECONDS = 5;

const toScore = (row) => ({
  id: row.id,
  score: row.score,
  userId: row.userId,
  createdAt: row.createdAt
});

// Returns { record, created }: created is false when the score was already saved just before.
const createScore = async ({ score, userId }) => db.transaction(async (tx) => {
  // Serialise the saves of a player so two simultaneous requests cannot both insert.
  await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${userId}))`);

  const [existing] = await tx
    .select()
    .from(scores)
    .where(and(
      eq(scores.userId, userId),
      eq(scores.score, score),
      gt(scores.createdAt, sql`now() - make_interval(secs => ${DUPLICATE_WINDOW_SECONDS})`)
    ))
    .orderBy(desc(scores.createdAt))
    .limit(1);

  if (existing) {
    return { record: toScore(existing), created: false };
  }

  const [newScore] = await tx
    .insert(scores)
    .values({ score, userId })
    .returning();

  return { record: toScore(newScore), created: true };
});

const getTopThreeScores = async (userId) => db
  .select({ score: scores.score, createdAt: scores.createdAt })
  .from(scores)
  .where(eq(scores.userId, userId))
  .orderBy(desc(scores.score), asc(scores.createdAt))
  .limit(TOP_SCORES_SIZE);

const getLeaderboard = async () => db
  .select({ score: scores.score, createdAt: scores.createdAt, username: user.name })
  .from(scores)
  .innerJoin(user, eq(user.id, scores.userId))
  .orderBy(desc(scores.score), asc(scores.createdAt))
  .limit(LEADERBOARD_SIZE);

const ScoreService = {
  createScore,
  getTopThreeScores,
  getLeaderboard
};

export default ScoreService;
