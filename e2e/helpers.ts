import path from 'node:path';
import { expect, type Page } from '@playwright/test';
import dotenv from 'dotenv';
import pg from 'pg';

// Same database as the API started by playwright.config.ts (server/.env).
const { DATABASE_URL } = dotenv.config({ path: path.join(__dirname, '../server/.env'), quiet: true }).parsed ?? {};

/** API started by playwright.config.ts. */
export const API_URL = 'http://localhost:5101';

/** Matches a number as the app formats it (fr-FR groups thousands with a narrow space). */
export const frenchNumber = (value: number) =>
  new RegExp(String(value).replace(/\B(?=(\d{3})+(?!\d))/g, '\\s?'));

export const uniqueAccount = (prefix: string) =>
  `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

export const countScores = async (accountName: string) => {
  const client = new pg.Client({ connectionString: DATABASE_URL });
  await client.connect();
  try {
    const { rows } = await client.query<{ count: number }>(
      'SELECT count(*)::int AS count FROM scores s JOIN "user" u ON u.id = s.user_id WHERE u.username = $1',
      [accountName.toLowerCase()]
    );
    return rows[0]?.count ?? 0;
  } finally {
    await client.end();
  }
};

/** Signs up through the UI; the app opens the launcher right away. */
export const register = async (page: Page, accountName: string, username = 'E2E Player') => {
  await page.goto('/');
  await page.getByLabel('Nom de compte').fill(accountName);
  await page.getByLabel('Pseudo').fill(username);
  await page.getByLabel('Mot de passe').fill('password123');
  await page.getByRole('button', { name: 'Créer le compte' }).click();
  await expect(page).toHaveURL(/\/launcher$/);
};
