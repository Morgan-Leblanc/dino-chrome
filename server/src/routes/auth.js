import express, { Router } from 'express';
import * as AuthController from '../controllers/authController.js';

const router = Router();

// Body parsing is scoped to these routes: the Better Auth handler mounted after this
// router on /api/auth must receive the raw request stream.
router.post('/register', express.json(), AuthController.register);
router.post('/login', express.json(), AuthController.login);
router.post('/logout', AuthController.logout);

export default router;
