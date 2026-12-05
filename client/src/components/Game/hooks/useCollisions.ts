import { Hitbox } from '../types';

export const useCollisions = () => {
  // Sprites are drawn in a box larger than the character/obstacle itself:
  // with `size`, the hitbox is a `size` x `size` square centred on the sprite box.
  const getHitbox = (element: Element, size?: number): Hitbox => {
    const rect = element.getBoundingClientRect();
    const insetX = size === undefined ? 0 : Math.max(0, (rect.width - size) / 2);
    const insetY = size === undefined ? 0 : Math.max(0, (rect.height - size) / 2);
    return {
      left: rect.left + insetX,
      right: rect.right - insetX,
      top: rect.top + insetY,
      bottom: rect.bottom - insetY,
    };
  };

  const isColliding = (box1: Hitbox, box2: Hitbox): boolean => {
    return (
      box1.right > box2.left &&
      box1.left < box2.right &&
      box1.bottom > box2.top &&
      box1.top < box2.bottom
    );
  };

  return { getHitbox, isColliding };
};
