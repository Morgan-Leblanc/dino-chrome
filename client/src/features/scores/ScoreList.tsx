import { Button, Loader } from '@mantine/core';
import type { ScoreEntry } from './scoreService';
import type { ScoresState } from './useScores';
import { formatDate, formatNumber } from './format';
import classes from './ScoreList.module.css';

/** A game, or a player's best score when `username` (and the server rank) are present. */
export interface ScoreRow extends ScoreEntry {
  rank?: number;
  username?: string;
}

interface ScoreListProps {
  state: ScoresState<ScoreRow[]>;
  onRetry: () => void;
  emptyMessage: string;
  showPlayer?: boolean;
  /** Rank of the signed-in player's row, highlighted. */
  highlightRank?: number | undefined;
}

const Row = ({ entry, rank, showPlayer, isMe }: { entry: ScoreRow; rank: number; showPlayer: boolean; isMe: boolean }) => (
  <li className={classes.row} data-rank={rank} data-me={isMe || undefined} aria-current={isMe || undefined}>
    <span className={classes.rank} aria-label={`Rang ${rank}`}>
      {rank}
    </span>
    <span className={classes.who}>
      {showPlayer && (
        <span className={classes.player}>
          {entry.username}
          {isMe && <span className={classes.meTag}> (toi)</span>}
        </span>
      )}
      <time className={classes.date} dateTime={entry.createdAt}>
        {formatDate(entry.createdAt)}
      </time>
    </span>
    <span className={classes.score}>
      {formatNumber(entry.score)}
      <span className="visually-hidden"> points</span>
    </span>
  </li>
);

export const ScoreList = ({ state, onRetry, emptyMessage, showPlayer = false, highlightRank }: ScoreListProps) => {
  if (state.status === 'loading') {
    return (
      <div className={classes.center}>
        <Loader color="forest" type="dots" aria-label="Chargement des scores" />
      </div>
    );
  }

  if (state.status === 'error') {
    return (
      <div className={classes.center} role="alert">
        <p className={classes.message}>{state.message}</p>
        <Button variant="default" onClick={onRetry}>
          Réessayer
        </Button>
      </div>
    );
  }

  if (state.data.length === 0) {
    return <p className={classes.message}>{emptyMessage}</p>;
  }

  return (
    <ol className={classes.list}>
      {state.data.map((entry, index) => {
        const rank = entry.rank ?? index + 1;
        return (
          <Row
            key={`${rank}-${entry.createdAt}`}
            entry={entry}
            rank={rank}
            showPlayer={showPlayer}
            isMe={highlightRank !== undefined && rank === highlightRank}
          />
        );
      })}
    </ol>
  );
};
