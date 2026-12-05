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

/**
 * Best score of every player, ranked. A player's best score is their highest one, dated by its
 * first occurrence; equal best scores are ranked by that date (oldest first), then by user id
 * so the order is total and the rank of a player is stable.
 */
const rankedBestScores = sql`
  WITH best AS (
    SELECT DISTINCT ON (${scores.userId}) ${scores.userId} AS user_id, ${scores.score} AS score, ${scores.createdAt} AS created_at
    FROM ${scores}
    ORDER BY ${scores.userId}, ${scores.score} DESC, ${scores.createdAt} ASC
  )
  SELECT best.user_id, best.score, best.created_at,
    (ROW_NUMBER() OVER (ORDER BY best.score DESC, best.created_at ASC, best.user_id ASC))::int AS rank
  FROM best
`;

// Raw queries get timestamps as Postgres text: return the same ISO strings as the query builder.
const isoDate = (column) => sql`to_char(${column} AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`;

const getLeaderboard = async () => {
  const { rows } = await db.execute(sql`
    SELECT ranked.rank, ${user.name} AS username, ranked.score, ${isoDate(sql`ranked.created_at`)} AS created_at
    FROM (${rankedBestScores}) AS ranked
    INNER JOIN ${user} ON ${user.id} = ranked.user_id
    WHERE ranked.rank <= ${LEADERBOARD_SIZE}
    ORDER BY ranked.rank
  `);
  return rows.map((row) => ({ rank: row.rank, username: row.username, score: row.score, createdAt: row.created_at }));
};

/** Position of a player in the global ranking (same order as the leaderboard), null without score. */
const getPlayerRank = async (userId) => {
  const { rows } = await db.execute(sql`
    SELECT ranked.rank, ranked.score, ${isoDate(sql`ranked.created_at`)} AS created_at
    FROM (${rankedBestScores}) AS ranked
    WHERE ranked.user_id = ${userId}
  `);
  const [row] = rows;
  return row ? { rank: row.rank, score: row.score, createdAt: row.created_at } : null;
};

const ScoreService = {
  createScore,
  getTopThreeScores,
  getLeaderboard,
  getPlayerRank
};

export default ScoreService;
