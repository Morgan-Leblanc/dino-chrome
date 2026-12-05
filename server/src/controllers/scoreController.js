import ScoreService from '../services/scoreService.js';
import { parseRunId, parseScore } from '../lib/validation.js';

/** Starts a game: its id must come back with the score (one score per run). */
export const startRun = async (req, res) => {
  const run = await ScoreService.createRun(req.user.id);
  res.status(201).json({ success: true, data: { runId: run.id, startedAt: run.startedAt } });
};

export const saveScore = async (req, res) => {
  const runId = parseRunId(req.body);
  const score = parseScore(req.body);
  const { record, created } = await ScoreService.saveRunScore({ runId, score, userId: req.user.id });
  res.status(created ? 201 : 200).json({
    success: true,
    message: created ? 'Score enregistré' : 'Score déjà enregistré',
    data: record
  });
};

/** Best scores of the authenticated player (never someone else's). */
export const getMyTopScores = async (req, res) => {
  const topScores = await ScoreService.getTopThreeScores(req.user.id);
  res.status(200).json({ success: true, data: topScores });
};

/** Legacy shape kept for clients older than v2: a bare array. */
export const getTopThreeScoresLegacy = async (req, res) => {
  res.status(200).json(await ScoreService.getTopThreeScores(req.user.id));
};

export const getLeaderboard = async (req, res) => {
  const leaderboard = await ScoreService.getLeaderboard();
  res.status(200).json({ success: true, data: leaderboard });
};

/** Position and best score of the authenticated player in the global ranking (null without score). */
export const getMyRank = async (req, res) => {
  const rank = await ScoreService.getPlayerRank(req.user.id);
  res.status(200).json({ success: true, data: rank });
};
