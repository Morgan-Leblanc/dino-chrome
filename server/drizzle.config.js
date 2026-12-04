import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema.js',
  out: './drizzle',
  dbCredentials: {
    // Migrations must bypass Neon's pooler: prefer the unpooled URL when Vercel provides it.
    url: process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL
  },
  strict: true,
  verbose: true
});
