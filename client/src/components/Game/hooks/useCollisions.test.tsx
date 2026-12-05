import { renderHook } from '@testing-library/react';
import { GAME_CONFIG } from '../config/gameConfig';
import { useCollisions } from './useCollisions';

// A sprite box of `size` px whose top-left corner is at (left, top).
const sprite = (left: number, top: number, size: number) => {
  const element = document.createElement('div');
  element.getBoundingClientRect = () => ({
    left,
    top,
    right: left + size,
    bottom: top + size,
    width: size,
    height: size,
    x: left,
    y: top,
    toJSON: () => ({}),
  });
  return element;
};

const collides = (character: Element, obstacle: Element) => {
  const { result } = renderHook(() => useCollisions());
  const { getHitbox, isColliding } = result.current;
  return isColliding(
    getHitbox(character, GAME_CONFIG.CHARACTER_HITBOX_SIZE),
    getHitbox(obstacle, GAME_CONFIG.OBSTACLE_HITBOX_SIZE)
  );
};

describe('useCollisions', () => {
  const CHARACTER = GAME_CONFIG.CHARACTER_SIZE;
  const OBSTACLE = GAME_CONFIG.OBSTACLE_SIZE;

  it('centres the hitbox on the sprite', () => {
    const { result } = renderHook(() => useCollisions());
    expect(result.current.getHitbox(sprite(100, 200, 120), 60)).toEqual({
      left: 130,
      right: 190,
      top: 230,
      bottom: 290,
    });
  });

  it('does not collide when only the transparent sprite edges touch', () => {
    // Sprites overlap by 30 px horizontally, hitboxes are still 20 px apart.
    const character = sprite(100, 500, CHARACTER);
    const obstacle = sprite(100 + CHARACTER - 30, 500, OBSTACLE);
    expect(collides(character, obstacle)).toBe(false);
  });

  it('does not collide when the character jumps just above the obstacle', () => {
    // Sprites overlap by 40 px vertically, hitboxes do not.
    const character = sprite(100, 500 - CHARACTER + 40, CHARACTER);
    const obstacle = sprite(100, 500, OBSTACLE);
    expect(collides(character, obstacle)).toBe(false);
  });

  it('collides when the hitboxes really overlap', () => {
    const character = sprite(100, 500, CHARACTER);
    const obstacle = sprite(100 + 50, 500, OBSTACLE);
    expect(collides(character, obstacle)).toBe(true);
  });
});
