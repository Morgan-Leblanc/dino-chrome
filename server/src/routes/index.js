import { Router } from 'express';
import userRoutes from './user.js';
import scoreRoutes from './scores.js';

const router = Router();

router.use('/users', userRoutes);
router.use('/scores', scoreRoutes);

export default router;
