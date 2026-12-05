import { useCallback, useEffect, useRef, useState } from 'react';
import { GameEngine } from './engine/engine';
import type { GameStatus } from './engine/types';
import { SceneRenderer } from './renderer';

export interface GameResult {
  score: number;
  scrolls: number;
}

interface Callbacks {
  onStart?: () => void;
  onPause?: () => void;
  onResume?: () => void;
  onCollect?: (scrolls: number) => void;
  /** Called exactly once per run. */
  onGameOver: (result: GameResult) => void;
}

const isAnimated = (status: GameStatus) => status === 'running' || status === 'crashed';

/**
 * Owns the engine, the requestAnimationFrame loop and the page-level listeners
 * (resize, tab visibility). React only re-renders on status changes and scroll pickups;
 * positions and the score are written to the DOM directly by the loop.
 */
export const useGameEngine = (callbacks: Callbacks) => {
  const [engine] = useState(() => new GameEngine(0));
  const sceneRef = useRef<HTMLDivElement>(null);
  const characterRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const scoreRef = useRef<HTMLElement>(null);
  const rendererRef = useRef<SceneRenderer | null>(null);
  const callbacksRef = useRef(callbacks);
  const [status, setStatus] = useState<GameStatus>('ready');
  const [scrolls, setScrolls] = useState(0);

  useEffect(() => {
    callbacksRef.current = callbacks;
  });

  const draw = useCallback(() => {
    rendererRef.current?.render(engine.state);
    if (scoreRef.current) scoreRef.current.textContent = String(engine.displayedScore);
  }, [engine]);

  // Renderer + resize handling.
  useEffect(() => {
    const scene = sceneRef.current;
    const character = characterRef.current;
    const layer = layerRef.current;
    if (!scene || !character || !layer) return;

    const renderer = new SceneRenderer(scene, character, layer);
    rendererRef.current = renderer;

    const fit = () => {
      engine.resize(renderer.measure().worldWidth);
      draw();
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(scene);

    return () => {
      observer.disconnect();
      renderer.clear();
      rendererRef.current = null;
    };
  }, [engine, draw]);

  // Animation loop, only while something moves.
  useEffect(() => {
    if (!isAnimated(status)) return;
    let frame = 0;
    let last: number | null = null;

    const tick = (now: number) => {
      const events = engine.advance(last === null ? 0 : now - last);
      last = now;
      draw();

      for (const event of events) {
        if (event.type === 'collect') {
          setScrolls(event.scrolls);
          callbacksRef.current.onCollect?.(event.scrolls);
        } else if (event.type === 'over') {
          callbacksRef.current.onGameOver({ score: event.score, scrolls: event.scrolls });
        }
      }

      const next = engine.state.status;
      if (isAnimated(next)) frame = requestAnimationFrame(tick);
      if (next !== status) setStatus(next);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [engine, status, draw]);

  const pause = useCallback(() => {
    if (engine.state.status !== 'running') return;
    engine.pause();
    setStatus('paused');
    callbacksRef.current.onPause?.();
  }, [engine]);

  const resume = useCallback(() => {
    if (engine.state.status !== 'paused') return;
    engine.resume();
    setStatus('running');
    callbacksRef.current.onResume?.();
  }, [engine]);

  const start = useCallback(() => {
    engine.start();
    setScrolls(0);
    setStatus('running');
    draw();
    callbacksRef.current.onStart?.();
  }, [engine, draw]);

  const jump = useCallback(() => engine.jump(), [engine]);

  // A hidden tab stops requestAnimationFrame: pause so the player comes back to a paused game.
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.hidden) pause();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [pause]);

  return {
    refs: { scene: sceneRef, character: characterRef, layer: layerRef, score: scoreRef },
    status,
    scrolls,
    start,
    pause,
    resume,
    jump
  };
};
