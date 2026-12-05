import { useEffect, useRef } from 'react';
import type { GameStatus } from './engine/types';

const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);
const PAUSE_KEYS = new Set(['Escape', 'KeyP']);

interface Controls {
  status: GameStatus;
  jump: () => void;
  pause: () => void;
  resume: () => void;
}

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

/** Keyboard controls: Space / Up / W to jump, Escape or P toggles the pause. */
export const useGameControls = ({ status, jump, pause, resume }: Controls) => {
  const latest = useRef({ status, jump, pause, resume });

  useEffect(() => {
    latest.current = { status, jump, pause, resume };
  });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const { status: current, jump: doJump, pause: doPause, resume: doResume } = latest.current;
      if (isTyping(event.target) || event.altKey || event.ctrlKey || event.metaKey) return;

      if (JUMP_KEYS.has(event.code) && current === 'running') {
        // Without this, Space scrolls the page or re-activates the last clicked button.
        event.preventDefault();
        doJump();
      } else if (PAUSE_KEYS.has(event.code) && !event.repeat) {
        if (current === 'running') {
          event.preventDefault();
          doPause();
        } else if (current === 'paused') {
          event.preventDefault();
          doResume();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
};
