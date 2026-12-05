export type ObstacleType = 'hearth' | 'time' | 'cloud';

/** World coordinates: x grows to the right, y grows upwards from the grass line. */
export interface Box {
  left: number;
  right: number;
  bottom: number;
  top: number;
}

export interface Obstacle {
  id: number;
  type: ObstacleType;
  /** Left edge of the hitbox. */
  x: number;
  hasScroll: boolean;
}

export type GameStatus = 'ready' | 'running' | 'paused' | 'crashed' | 'over';

export interface Jump {
  /** Elapsed play time when the jump started. */
  startedAt: number;
  /** Height the jump started from (a jump can chain at the end of a fall). */
  fromY: number;
}

export interface EngineState {
  status: GameStatus;
  /** Play time in ms (does not advance while paused). */
  time: number;
  score: number;
  scrolls: number;
  width: number;
  playerY: number;
  jump: Jump | null;
  obstacles: Obstacle[];
  nextObstacleId: number;
  nextSpawnAt: number;
  backgroundOffset: number;
  crashedAt: number | null;
  /** Play time of the last scroll pickup, for the HUD feedback. */
  lastCollectAt: number | null;
}

export type EngineEvent =
  | { type: 'collect'; scrolls: number }
  | { type: 'crash' }
  | { type: 'over'; score: number; scrolls: number };
