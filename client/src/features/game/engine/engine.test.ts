import { GAME_CONFIG } from './config';
import { GameEngine, speedMultiplierAt } from './engine';
import type { EngineEvent } from './types';

const WIDTH = 1200;

/** Deterministic random: always a "hearth" obstacle carrying a scroll. */
const withScroll = () => 0;
/** Always a "cloud" obstacle without scroll. */
const withoutScroll = () => 0.99;

const run = (engine: GameEngine, durationMs: number, fps: number, onFrame?: (time: number) => void) => {
  const frame = 1000 / fps;
  const events: EngineEvent[] = [];
  for (let elapsed = 0; elapsed < durationMs - 1e-9; elapsed += frame) {
    onFrame?.(engine.state.time);
    events.push(...engine.advance(Math.min(frame, durationMs - elapsed)));
  }
  return events;
};

const startedEngine = (random = withoutScroll) => {
  const engine = new GameEngine(WIDTH, { random });
  engine.start();
  return engine;
};

describe('GameEngine', () => {
  it('stays idle until started', () => {
    const engine = new GameEngine(WIDTH);
    expect(engine.advance(1000)).toEqual([]);
    expect(engine.state).toMatchObject({ status: 'ready', time: 0, score: 0, obstacles: [] });
    expect(engine.jump()).toBe(false);
  });

  it('runs at the same speed whatever the frame rate', () => {
    const slow = startedEngine();
    const fast = startedEngine();
    run(slow, 3_000, 30);
    run(fast, 3_000, 144);

    expect(slow.displayedScore).toBe(180);
    expect(fast.displayedScore).toBe(180);
    expect(slow.state.obstacles).toHaveLength(1);
    expect(fast.state.obstacles).toHaveLength(1);
    expect(slow.state.obstacles[0]?.x).toBeCloseTo(fast.state.obstacles[0]?.x ?? NaN, 5);
    // Spawned at 2 s on the right edge, then 1 s at 300 px/s.
    expect(slow.state.obstacles[0]?.x).toBeCloseTo(WIDTH - 300, 5);
  });

  it('crashes into an obstacle when the player never jumps, then ends the game once', () => {
    const engine = startedEngine();
    const events = run(engine, 10_000, 60);

    expect(events.filter((event) => event.type === 'crash')).toHaveLength(1);
    const over = events.filter((event) => event.type === 'over');
    expect(over).toHaveLength(1);
    // The obstacle hitbox reaches the character hitbox right edge (500) after 2 s + 700 px / 300 px/s.
    expect(over[0]).toEqual({ type: 'over', score: 260, scrolls: 0 });
    expect(engine.state.status).toBe('over');
    expect(engine.advance(1000)).toEqual([]);
  });

  it('freezes the world during the crash animation', () => {
    const engine = startedEngine();
    const events: EngineEvent[] = [];
    while (!events.some((event) => event.type === 'crash')) events.push(...engine.advance(1000 / 60));
    const { score, obstacles } = engine.state;
    const x = obstacles[0]?.x;

    engine.advance(GAME_CONFIG.CRASH_MS / 2);
    expect(engine.state.status).toBe('crashed');
    expect(engine.state.score).toBe(score);
    expect(engine.state.obstacles[0]?.x).toBe(x);
    expect(engine.jump()).toBe(false);
  });

  it('clears an obstacle with a well-timed jump and picks up its scroll', () => {
    const engine = startedEngine(withScroll);
    let jumped = false;
    const events = run(engine, 6_000, 60, (time) => {
      if (!jumped && time >= 3_950) jumped = engine.jump();
    });

    expect(jumped).toBe(true);
    expect(events.filter((event) => event.type === 'crash')).toHaveLength(0);
    expect(events).toContainEqual({ type: 'collect', scrolls: 1 });
    expect(engine.state.scrolls).toBe(1);
  });

  it('applies the original jump cooldown', () => {
    const engine = startedEngine();
    expect(engine.jump()).toBe(true);
    run(engine, 1_000, 60);
    expect(engine.state.playerY).toBeGreaterThan(0);
    expect(engine.jump()).toBe(false);
    run(engine, 100, 60);
    expect(engine.jump()).toBe(true);
  });

  it('reaches the original jump height after 600 ms and lands after 1200 ms', () => {
    const engine = startedEngine();
    engine.jump();
    run(engine, GAME_CONFIG.JUMP_RISE_MS, 60);
    expect(engine.state.playerY).toBeCloseTo(GAME_CONFIG.JUMP_HEIGHT, 0);
    run(engine, GAME_CONFIG.JUMP_RISE_MS + 20, 60);
    expect(engine.state.playerY).toBe(0);
    expect(engine.state.jump).toBeNull();
  });

  it('does not move while paused', () => {
    const engine = startedEngine();
    run(engine, 2_500, 60);
    engine.pause();
    const snapshot = structuredClone(engine.state);

    expect(engine.advance(5_000)).toEqual([]);
    expect(engine.jump()).toBe(false);
    expect(engine.state).toEqual(snapshot);

    engine.resume();
    engine.advance(100);
    expect(engine.state.time).toBeCloseTo(snapshot.time + 100, 5);
  });

  it('drops a huge frame gap instead of teleporting the obstacles', () => {
    const engine = startedEngine();
    run(engine, 2_100, 60);
    const before = engine.state.time;
    engine.advance(30_000);
    expect(engine.state.time).toBeCloseTo(before + GAME_CONFIG.MAX_STEP_MS, 5);
    expect(engine.state.status).toBe('running');
  });

  it('removes obstacles once they leave the screen', () => {
    const engine = startedEngine();
    engine.resize(100);
    // Character at x = 33: keep it in the air so nothing hits it.
    run(engine, 2_500, 60, () => engine.jump());
    expect(engine.state.obstacles.every((obstacle) => obstacle.x + GAME_CONFIG.OBSTACLE_HITBOX_SIZE > 0)).toBe(true);
  });

  it('restarts from scratch', () => {
    const engine = startedEngine();
    run(engine, 10_000, 60);
    engine.start();
    expect(engine.state).toMatchObject({ status: 'running', time: 0, score: 0, scrolls: 0, obstacles: [] });
  });
});

describe('speedMultiplierAt', () => {
  it('speeds up by x1.5 every 10 s, capped at x5', () => {
    expect(speedMultiplierAt(0)).toBe(1);
    expect(speedMultiplierAt(9_999)).toBe(1);
    expect(speedMultiplierAt(10_000)).toBe(1.5);
    expect(speedMultiplierAt(20_000)).toBe(2.25);
    expect(speedMultiplierAt(40_000)).toBe(5);
    expect(speedMultiplierAt(120_000)).toBe(5);
  });
});
