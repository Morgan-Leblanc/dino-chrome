import { GAME_CONFIG } from './config';
import { characterHitbox, characterPickupBox, characterX, obstacleHitbox, obstacleSpriteX, overlaps, scrollBox } from './collisions';

describe('collisions', () => {
  const WIDTH = 1200;
  const charLeft = characterX(WIDTH);

  it('centres the character hitbox inside its sprite', () => {
    expect(characterHitbox(WIDTH, 0)).toEqual({ left: charLeft + 20, right: charLeft + 100, bottom: 20, top: 100 });
    expect(characterPickupBox(WIDTH, 50)).toEqual({ left: charLeft, right: charLeft + 120, bottom: 50, top: 170 });
  });

  it('centres the obstacle hitbox inside its sprite', () => {
    expect(obstacleSpriteX({ x: 500 })).toBe(470);
    expect(obstacleHitbox({ x: 500 })).toEqual({ left: 500, right: 560, bottom: 30, top: 90 });
  });

  it('places the scroll above the obstacle', () => {
    expect(scrollBox({ x: 500 })).toEqual({ left: 470, right: 600, bottom: 200, top: 330 });
  });

  it('does not collide when only the transparent sprite edges touch', () => {
    // Sprites overlap by 30 px, hitboxes are 20 px apart.
    const obstacleSpriteLeft = charLeft + GAME_CONFIG.CHARACTER_SIZE - 30;
    const obstacle = { x: obstacleSpriteLeft + 30 };
    expect(overlaps(characterHitbox(WIDTH, 0), obstacleHitbox(obstacle))).toBe(false);
  });

  it('does not collide when the character is just above the obstacle', () => {
    const obstacle = { x: charLeft + 30 };
    expect(overlaps(characterHitbox(WIDTH, 71), obstacleHitbox(obstacle))).toBe(false);
    expect(overlaps(characterHitbox(WIDTH, 69), obstacleHitbox(obstacle))).toBe(true);
  });

  it('collides when the hitboxes really overlap', () => {
    expect(overlaps(characterHitbox(WIDTH, 0), obstacleHitbox({ x: charLeft + 50 }))).toBe(true);
  });
});
