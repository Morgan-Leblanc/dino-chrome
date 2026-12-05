import { rateLimit } from 'express-rate-limit';
import { config } from '../../config/app.js';

const MINUTE = 60 * 1000;

/**
 * Rate limiter answering with the API error shape. Disabled under Jest unless `enabledInTests`
 * (the limiter tests build their own instances).
 */
export const createRateLimiter = ({ windowMs, limit, message, skip, enabledInTests = false }) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (req, res) => res.status(429).json({ success: false, error: message }),
    skip: (req, res) => (config.isTest && !enabledInTests) || Boolean(skip?.(req, res))
  });

/** Whole API, per IP. */
export const globalLimiter = createRateLimiter({
  windowMs: 15 * MINUTE,
  limit: 300,
  message: 'Trop de requêtes, réessaie dans quelques minutes'
});

/** Sign-up / sign-in attempts (custom routes and Better Auth endpoints), per IP. */
export const authLimiter = createRateLimiter({
  windowMs: 15 * MINUTE,
  limit: 20,
  message: 'Trop de tentatives de connexion, réessaie dans 15 minutes',
  // Only credential checks are limited: reading or closing a session is not.
  skip: (req) => req.method !== 'POST' || /\/(logout|sign-out)$/.test(req.path)
});

/** Score saves, per IP: one game lasts several seconds, 20 saves a minute is far above real play. */
export const scoreLimiter = createRateLimiter({
  windowMs: MINUTE,
  limit: 20,
  message: 'Trop de scores envoyés, réessaie dans une minute'
});

/** Game starts, per IP: separate from the saves so starting a game never eats a save. */
export const runLimiter = createRateLimiter({
  windowMs: MINUTE,
  limit: 30,
  message: 'Trop de parties lancées, réessaie dans une minute'
});
