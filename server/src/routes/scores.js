import { Router } from 'express';
import {
  getLeaderboard,
  getMyRank,
  getMyTopScores,
  getTopThreeScoresLegacy,
  saveScore,
  startRun
} from '../controllers/scoreController.js';
import requireAuth, { requireProfile } from '../middlewares/auth/requireAuth.js';
import { runLimiter, scoreLimiter } from '../middlewares/security/index.js';

const router = Router();

router.post('/runs', runLimiter, requireAuth, requireProfile, startRun);
router.post('/savescore', scoreLimiter, requireAuth, requireProfile, saveScore);
router.get('/me', requireAuth, getMyTopScores);
router.get('/me/rank', requireAuth, getMyRank);
// Before v2 the client sent its user id; it was always ignored in favour of the session.
router.get('/topscore/:userId', requireAuth, getTopThreeScoresLegacy);
router.get('/leaderboard', getLeaderboard);

export default router;
