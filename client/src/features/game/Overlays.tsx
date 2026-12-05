import { useEffect, useRef, type ReactNode } from 'react';
import { Button } from '@mantine/core';
import { Link } from 'react-router';
import type { Quote } from './quotes';

export type SaveState =
  | { status: 'idle' | 'saving' | 'saved' }
  | { status: 'error'; message: string; canRetry: boolean };

const Overlay = ({ titleId, title, children }: { titleId: string; title: string; children: ReactNode }) => {
  const ref = useRef<HTMLElement>(null);

  // Move focus into the panel so Enter / Space act on its first button.
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus();
  }, []);

  return (
    <div className="overlay">
      <section ref={ref} className="panel overlay-panel" role="dialog" aria-modal="false" aria-labelledby={titleId}>
        <h1 id={titleId} className="pixel-title overlay-title">
          {title}
        </h1>
        {children}
      </section>
    </div>
  );
};

const MenuLink = () => (
  <Button component={Link} to="/launcher" variant="default" fullWidth>
    Menu
  </Button>
);

export const StartOverlay = ({ characterName, onStart }: { characterName: string; onStart: () => void }) => (
  <Overlay titleId="start-title" title={`En route, ${characterName}`}>
    <p className="overlay-text">
      Saute par-dessus les obstacles avec <kbd>Espace</kbd>, la flèche du haut ou en touchant l’écran. Les
      parchemins flottent au-dessus des obstacles.
    </p>
    <div className="overlay-actions">
      <Button size="lg" fullWidth onClick={onStart} data-autofocus>
        Lancer la partie
      </Button>
      <MenuLink />
    </div>
  </Overlay>
);

export const PauseOverlay = ({ onResume }: { onResume: () => void }) => (
  <Overlay titleId="pause-title" title="Pause">
    <p className="overlay-text">
      La partie reprend où tu l’as laissée. <kbd>Échap</kbd> ou <kbd>P</kbd> pour reprendre.
    </p>
    <div className="overlay-actions">
      <Button size="lg" fullWidth onClick={onResume} data-autofocus>
        Reprendre
      </Button>
      <MenuLink />
    </div>
  </Overlay>
);

interface GameOverProps {
  score: number;
  scrolls: number;
  quote: Quote;
  saveState: SaveState;
  onRetrySave: () => void;
  onRestart: () => void;
}

const SaveLine = ({ state, onRetry }: { state: SaveState; onRetry: () => void }) => {
  if (state.status === 'saving') return <>Enregistrement du score…</>;
  if (state.status === 'saved') return <>Score enregistré</>;
  if (state.status === 'error') {
    return (
      <>
        {state.message}
        {state.canRetry && (
          <>
            {' '}
            <button type="button" className="link-button" onClick={onRetry}>
              Réessayer
            </button>
          </>
        )}
      </>
    );
  }
  return null;
};

export const GameOverOverlay = ({ score, scrolls, quote, saveState, onRetrySave, onRestart }: GameOverProps) => (
  <Overlay titleId="over-title" title="Partie terminée">
    <p className="overlay-score">
      <span className="overlay-score-value">{score}</span>
      <span className="overlay-score-label">
        points, {scrolls} parchemin{scrolls > 1 ? 's' : ''}
      </span>
    </p>
    <p className="overlay-save" role="status" data-status={saveState.status}>
      <SaveLine state={saveState} onRetry={onRetrySave} />
    </p>
    <figure className="overlay-quote">
      <blockquote>{quote.text}</blockquote>
      <figcaption>{quote.author}</figcaption>
    </figure>
    <div className="overlay-actions">
      <Button size="lg" fullWidth onClick={onRestart} data-autofocus>
        Rejouer
      </Button>
      <MenuLink />
    </div>
  </Overlay>
);
