import { config } from './app.js';

export const corsOptions = {
  origin(origin, callback) {
    if (!origin || config.allowedOrigins.includes(origin)) {
      callback(null, true);
      return;
    }

    callback(null, false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  // Sent by the Better Auth bearer plugin on sign-in.
  exposedHeaders: ['set-auth-token'],
  preflightContinue: false,
  optionsSuccessStatus: 204
};
