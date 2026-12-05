import type { RefObject } from 'react';
import { SCROLL_SPRITE } from './assets';

interface HudProps {
  scoreRef: RefObject<HTMLElement | null>;
  scrolls: number;
  canPause: boolean;
  onPause: () => void;
  muted: boolean;
  onToggleMuted: () => void;
}

export const Hud = ({ scoreRef, scrolls, canPause, onPause, muted, onToggleMuted }: HudProps) => (
  <div className="hud">
    <p className="hud-chip">
      <span className="hud-label">Score</span>
      {/* Updated every frame by the game loop, outside React. */}
      <strong ref={scoreRef} className="hud-value" data-testid="score">
        0
      </strong>
    </p>

    <div className="hud-right">
      <p className="hud-chip" aria-label={`${scrolls} parchemin${scrolls > 1 ? 's' : ''}`}>
        <img src={SCROLL_SPRITE} alt="" className="hud-scroll" />
        {/* The key replays the pulse animation on each pickup. */}
        <strong key={scrolls} className="hud-value hud-pulse" aria-hidden="true">
          {scrolls}
        </strong>
      </p>
      <button type="button" className="hud-button" onClick={onToggleMuted} aria-pressed={!muted}>
        Son {muted ? 'coupé' : 'activé'}
      </button>
      {canPause && (
        <button type="button" className="hud-button" onClick={onPause} aria-keyshortcuts="Escape P">
          Pause
        </button>
      )}
    </div>
  </div>
);
