import pg from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { config } from '../config/app.js';
import * as schema from './schema.js';

// Neon (and most hosted Postgres) require TLS; the local dev/test database does not.
export const needsSsl = (url = '') => /sslmode=require|neon\.tech/.test(url);

export const pool = new pg.Pool({
  connectionString: config.databaseUrl,
  ssl: needsSsl(config.databaseUrl) ? { rejectUnauthorized: true } : undefined,
  // Serverless functions should keep few connections open; Neon's pooled URL does the rest.
  max: Number(process.env.PG_POOL_MAX) || 5
});

export const db = drizzle(pool, { schema });
