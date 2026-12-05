import dotenv from 'dotenv';

dotenv.config({ quiet: true });

const isTest = process.env.NODE_ENV === 'test';
const isProduction = process.env.NODE_ENV === 'production';

const DEFAULT_TEST_DATABASE_URL = 'postgres://morganleblanc@localhost:5432/dino_test';
const TEST_AUTH_SECRET = 'test-secret-only-used-by-jest-0123456789';

const requiredEnvVars = ['DATABASE_URL', 'BETTER_AUTH_SECRET'];

if (!isTest) {
  const missing = requiredEnvVars.filter((key) => !process.env[key]);

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
}

const splitOrigins = (...values) => values
  .filter(Boolean)
  .flatMap((value) => value.split(','))
  .map((origin) => origin.trim())
  .filter(Boolean);

export const config = {
  port: Number(process.env.PORT) || 5001,
  env: process.env.NODE_ENV,
  isTest,
  databaseUrl: isTest
    ? process.env.TEST_DATABASE_URL || DEFAULT_TEST_DATABASE_URL
    : process.env.DATABASE_URL,
  auth: {
    secret: process.env.BETTER_AUTH_SECRET || (isTest ? TEST_AUTH_SECRET : undefined),
    // En preview Vercel, BETTER_AUTH_URL (prod) ne correspond pas à l'hôte servi.
    baseURL:
      process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : process.env.BETTER_AUTH_URL || `http://localhost:${Number(process.env.PORT) || 5001}`
  },
  // The local Vite dev server is only trusted outside production.
  allowedOrigins: [
    ...(isProduction ? [] : ['http://localhost:3000']),
    ...splitOrigins(process.env.FRONTEND_URL, process.env.FRONTEND_URLS)
  ]
};
