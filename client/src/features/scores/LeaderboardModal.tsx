import { Modal } from '@mantine/core';
import { scoreService } from './scoreService';
import { ScoreList } from './ScoreList';
import { useScores } from './useScores';

interface ModalProps {
  opened: boolean;
  onClose: () => void;
}

export const LeaderboardModal = ({ opened, onClose }: ModalProps) => {
  const { state, retry } = useScores(scoreService.getLeaderboard, opened, 'Impossible de charger le classement');

  return (
    <Modal opened={opened} onClose={onClose} title="Classement" closeButtonProps={{ 'aria-label': 'Fermer' }}>
      <ScoreList
        state={state}
        onRetry={retry}
        showPlayer
        emptyMessage="Aucun score pour l'instant. Lance une partie pour ouvrir le classement."
      />
    </Modal>
  );
};
