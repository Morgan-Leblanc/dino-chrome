import { expect, test, type Page } from '@playwright/test';
import { countScores, register, uniqueAccount } from './helpers';

const watchSaves = (page: Page) => {
  const saves: number[] = [];
  page.on('response', (response) => {
    if (response.url().endsWith('/api/scores/savescore')) saves.push(response.status());
  });
  return saves;
};

const openGame = async (page: Page) => {
  await page.getByRole('radio', { name: 'Scott' }).check();
  await page.getByRole('button', { name: 'Jouer' }).click();
  await expect(page).toHaveURL(/\/game$/);
};

test('a lost game saves its score once', async ({ page }) => {
  const accountName = uniqueAccount('e2e_game');
  await register(page, accountName, 'E2E Gamer');
  await openGame(page);
  const saves = watchSaves(page);

  // Never jump: the first obstacle ends the game.
  await page.getByRole('button', { name: 'Lancer la partie' }).click();
  await expect(page.getByRole('heading', { name: 'Partie terminée' })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText('Score enregistré')).toBeVisible();
  // Leave time for a late duplicate request to show up.
  await page.waitForTimeout(2_000);

  expect(saves).toEqual([201]);
  expect(await countScores(accountName)).toBe(1);
});

test('a bot plays a full run with the keyboard, then the score is saved once and listed', async ({ page }) => {
  const accountName = uniqueAccount('e2e_bot');
  await register(page, accountName, 'E2E Bot');
  await openGame(page);
  const saves = watchSaves(page);

  await page.getByRole('button', { name: 'Lancer la partie' }).click();

  // The bot watches the obstacles like a player would: it measures their speed
  // and jumps so that the top of its jump (600 ms) lands over the obstacle.
  await page.evaluate(() => {
    const character = document.querySelector<HTMLElement>('.scene-character');
    const seen = new Map<string, { left: number; at: number }>();
    const RISE_S = 0.6;
    // Sprite-to-sprite distance at which the hitboxes start / stop overlapping (80 + 60 px hitboxes).
    const CONTACT_PX = 50;
    const OVERLAP_PX = 140;

    const timer = window.setInterval(() => {
      const stopped = (window as unknown as { botStopped?: boolean }).botStopped;
      if (stopped || !character || !document.querySelector('.scene[data-status="running"]')) {
        window.clearInterval(timer);
        return;
      }
      const now = performance.now() / 1000;
      const charRight = character.getBoundingClientRect().right;
      let jump = false;

      for (const obstacle of document.querySelectorAll<HTMLElement>('.scene-obstacle')) {
        const id = obstacle.dataset.obstacleId ?? '';
        const left = obstacle.getBoundingClientRect().left;
        // Speed measured over the whole time the obstacle has been seen (per-frame samples are noisy).
        const first = seen.get(id) ?? { left, at: now };
        seen.set(id, first);
        if (now - first.at < 0.1) continue;

        const speed = (first.left - left) / (now - first.at);
        const gap = left - charRight;
        if (speed <= 0 || gap + CONTACT_PX < 0) continue;
        const timeToContact = (gap + CONTACT_PX) / speed;
        const overlap = OVERLAP_PX / speed;
        if (timeToContact <= RISE_S - overlap / 2) jump = true;
      }

      if (jump) window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', bubbles: true, cancelable: true }));
    }, 16);
  });

  // 15 s of play: about six obstacles cleared and one speed-up. Then the bot lets go and loses.
  await expect
    .poll(async () => Number(await page.getByTestId('score').textContent()), { timeout: 25_000 })
    .toBeGreaterThan(900);
  expect(saves).toEqual([]);
  await page.evaluate(() => Object.assign(window, { botStopped: true }));
  await expect(page.getByRole('heading', { name: 'Partie terminée' })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText('Score enregistré')).toBeVisible();
  await page.waitForTimeout(1_500);

  expect(saves).toEqual([201]);
  expect(await countScores(accountName)).toBe(1);

  const finalScore = Number(await page.locator('.overlay-score-value').textContent());
  await page.getByRole('link', { name: 'Menu' }).click();
  await expect(page.getByText(`Dernière partie : ${finalScore} points`)).toBeVisible();
  await page.getByRole('button', { name: 'Mes scores' }).click();
  await expect(page.getByRole('dialog', { name: 'Mes meilleurs scores' }).getByRole('listitem')).toHaveCount(1);
});

test('the game pauses when the tab is hidden', async ({ page }) => {
  await register(page, uniqueAccount('e2e_pause'));
  await openGame(page);
  await page.getByRole('button', { name: 'Lancer la partie' }).click();
  await page.waitForTimeout(500);

  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(page.getByRole('heading', { name: 'Pause' })).toBeVisible();
  const score = await page.getByTestId('score').textContent();
  await page.waitForTimeout(1_000);
  expect(await page.getByTestId('score').textContent()).toBe(score);
});
