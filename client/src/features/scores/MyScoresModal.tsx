import { Modal } from '@mantine/core';
import { scoreService } from './scoreService';
import { ScoreList } from './ScoreList';
import { useScores } from './useScores';

interface ModalProps {
  opened: boolean;
  onClose: () => void;
}

export const MyScoresModal = ({ opened, onClose }: ModalProps) => {
  const { state, retry } = useScores(scoreService.getMyTopScores, opened, 'Impossible de charger tes scores');

  return (
    <Modal opened={opened} onClose={onClose} title="Mes meilleurs scores" closeButtonProps={{ 'aria-label': 'Fermer' }}>
      <ScoreList state={state} onRetry={retry} emptyMessage="Pas encore de score. Termine une partie pour l'inscrire ici." />
    </Modal>
  );
};
