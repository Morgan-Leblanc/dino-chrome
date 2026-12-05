import express from 'express';
import cors from 'cors';
import { toNodeHandler } from 'better-auth/node';
import { authLimiter, globalLimiter, helmet } from './middlewares/security/index.js';
import { corsOptions } from './config/cors.js';
import { config } from './config/app.js';
import { notFoundHandler, errorHandler } from './middlewares/errorHandler.js';
import { auth } from './lib/auth.js';
import authRoutes from './routes/auth.js';
import routes from './routes/index.js';

const app = express();

// Vercel (and most hosts) sit behind one proxy: needed for correct client IPs in rate limiting.
app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use(cors(corsOptions));
app.use(helmet);
app.use(globalLimiter);

// Custom auth API used by the client (register/login/logout), then the Better Auth handler
// (get-session, sign-in/username, sign-out, ...). Neither may sit behind express.json().
app.use('/api/auth', authLimiter);
app.use('/api/auth', authRoutes);
app.all('/api/auth/*splat', toNodeHandler(auth));

app.use(express.json({ limit: '10kb' }));
app.use('/api', routes);

app.use(notFoundHandler);
app.use(errorHandler);

if (!config.isTest) {
  app.listen(config.port, () => {
    console.log(`Server is running on port ${config.port}`);
  });
}

export default app;
