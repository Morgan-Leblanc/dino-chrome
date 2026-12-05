import { Button, Loader } from '@mantine/core';
import type { ScoreEntry } from './scoreService';
import type { ScoresState } from './useScores';
import classes from './ScoreList.module.css';

interface ScoreListProps {
  state: ScoresState;
  onRetry: () => void;
  emptyMessage: string;
  showPlayer?: boolean;
}

const dateFormat = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
const numberFormat = new Intl.NumberFormat('fr-FR');

const formatDate = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : dateFormat.format(date);
};

const Row = ({ entry, rank, showPlayer }: { entry: ScoreEntry; rank: number; showPlayer: boolean }) => (
  <li className={classes.row} data-rank={rank}>
    <span className={classes.rank} aria-label={`Rang ${rank}`}>
      {rank}
    </span>
    <span className={classes.who}>
      {showPlayer && <span className={classes.player}>{entry.username}</span>}
      <time className={classes.date} dateTime={entry.createdAt}>
        {formatDate(entry.createdAt)}
      </time>
    </span>
    <span className={classes.score}>
      {numberFormat.format(entry.score)}
      <span className="visually-hidden"> points</span>
    </span>
  </li>
);

export const ScoreList = ({ state, onRetry, emptyMessage, showPlayer = false }: ScoreListProps) => {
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

  if (state.scores.length === 0) {
    return <p className={classes.message}>{emptyMessage}</p>;
  }

  return (
    <ol className={classes.list}>
      {state.scores.map((entry, index) => (
        <Row key={`${entry.createdAt}-${index}`} entry={entry} rank={index + 1} showPlayer={showPlayer} />
      ))}
    </ol>
  );
};
