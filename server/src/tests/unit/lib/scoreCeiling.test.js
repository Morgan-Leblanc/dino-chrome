import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ENGINE_RULES,
  LATENCY_TOLERANCE_MS,
  maxPlausibleScore,
  RATE_TOLERANCE
} from '../../../lib/scoreCeiling.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const engineConfig = fs.readFileSync(
  path.resolve(here, '../../../../../client/src/features/game/engine/config.ts'),
  'utf8'
);
const engineSource = fs.readFileSync(
  path.resolve(here, '../../../../../client/src/features/game/engine/engine.ts'),
  'utf8'
);

describe('maxPlausibleScore', () => {
  it('allows the latency tolerance worth of points for a run saved at once', () => {
    expect(maxPlausibleScore(0)).toBe(600);
  });

  it('is 60 points per second plus 2 % and 10 s of tolerance', () => {
    // 60 s of play = 3600 points; ceiling = 60 × (60 × 1.02 + 10) = 4272.
    expect(maxPlausibleScore(60_000)).toBe(4272);
    expect(maxPlausibleScore(60_000)).toBeGreaterThan(60 * 60);
  });

  it('never decreases with time', () => {
    let previous = -1;
    for (let ms = 0; ms <= 7_200_000; ms += 7_919) {
      const value = maxPlausibleScore(ms);
      expect(value).toBeGreaterThanOrEqual(previous);
      previous = value;
    }
  });

  it('treats a negative or invalid duration as zero', () => {
    expect(maxPlausibleScore(-5_000)).toBe(600);
    expect(maxPlausibleScore(Number.NaN)).toBe(600);
  });

  it('exposes its tolerances', () => {
    expect(LATENCY_TOLERANCE_MS).toBe(10_000);
    expect(RATE_TOLERANCE).toBe(0.02);
  });
});

// The ceiling mirrors the client engine: fail loudly if its scoring rule changes.
describe('client engine rules', () => {
  it('still scores the same number of points per second', () => {
    expect(engineConfig).toMatch(new RegExp(`SCORE_PER_SECOND:\\s*${ENGINE_RULES.SCORE_PER_SECOND},`));
  });

  it('still adds score from play time only (the speed-up moves obstacles, not the score)', () => {
    const scoreLines = engineSource.split('\n').filter((line) => /state\.score\s*[+]?=/.test(line));
    expect(scoreLines.map((line) => line.trim())).toEqual([
      'state.score += (dt / 1000) * GAME_CONFIG.SCORE_PER_SECOND;'
    ]);
  });
});
