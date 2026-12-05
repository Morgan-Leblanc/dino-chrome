import path from 'node:path';
import { expect, test } from '@playwright/test';
import dotenv from 'dotenv';
import pg from 'pg';

// Same database as the API started by playwright.config.ts (server/.env).
const { DATABASE_URL } = dotenv.config({ path: path.join(__dirname, '../server/.env') }).parsed ?? {};

const countScores = async (accountName: string) => {
  const client = new pg.Client({ connectionString: DATABASE_URL });
  await client.connect();
  try {
    const { rows } = await client.query(
      'SELECT count(*)::int AS count FROM scores s JOIN "user" u ON u.id = s.user_id WHERE u.username = $1',
      [accountName]
    );
    return rows[0].count as number;
  } finally {
    await client.end();
  }
};

test('a lost game saves its score once', async ({ page }) => {
  const accountName = `e2e_game_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  await page.goto('/');
  await page.getByLabel('Account name').fill(accountName);
  await page.getByLabel('Username').fill('E2E Gamer');
  await page.getByLabel('Password').fill('password123');
  await page.getByRole('button', { name: 'Register' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.getByLabel('Account name').fill(accountName);
  await page.getByLabel('Password').fill('password123');
  await page.getByRole('button', { name: 'Login' }).click();
  await expect(page).toHaveURL(/\/launcher$/);

  await page.getByAltText('Scott').click();
  await page.getByRole('button', { name: 'Start Game' }).click();
  await expect(page).toHaveURL(/\/game$/);

  const saves: number[] = [];
  page.on('response', (response) => {
    if (response.url().endsWith('/api/scores/savescore')) saves.push(response.status());
  });

  // Never jump: the first obstacle ends the game.
  await page.getByRole('button', { name: 'Start Game' }).click();
  await expect(page.getByText(/Score Final: \d+/)).toBeVisible({ timeout: 30_000 });
  // Leave time for a late duplicate request to show up.
  await page.waitForTimeout(2_000);

  expect(saves).toEqual([201]);
  expect(await countScores(accountName)).toBe(1);
});
