import { useEffect, useRef } from 'react';

interface CollisionHandlerProps {
  isRunning: boolean;
  resetGame: () => void;
}

export const useCollisionHandler = ({ isRunning, resetGame }: CollisionHandlerProps) => {
  const resetGameRef = useRef(resetGame);
  // True from the first collision of a game until the next game starts.
  const collidedRef = useRef(false);
  // Removes the pending animationend listener, if any.
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    resetGameRef.current = resetGame;
  }, [resetGame]);

  useEffect(() => {
    if (isRunning) collidedRef.current = false;
  }, [isRunning]);

  useEffect(() => () => cleanupRef.current?.(), []);

  const handleCollision = () => {
    // The game loop can detect the same collision on several frames (even after the reset):
    // only the first detection of a game ends it and saves the score.
    if (collidedRef.current) return;

    const character = document.querySelector('[data-character]') as HTMLElement | null;
    if (!character) return;
    collidedRef.current = true;

    const onAnimationEnd = () => {
      cleanupRef.current?.();
      resetGameRef.current();
    };

    cleanupRef.current = () => {
      character.removeEventListener('animationend', onAnimationEnd);
      character.style.animation = '';
      cleanupRef.current = null;
    };

    character.style.animation = 'collision 0.5s ease-in-out';
    character.addEventListener('animationend', onAnimationEnd);
  };

  return { handleCollision };
};
