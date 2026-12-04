// Applies the versioned SQL migrations in ./drizzle.
// Uses DATABASE_URL_UNPOOLED when present (Neon): migrations should not go through the pooler.
// With NODE_ENV=test it targets TEST_DATABASE_URL (default: local dino_test).
import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';

const isTest = process.env.NODE_ENV === 'test';
const url = isTest
  ? process.env.TEST_DATABASE_URL || 'postgres://morganleblanc@localhost:5432/dino_test'
  : process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;

if (!url) {
  console.error('DATABASE_URL (or DATABASE_URL_UNPOOLED) is required');
  process.exit(1);
}

const migrationsFolder = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../drizzle');
const ssl = /sslmode=require|neon\.tech/.test(url) ? { rejectUnauthorized: true } : undefined;
const client = new pg.Client({ connectionString: url, ssl });

try {
  await client.connect();
  await migrate(drizzle(client), { migrationsFolder });
  console.log(`Migrations applied (${new URL(url).pathname.slice(1)})`);
} catch (error) {
  console.error('Migration failed:', error.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
