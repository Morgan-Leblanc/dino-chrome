import { GAME_CONFIG } from './config';
import { characterHitbox, characterPickupBox, obstacleHitbox, overlaps, scrollBox } from './collisions';
import { easeStandard } from './easing';
import type { EngineEvent, EngineState, ObstacleType } from './types';

const OBSTACLE_TYPES: readonly ObstacleType[] = ['hearth', 'time', 'cloud'];
const JUMP_TOTAL_MS = GAME_CONFIG.JUMP_RISE_MS * 2;
const JUMP_READY_AFTER_MS = GAME_CONFIG.JUMP_RISE_MS + GAME_CONFIG.JUMP_COOLDOWN_MS;
/** Absorbs floating-point drift from summing many small steps. */
const EPSILON = 1e-6;

export interface EngineOptions {
  /** Injected for deterministic tests. */
  random?: () => number;
}

export const speedMultiplierAt = (time: number): number =>
  Math.min(
    GAME_CONFIG.MAX_SPEED_MULTIPLIER,
    GAME_CONFIG.SPEED_UP_FACTOR ** Math.floor(time / GAME_CONFIG.SPEED_UP_EVERY_MS)
  );

const initialState = (width: number): EngineState => ({
  status: 'ready',
  time: 0,
  score: 0,
  scrolls: 0,
  width,
  playerY: 0,
  jump: null,
  obstacles: [],
  nextObstacleId: 1,
  nextSpawnAt: GAME_CONFIG.SPAWN_INTERVAL_MS,
  backgroundOffset: 0,
  crashedAt: null,
  lastCollectAt: null
});

/**
 * Framework-free simulation of a run. The view calls `advance()` once per animation frame
 * with the real elapsed time; everything is expressed per second, so the game behaves the
 * same at 30, 60 or 144 fps.
 */
export class GameEngine {
  state: EngineState;
  private readonly random: () => number;

  constructor(width: number, { random = Math.random }: EngineOptions = {}) {
    this.state = initialState(width);
    this.random = random;
  }

  get displayedScore(): number {
    return Math.floor(this.state.score + EPSILON);
  }

  start(): void {
    this.state = { ...initialState(this.state.width), status: 'running' };
  }

  pause(): void {
    if (this.state.status === 'running') this.state.status = 'paused';
  }

  resume(): void {
    if (this.state.status === 'paused') this.state.status = 'running';
  }

  resize(width: number): void {
    this.state.width = width;
  }

  canJump(): boolean {
    const { status, jump, time } = this.state;
    return status === 'running' && (jump === null || time - jump.startedAt >= JUMP_READY_AFTER_MS - EPSILON);
  }

  /** Returns true when the jump started. */
  jump(): boolean {
    if (!this.canJump()) return false;
    this.state.jump = { startedAt: this.state.time, fromY: this.state.playerY };
    return true;
  }

  /** Advances the simulation by the real time elapsed since the previous frame. */
  advance(frameMs: number): EngineEvent[] {
    if (!Number.isFinite(frameMs) || frameMs <= 0) return [];
    // A huge gap means the page was frozen: drop it rather than teleport the obstacles.
    let remaining = frameMs > GAME_CONFIG.MAX_FRAME_GAP_MS ? GAME_CONFIG.MAX_STEP_MS : frameMs;
    const events: EngineEvent[] = [];

    while (remaining > EPSILON) {
      const step = Math.min(remaining, GAME_CONFIG.MAX_STEP_MS);
      remaining -= step;
      this.step(step, events);
    }
    return events;
  }

  private step(dt: number, events: EngineEvent[]): void {
    const state = this.state;

    if (state.status === 'crashed') {
      state.time += dt;
      if (state.crashedAt !== null && state.time - state.crashedAt >= GAME_CONFIG.CRASH_MS - EPSILON) {
        state.status = 'over';
        events.push({ type: 'over', score: this.displayedScore, scrolls: state.scrolls });
      }
      return;
    }
    if (state.status !== 'running') return;

    state.time += dt;
    state.score += (dt / 1000) * GAME_CONFIG.SCORE_PER_SECOND;
    state.backgroundOffset += (dt / 1000) * GAME_CONFIG.BACKGROUND_SPEED;

    const speed = (GAME_CONFIG.OBSTACLE_SPEED * speedMultiplierAt(state.time)) / 1000;
    for (const obstacle of state.obstacles) obstacle.x -= speed * dt;

    // Obstacles due during this step already travelled for the part of the step after their spawn time.
    while (state.time >= state.nextSpawnAt - EPSILON) {
      state.obstacles.push({
        id: state.nextObstacleId,
        type: OBSTACLE_TYPES[Math.floor(this.random() * OBSTACLE_TYPES.length)] ?? 'hearth',
        x: state.width - speed * (state.time - state.nextSpawnAt),
        hasScroll: this.random() < GAME_CONFIG.SCROLL_CHANCE
      });
      state.nextObstacleId += 1;
      state.nextSpawnAt += GAME_CONFIG.SPAWN_INTERVAL_MS;
    }
    state.obstacles = state.obstacles.filter((obstacle) => obstacle.x + GAME_CONFIG.OBSTACLE_HITBOX_SIZE > 0);

    state.playerY = this.jumpHeight();

    const hitbox = characterHitbox(state.width, state.playerY);
    const pickup = characterPickupBox(state.width, state.playerY);

    for (const obstacle of state.obstacles) {
      if (overlaps(hitbox, obstacleHitbox(obstacle))) {
        state.status = 'crashed';
        state.crashedAt = state.time;
        events.push({ type: 'crash' });
        return;
      }
      if (obstacle.hasScroll && overlaps(pickup, scrollBox(obstacle))) {
        obstacle.hasScroll = false;
        state.scrolls += 1;
        state.lastCollectAt = state.time;
        events.push({ type: 'collect', scrolls: state.scrolls });
      }
    }
  }

  /** Same curve as the original CSS transition: ease up for 600 ms, ease back down for 600 ms. */
  private jumpHeight(): number {
    const { jump, time } = this.state;
    if (!jump) return 0;

    const elapsed = time - jump.startedAt;
    const rise = GAME_CONFIG.JUMP_RISE_MS;
    const height = GAME_CONFIG.JUMP_HEIGHT;

    if (elapsed < rise) return jump.fromY + (height - jump.fromY) * easeStandard(elapsed / rise);
    if (elapsed < JUMP_TOTAL_MS) return height * (1 - easeStandard((elapsed - rise) / rise));

    this.state.jump = null;
    return 0;
  }
}
