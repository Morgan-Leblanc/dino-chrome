import { expect, test } from '@playwright/test';

test('register, login, open the leaderboard and log out', async ({ page }) => {
  const accountName = `e2e_${Date.now()}`;

  await page.goto('/');
  await page.getByLabel('Account name').fill(accountName);
  await page.getByLabel('Username').fill('E2E Player');
  await page.getByLabel('Password').fill('password123');
  await page.getByRole('button', { name: 'Register' }).click();

  await expect(page).toHaveURL(/\/login$/);
  await page.getByLabel('Account name').fill(accountName);
  await page.getByLabel('Password').fill('password123');
  await page.getByRole('button', { name: 'Login' }).click();

  await expect(page).toHaveURL(/\/launcher$/);
  await expect(page.getByText('E2E Player')).toBeVisible();

  await page.getByRole('button', { name: 'Leaderboard' }).click();
  await expect(page.getByText('Global Leaderboard')).toBeVisible();
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: 'Logout' }).click();
  await expect(page).toHaveURL(/\/login$/);
  expect(await page.evaluate(() => localStorage.getItem('token'))).toBeNull();
});

test('shows the server error on bad credentials', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Account name').fill('nobody_here');
  await page.getByLabel('Password').fill('wrong-password');
  await page.getByRole('button', { name: 'Login' }).click();

  await expect(page.getByText('Identifiants invalides')).toBeVisible();
});
