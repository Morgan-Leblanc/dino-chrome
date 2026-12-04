import { Router } from 'express';
import { saveScore, getTopThreeScores, getLeaderboard } from '../controllers/scoreController.js';
import requireAuth from '../middlewares/auth/requireAuth.js';

const router = Router();

router.post('/savescore', requireAuth, saveScore);
router.get('/topscore/:userId', requireAuth, getTopThreeScores);
router.get('/leaderboard', getLeaderboard);

export default router;
