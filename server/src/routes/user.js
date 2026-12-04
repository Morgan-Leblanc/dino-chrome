import { Router } from 'express';
import { getProfile } from '../controllers/userController.js';
import requireAuth from '../middlewares/auth/requireAuth.js';

const router = Router();

router.get('/me', requireAuth, getProfile);

export default router;
