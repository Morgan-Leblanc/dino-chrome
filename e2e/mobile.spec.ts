import { expect, test } from '@playwright/test';
import { register, uniqueAccount } from './helpers';

test('on a phone, a tap on the scene makes the character jump', async ({ page }) => {
  await register(page, uniqueAccount('e2e_mob'));

  // No horizontal scroll on the launcher.
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  await page.getByRole('radio', { name: 'Belinda' }).tap();
  await page.getByRole('button', { name: 'Jouer' }).tap();
  await page.getByRole('button', { name: 'Lancer la partie' }).tap();

  const character = page.locator('.scene-character');
  const groundY = (await character.boundingBox())?.y ?? 0;
  await page.locator('.scene').tap({ position: { x: 200, y: 400 } });
  await page.waitForTimeout(400);
  const jumpY = (await character.boundingBox())?.y ?? 0;

  expect(groundY - jumpY).toBeGreaterThan(150);
});
