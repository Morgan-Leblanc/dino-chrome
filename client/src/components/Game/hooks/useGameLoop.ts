import { useRef, useEffect, useCallback } from 'react';
import { GameState } from '../types';
import { useCollisions } from './useCollisions';
import { useBackground } from './useBackground';
import { GAME_CONFIG } from '../config/gameConfig';

interface UseGameLoopProps {
  gameState: GameState;
  setGameState: React.Dispatch<React.SetStateAction<GameState>>;
  gameRef: React.RefObject<HTMLDivElement>;
  isGameRunning: { current: boolean };
  onCollision: () => void;
  onScoreIncrement: () => void;
  onScrollCollect: (obstacle: any) => void;
}

export const useGameLoop = ({
  gameState,
  setGameState,
  gameRef,
  isGameRunning,
  onCollision,
  onScoreIncrement,
  onScrollCollect
}: UseGameLoopProps) => {
  const animationFrameRef = useRef<number | null>(null);
  const gameStateRef = useRef(gameState);
  const { getHitbox, isColliding } = useCollisions();
  const { updateBackground } = useBackground(gameRef);

  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  const gameLoop = useCallback(() => {
    if (!isGameRunning.current) return;

    updateBackground();

    const character = document.querySelector('[data-character]');
    if (!character) return;

    const characterHitbox = getHitbox(character, GAME_CONFIG.CHARACTER_HITBOX_SIZE);
    const currentObstacles = gameStateRef.current.obstacles;
    
    for (const obstacle of currentObstacles) {
      const obstacleElement = document.querySelector(`[data-obstacle-id="${obstacle.id}"]`);
      if (!obstacleElement) continue;

      const obstacleHitbox = getHitbox(obstacleElement, GAME_CONFIG.OBSTACLE_HITBOX_SIZE);
      if (isColliding(characterHitbox, obstacleHitbox)) {
        onCollision();
        return;
      }

      if (obstacle.hasScroll) {
        onScrollCollect(obstacle);
      }
    }

    setGameState(prev => ({
      ...prev,
      obstacles: prev.obstacles
        .map(obstacle => ({
          ...obstacle,
          x: obstacle.x - obstacle.speed,
        }))
        .filter(obstacle => obstacle.x + obstacle.width > 0),
    }));

    onScoreIncrement();
    animationFrameRef.current = requestAnimationFrame(gameLoop);
  }, [getHitbox, isColliding, isGameRunning, onCollision, onScoreIncrement, onScrollCollect, setGameState, updateBackground]);

  useEffect(() => {
    if (gameState.isRunning) {
      isGameRunning.current = true;
      animationFrameRef.current = requestAnimationFrame(gameLoop);
    }

    return () => {
      isGameRunning.current = false;
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [gameLoop, gameState.isRunning, isGameRunning]);

  return { animationFrameRef };
};
