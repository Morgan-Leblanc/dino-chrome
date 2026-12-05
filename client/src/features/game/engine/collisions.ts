import { GAME_CONFIG } from './config';
import type { Box, Obstacle } from './types';

const centredBox = (left: number, bottom: number, spriteSize: number, hitboxSize: number): Box => {
  const inset = (spriteSize - hitboxSize) / 2;
  return {
    left: left + inset,
    right: left + inset + hitboxSize,
    bottom: bottom + inset,
    top: bottom + inset + hitboxSize
  };
};

export const characterX = (width: number) => width * GAME_CONFIG.CHARACTER_X_RATIO;

/** Sprites are drawn in a box larger than the drawing itself: collisions use a centred hitbox. */
export const characterHitbox = (width: number, playerY: number): Box =>
  centredBox(characterX(width), playerY, GAME_CONFIG.CHARACTER_SIZE, GAME_CONFIG.CHARACTER_HITBOX_SIZE);

/** Picking a scroll is generous: the whole character sprite counts. */
export const characterPickupBox = (width: number, playerY: number): Box =>
  centredBox(characterX(width), playerY, GAME_CONFIG.CHARACTER_SIZE, GAME_CONFIG.CHARACTER_SIZE);

/** Left edge of the obstacle sprite (the hitbox is centred inside). */
export const obstacleSpriteX = (obstacle: Pick<Obstacle, 'x'>) =>
  obstacle.x - (GAME_CONFIG.OBSTACLE_SIZE - GAME_CONFIG.OBSTACLE_HITBOX_SIZE) / 2;

export const obstacleHitbox = (obstacle: Pick<Obstacle, 'x'>): Box => ({
  left: obstacle.x,
  right: obstacle.x + GAME_CONFIG.OBSTACLE_HITBOX_SIZE,
  bottom: (GAME_CONFIG.OBSTACLE_SIZE - GAME_CONFIG.OBSTACLE_HITBOX_SIZE) / 2,
  top: (GAME_CONFIG.OBSTACLE_SIZE + GAME_CONFIG.OBSTACLE_HITBOX_SIZE) / 2
});

export const scrollBox = (obstacle: Pick<Obstacle, 'x'>): Box => {
  const left = obstacle.x + GAME_CONFIG.SCROLL_OFFSET_X;
  const bottom = GAME_CONFIG.OBSTACLE_SIZE + GAME_CONFIG.SCROLL_OFFSET_Y;
  return { left, right: left + GAME_CONFIG.SCROLL_SIZE, bottom, top: bottom + GAME_CONFIG.SCROLL_SIZE };
};

export const overlaps = (a: Box, b: Box): boolean =>
  a.right > b.left && a.left < b.right && a.top > b.bottom && a.bottom < b.top;
