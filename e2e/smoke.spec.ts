import { expect, test } from '@playwright/test';
import { register, uniqueAccount } from './helpers';

test('register, log out, log in again and open the leaderboard', async ({ page }) => {
  const accountName = uniqueAccount('e2e');
  await register(page, accountName);
  await expect(page.getByText('E2E Player')).toBeVisible();

  await page.getByRole('button', { name: 'Déconnexion' }).click();
  await expect(page).toHaveURL(/\/login$/);
  expect(await page.evaluate(() => localStorage.getItem('token'))).toBeNull();

  await page.getByLabel('Nom de compte').fill(accountName);
  await page.getByLabel('Mot de passe').fill('password123');
  await page.getByLabel('Mot de passe').press('Enter');
  await expect(page).toHaveURL(/\/launcher$/);

  await page.getByRole('button', { name: 'Classement' }).click();
  await expect(page.getByRole('dialog', { name: 'Classement' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Classement' })).toBeHidden();
});

test('shows the server error on bad credentials', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Nom de compte').fill('nobody_here');
  await page.getByLabel('Mot de passe').fill('wrong-password');
  await page.getByRole('button', { name: 'Se connecter' }).click();

  await expect(page.getByRole('alert')).toHaveText('Identifiants invalides');
});

test('a deep link to the SPA is served and protected', async ({ page }) => {
  await page.goto('/game');
  await expect(page).toHaveURL(/\/login$/);
});
