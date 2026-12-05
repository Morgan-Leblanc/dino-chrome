import express, { Router } from 'express';
import * as AuthController from '../controllers/authController.js';
import * as OAuthController from '../controllers/oauthController.js';

const router = Router();
const json = express.json({ limit: '10kb' });

// Body parsing is scoped to these routes: the Better Auth handler mounted after this
// router on /api/auth must receive the raw request stream.
router.post('/register', json, AuthController.register);
router.post('/login', json, AuthController.login);
router.post('/logout', AuthController.logout);

// Google / Discord sign-in (see services/oauthService.js for the whole flow).
router.get('/providers', OAuthController.listProviders);
router.get('/oauth/complete', OAuthController.completeSignIn);
router.post('/oauth/exchange', json, OAuthController.exchangeCode);
router.get('/oauth/:provider', OAuthController.startSignIn);

export default router;
