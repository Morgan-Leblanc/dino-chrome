import { useRef, useState } from 'react';
import { useDispatch, useSelector, useStore } from 'react-redux';

// Components
import {
  Score,
  ScrollCounter,
  Character,
  Obstacles,
  StartButton,
  CollectAnimation,
  GameBackground
} from './components';

// Redux
import { 
  incrementScore, 
  collectScroll, 
  selectScore,
  selectFinalScore,
  selectScrollsCollected,
  startGame,
  endGame,
} from '../../redux/slices/gameSlice';
import { selectSelectedCharacter } from '../../redux/slices/userSlice';
import { RootState } from '../../redux/store';

// Custom hooks
import { 
  useJump,
  useGameLoop,
  useGameMusic,
  useBackground,
  useObstacles,
  useScrollCollection,
  useCollisionHandler
} from './hooks';

import { INITIAL_STATE } from './config/constants';
import { GameState } from './types';
import { scoreService } from 'services/scoreService';

const GameBase = () => {
  const [gameState, setGameState] = useState<GameState>(INITIAL_STATE);
  const gameRef = useRef<HTMLDivElement>(null);
  const isGameRunning = useRef(gameState.isRunning);

  // Redux selectors
  const dispatch = useDispatch();
  const character = useSelector(selectSelectedCharacter);
  const store = useStore<RootState>();
  const score = useSelector(selectScore);
  const finalScore = useSelector(selectFinalScore);
  const scrollsCollected = useSelector(selectScrollsCollected);

  // Game controls & hooks
  const { playMusic, stopMusic } = useGameMusic();
  const { resetBackground } = useBackground(gameRef);
  const { jump, canJump } = useJump({ isRunning: gameState.isRunning, isJumping: gameState.isJumping, setGameState });
  const { collectScroll: handleCollectScroll } = useScrollCollection({
    setGameState,
    onCollect: () => dispatch(collectScroll())
  });

  useObstacles({ isRunning: gameState.isRunning, setGameState });

  // Game actions
  const startGameHandler = () => {
    dispatch(startGame());
    playMusic();
    setGameState({ ...INITIAL_STATE, isRunning: true });
  };

  const gameOverHandler = () => {
    stopMusic();
    resetBackground();
    
    if (animationFrameRef.current !== null) {
      cancelAnimationFrame(animationFrameRef.current);
    }

    // Read the score from the store: this handler can be called from a stale closure.
    const { score: endScore } = store.getState().game;
    dispatch(endGame());
    setGameState(INITIAL_STATE);

    if (endScore > 0) {
      scoreService.saveScore(endScore).catch((error) => {
        console.error('Failed to save score:', error);
      });
    }
  };

  // Game loop setup
  const { handleCollision } = useCollisionHandler({ isRunning: gameState.isRunning, resetGame: gameOverHandler });

  const { animationFrameRef } = useGameLoop({
    gameState,
    setGameState,
    gameRef,
    isGameRunning,
    onCollision: handleCollision,
    onScoreIncrement: () => dispatch(incrementScore()),
    onScrollCollect: handleCollectScroll
  });

  return (
    <GameBackground gameRef={gameRef}>
      <Score score={score} />
      <ScrollCounter scrollsCollected={scrollsCollected} />
      
      <Character 
        isJumping={gameState.isJumping}
        selectedCharacter={character as 'boy' | 'girl'}
        onJump={jump}
        canJump={canJump}
      />
      
      <Obstacles obstacles={gameState.obstacles} score={score} />
      
      {!gameState.isRunning && (
        <StartButton onStart={startGameHandler} finalScore={finalScore} />
      )}
      
      {gameState.collectingScroll && (
        <CollectAnimation position={gameState.lastCollectedScrollPosition} />
      )}
    </GameBackground>
  );
};

export default GameBase;
