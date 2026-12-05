/**
 * Highest score a real run can reach, from the time the server measured between the run
 * creation (POST /api/scores/runs) and the save (POST /api/scores/savescore).
 *
 * Rules of the client engine (client/src/features/game/engine/{config,engine}.ts):
 * - the score grows by SCORE_PER_SECOND (60) per second of play time, and nothing else adds points
 *   (scrolls are counted apart);
 * - the ×1.5 speed-up every 10 s (capped at ×5) only moves the obstacles faster: it does not
 *   change the score rate;
 * - play time never runs faster than the wall clock: it stops while paused or crashed, and frame
 *   gaps above 250 ms are dropped.
 * So a run that lasted t seconds scores at most 60 × t. A unit test fails if those rules change.
 *
 * Tolerances (documented, deliberately generous towards honest players):
 * - LATENCY_TOLERANCE_MS = 10 s: the client starts the game without waiting for the run to be
 *   created, so the server clock starts late by the run request delay (mobile network, serverless
 *   and database cold starts). 10 s is worth 600 points.
 * - RATE_TOLERANCE = 2 %: timer and clock rate differences between the device and the server.
 *
 *   ceiling(t) = floor(60 × (1.02 × t + 10)), t in seconds.
 */
export const ENGINE_RULES = Object.freeze({ SCORE_PER_SECOND: 60 });

export const LATENCY_TOLERANCE_MS = 10_000;
export const RATE_TOLERANCE = 0.02;

/** A run older than this cannot be saved any more. */
export const RUN_MAX_AGE_MS = 2 * 60 * 60 * 1000;

export const maxPlausibleScore = (elapsedMs) => {
  const elapsed = Number.isFinite(elapsedMs) && elapsedMs > 0 ? elapsedMs : 0;
  const allowedMs = elapsed * (1 + RATE_TOLERANCE) + LATENCY_TOLERANCE_MS;
  // Rounded to the microsecond first so float noise (61.2 × 60 = 3672.0000000000005) cannot add a point.
  return Math.floor(Math.round(ENGINE_RULES.SCORE_PER_SECOND * allowedMs * 1000) / 1_000_000);
};
