import { Modal } from '@mantine/core';
import { scoreService, type Leaderboard, type LeaderboardEntry } from './scoreService';
import { ScoreList } from './ScoreList';
import { formatNumber, formatRank } from './format';
import { useScores, type ScoresState } from './useScores';
import classes from './ScoreList.module.css';

interface ModalProps {
  opened: boolean;
  onClose: () => void;
}

/** The player's position is a bonus: if it cannot load, the leaderboard still shows. */
const loadLeaderboard = async (): Promise<Leaderboard> => {
  const [entries, me] = await Promise.all([
    scoreService.getLeaderboard(),
    scoreService.getMyRank().catch(() => null)
  ]);
  return { entries, me };
};

const entriesOf = (state: ScoresState<Leaderboard>): ScoresState<LeaderboardEntry[]> =>
  state.status === 'success' ? { status: 'success', data: state.data.entries } : state;

export const LeaderboardModal = ({ opened, onClose }: ModalProps) => {
  const { state, retry } = useScores(loadLeaderboard, opened, 'Impossible de charger le classement');
  const me = state.status === 'success' ? state.data.me : null;
  const meIsListed = me !== null && state.status === 'success' && state.data.entries.some((entry) => entry.rank === me.rank);

  return (
    <Modal opened={opened} onClose={onClose} title="Classement" closeButtonProps={{ 'aria-label': 'Fermer' }}>
      <ScoreList
        state={entriesOf(state)}
        onRetry={retry}
        showPlayer
        highlightRank={me?.rank}
        emptyMessage="Aucun score pour l'instant. Lance une partie pour ouvrir le classement."
      />
      {me && !meIsListed && (
        <p className={classes.myRank} data-testid="my-rank">
          Ta position : <strong>{formatRank(me.rank)}</strong> avec <strong>{formatNumber(me.score)}</strong> points
        </p>
      )}
    </Modal>
  );
};
