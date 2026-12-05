import { Router } from 'express';
import { getProfile, setPseudo } from '../controllers/userController.js';
import requireAuth from '../middlewares/auth/requireAuth.js';

const router = Router();

router.get('/me', requireAuth, getProfile);
router.post('/me/username', requireAuth, setPseudo);

export default router;
