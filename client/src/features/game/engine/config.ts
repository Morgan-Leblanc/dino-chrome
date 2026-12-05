/**
 * Gameplay constants, in world pixels and milliseconds.
 * The values reproduce the original game, which moved things by a fixed amount per frame
 * at 60 fps: they are now expressed per second so the game runs at the same speed on any screen.
 */
export const GAME_CONFIG = {
  /** Height of the grass line, from the bottom of the scene. */
  GROUND_HEIGHT: 20,

  CHARACTER_SIZE: 120,
  CHARACTER_HITBOX_SIZE: 80,
  /** Horizontal position of the character, as a fraction of the scene width. */
  CHARACTER_X_RATIO: 1 / 3,

  JUMP_HEIGHT: 300,
  /** Time to reach the top of the jump; the fall takes as long. */
  JUMP_RISE_MS: 600,
  /** A new jump is allowed this long after the fall starts (original 500 ms cooldown). */
  JUMP_COOLDOWN_MS: 500,

  OBSTACLE_SIZE: 120,
  OBSTACLE_HITBOX_SIZE: 60,
  /** 5 px per frame at 60 fps. */
  OBSTACLE_SPEED: 300,
  SPAWN_INTERVAL_MS: 2000,
  SCROLL_CHANCE: 0.5,

  SCROLL_SIZE: 130,
  /** Gap between the top of the obstacle sprite and the bottom of its scroll. */
  SCROLL_OFFSET_Y: 80,
  /** Horizontal offset of the scroll sprite from the obstacle hitbox. */
  SCROLL_OFFSET_X: -30,

  SPEED_UP_EVERY_MS: 10_000,
  SPEED_UP_FACTOR: 1.5,
  MAX_SPEED_MULTIPLIER: 5,

  /** Score earned per second of play (one point per frame at 60 fps). */
  SCORE_PER_SECOND: 60,
  /** Background scroll speed: 2 px per frame at 60 fps. */
  BACKGROUND_SPEED: 120,

  /** Duration of the shake played on collision before the game-over screen. */
  CRASH_MS: 500,
  /** How long the collected-scroll pulse stays on screen. */
  COLLECT_FEEDBACK_MS: 500,

  /** Longest simulated step: bigger frame gaps are split so nothing tunnels through a hitbox. */
  MAX_STEP_MS: 1000 / 60,
  /** Frame gaps above this (tab switch, debugger) are dropped instead of simulated. */
  MAX_FRAME_GAP_MS: 250,

  /** Scenes shorter than this are scaled down so the jump always fits on screen. */
  REFERENCE_HEIGHT: 620,
  MIN_SCALE: 0.55
} as const;

export type GameConfig = typeof GAME_CONFIG;
