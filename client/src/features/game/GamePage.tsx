import { useCallback, useState, type PointerEvent } from 'react';
import { Navigate } from 'react-router';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { gameFinished } from '../../store/gameSlice';
import { scoreService } from '../scores/scoreService';
import { getCharacter } from './characters';
import { pickQuote, type Quote } from './quotes';
import { useGameEngine, type GameResult } from './useGameEngine';
import { useGameControls } from './useGameControls';
import { useGameMusic } from './useGameMusic';
import { Hud } from './Hud';
import { GameOverOverlay, PauseOverlay, StartOverlay, type SaveStatus } from './Overlays';
import './scene.css';

interface FinishedRun extends GameResult {
  quote: Quote;
}

export const GamePage = () => {
  const characterId = useAppSelector((state) => state.user.selectedCharacter);
  if (!characterId) return <Navigate to="/launcher" replace />;
  return <Game sprite={getCharacter(characterId).sprite} name={getCharacter(characterId).name} />;
};

const Game = ({ sprite, name }: { sprite: string; name: string }) => {
  const dispatch = useAppDispatch();
  const music = useGameMusic();
  const [run, setRun] = useState<FinishedRun | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');


  const saveScore = useCallback(async (score: number) => {
    setSaveStatus('saving');
    try {
      await scoreService.saveScore(score);
      setSaveStatus('saved');
    } catch {
      setSaveStatus('error');
    }
  }, []);

  const handleGameOver = useCallback(
    (result: GameResult) => {
      music.stop();
      dispatch(gameFinished(result.score));
      setRun({ ...result, quote: pickQuote() });
      if (result.score > 0) void saveScore(result.score);
      else setSaveStatus('idle');
    },
    [dispatch, music, saveScore]
  );

  const game = useGameEngine({
    onStart: () => {
      setRun(null);
      setSaveStatus('idle');
      music.stop();
      music.play();
    },
    onPause: music.pause,
    onResume: music.play,
    onGameOver: handleGameOver
  });

  useGameControls(game);
  const { scene, character, layer, score } = game.refs;

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (game.status !== 'running' || event.button !== 0) return;
    event.preventDefault();
    game.jump();
  };

  return (
    <main className="game" aria-label="Partie en cours">
      {/* Tapping or clicking anywhere on the scene jumps; the keyboard path is Space. */}
      <div ref={scene} className="scene" data-status={game.status} onPointerDown={handlePointerDown}>
        <div ref={layer} className="scene-layer" />
        <div ref={character} className="scene-character">
          <img src={sprite} alt="" draggable={false} />
        </div>
      </div>

      <Hud
        scoreRef={score}
        scrolls={game.scrolls}
        canPause={game.status === 'running'}
        onPause={game.pause}
        muted={music.muted}
        onToggleMuted={() => music.toggleMuted(game.status === 'running')}
      />

      {game.status === 'ready' && <StartOverlay characterName={name} onStart={game.start} />}
      {game.status === 'paused' && <PauseOverlay onResume={game.resume} />}
      {game.status === 'over' && run && (
        <GameOverOverlay
          score={run.score}
          scrolls={run.scrolls}
          quote={run.quote}
          saveStatus={saveStatus}
          onRetrySave={() => void saveScore(run.score)}
          onRestart={game.start}
        />
      )}
    </main>
  );
};
