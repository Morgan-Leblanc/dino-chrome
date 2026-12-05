import { and, asc, desc, eq, lt, sql } from 'drizzle-orm';
import { db } from '../db/index.js';
import { gameRuns, scores, user } from '../db/schema.js';
import { HttpError } from '../lib/httpError.js';
import { maxPlausibleScore, RUN_MAX_AGE_MS } from '../lib/scoreCeiling.js';

const LEADERBOARD_SIZE = 10;
const TOP_SCORES_SIZE = 3;

const toScore = (row) => ({
  id: row.id,
  score: row.score,
  userId: row.userId,
  createdAt: row.createdAt
});

/** Starts a game on the server, and forgets the player's runs too old to be saved. */
const createRun = async (userId) => {
  await db
    .delete(gameRuns)
    .where(and(
      eq(gameRuns.userId, userId),
      lt(gameRuns.startedAt, sql`now() - make_interval(secs => ${RUN_MAX_AGE_MS / 1000})`)
    ));
  const [run] = await db.insert(gameRuns).values({ userId }).returning();
  return run;
};

/**
 * Saves the score of a run. Returns { record, created }: created is false when the same score
 * was already saved for this run (a retried request), so a game never counts twice.
 * Throws an HttpError when the run is unknown, someone else's, expired, already scored,
 * or when the score is above what the elapsed time allows.
 */
const saveRunScore = async ({ runId, userId, score }) => db.transaction(async (tx) => {
  // Row lock: two simultaneous saves of the same run are handled one after the other.
  // Elapsed time is measured on the database clock, the same one that set started_at.
  const [run] = await tx
    .select({
      userId: gameRuns.userId,
      consumed: gameRuns.consumed,
      elapsedMs: sql`extract(epoch from (now() - ${gameRuns.startedAt})) * 1000`.mapWith(Number)
    })
    .from(gameRuns)
    .where(eq(gameRuns.id, runId))
    .for('update');

  // Someone else's run answers like an unknown one.
  if (!run || run.userId !== userId) throw new HttpError(404, 'Partie introuvable');

  if (run.consumed) {
    const [existing] = await tx.select().from(scores).where(eq(scores.runId, runId));
    if (existing && existing.score === score) return { record: toScore(existing), created: false };
    throw new HttpError(409, 'Cette partie a déjà un score enregistré');
  }

  if (run.elapsedMs > RUN_MAX_AGE_MS) throw new HttpError(410, 'Partie expirée : relance une partie');

  if (score > maxPlausibleScore(run.elapsedMs)) {
    throw new HttpError(422, 'Score impossible pour la durée de la partie');
  }

  await tx.update(gameRuns).set({ consumed: true }).where(eq(gameRuns.id, runId));
  const [newScore] = await tx.insert(scores).values({ score, userId, runId }).returning();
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
  createRun,
  saveRunScore,
  getTopThreeScores,
  getLeaderboard,
  getPlayerRank
};

export default ScoreService;
