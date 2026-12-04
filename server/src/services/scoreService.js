import { asc, desc, eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { scores, user } from '../db/schema.js';

const LEADERBOARD_SIZE = 10;
const TOP_SCORES_SIZE = 3;

const createScore = async ({ score, userId }) => {
  const [newScore] = await db
    .insert(scores)
    .values({ score, userId })
    .returning();

  return {
    id: newScore.id,
    score: newScore.score,
    userId: newScore.userId,
    createdAt: newScore.createdAt
  };
};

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
