import { useCallback, useRef, useState, type PointerEvent } from 'react';
import { Navigate } from 'react-router';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { gameFinished } from '../../store/gameSlice';
import { scoreService } from '../scores/scoreService';
import { getErrorMessage, type ApiError } from '../../lib/api';
import { getCharacter } from './characters';
import { pickQuote, type Quote } from './quotes';
import { useGameEngine, type GameResult } from './useGameEngine';
import { useGameControls } from './useGameControls';
import { useGameMusic } from './useGameMusic';
import { Hud } from './Hud';
import { GameOverOverlay, PauseOverlay, StartOverlay, type SaveState } from './Overlays';
import './scene.css';

interface FinishedRun extends GameResult {
  quote: Quote;
}

const RUN_FAILED_MESSAGE = 'Score non enregistré : la partie n’a pas pu être lancée sur le serveur.';
const SAVE_FAILED_MESSAGE = 'Le score n’a pas pu être enregistré.';

/** Network, server or rate-limit errors may pass on a retry; a refusal of the run will not. */
const saveErrorState = (error: unknown): SaveState => {
  const status = (error as Partial<ApiError> | null)?.status ?? 0;
  const canRetry = status === 0 || status === 429 || status >= 500;
  return {
    status: 'error',
    message: canRetry ? SAVE_FAILED_MESSAGE : getErrorMessage(error, SAVE_FAILED_MESSAGE),
    canRetry
  };
};

export const GamePage = () => {
  const characterId = useAppSelector((state) => state.user.selectedCharacter);
  if (!characterId) return <Navigate to="/launcher" replace />;
  return <Game sprite={getCharacter(characterId).sprite} name={getCharacter(characterId).name} />;
};

const Game = ({ sprite, name }: { sprite: string; name: string }) => {
  const dispatch = useAppDispatch();
  const music = useGameMusic();
  const [run, setRun] = useState<FinishedRun | null>(null);
  const [saveState, setSaveState] = useState<SaveState>({ status: 'idle' });
  /** Run started on the server for the current game (null when the request failed). */
  const runRef = useRef<Promise<string | null> | null>(null);

  const startRun = useCallback(() => {
    // Not awaited: the game starts at once, the run id is only needed at the end.
    runRef.current = scoreService.startRun().catch(() => null);
  }, []);

  const saveScore = useCallback(async (score: number) => {
    setSaveState({ status: 'saving' });
    const runId = await runRef.current;
    if (!runId) {
      setSaveState({ status: 'error', message: RUN_FAILED_MESSAGE, canRetry: false });
      return;
    }
    try {
      await scoreService.saveScore(runId, score);
      setSaveState({ status: 'saved' });
    } catch (error) {
      setSaveState(saveErrorState(error));
    }
  }, []);

  const handleGameOver = useCallback(
    (result: GameResult) => {
      music.stop();
      dispatch(gameFinished(result.score));
      setRun({ ...result, quote: pickQuote() });
      if (result.score > 0) void saveScore(result.score);
      else setSaveState({ status: 'idle' });
    },
    [dispatch, music, saveScore]
  );

  const game = useGameEngine({
    onStart: () => {
      startRun();
      setRun(null);
      setSaveState({ status: 'idle' });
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
          saveState={saveState}
          onRetrySave={() => void saveScore(run.score)}
          onRestart={game.start}
        />
      )}
    </main>
  );
};
