import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LeaderboardModal } from './LeaderboardModal';
import { scoreService } from './scoreService';
import { renderWithProviders } from '../../test/renderWithProviders';

vi.mock('./scoreService', () => ({
  scoreService: { getLeaderboard: vi.fn(), getMyTopScores: vi.fn(), saveScore: vi.fn() }
}));

const mockedLeaderboard = vi.mocked(scoreService.getLeaderboard);

describe('LeaderboardModal', () => {
  it('lists the scores with their players, best first', async () => {
    mockedLeaderboard.mockResolvedValue([
      { score: 1200, username: 'Alice', createdAt: '2026-01-01T00:00:00.000Z' },
      { score: 80, username: 'Bob', createdAt: '2026-01-02T00:00:00.000Z' }
    ]);

    renderWithProviders(<LeaderboardModal opened onClose={() => {}} />);

    const rows = await screen.findAllByRole('listitem');
    expect(rows).toHaveLength(2);
    expect(within(rows[0] as HTMLElement).getByText('Alice')).toBeInTheDocument();
    expect(rows[0]).toHaveTextContent(/1\s?200/);
    expect(within(rows[1] as HTMLElement).getByText('Bob')).toBeInTheDocument();
  });

  it('shows an empty state', async () => {
    mockedLeaderboard.mockResolvedValue([]);
    renderWithProviders(<LeaderboardModal opened onClose={() => {}} />);
    expect(await screen.findByText(/Aucun score pour l'instant/)).toBeInTheDocument();
  });

  it('shows the error and retries', async () => {
    mockedLeaderboard.mockRejectedValueOnce({ message: 'Serveur injoignable, vérifie ta connexion', status: 0 });
    mockedLeaderboard.mockResolvedValueOnce([{ score: 5, username: 'Zoé', createdAt: '2026-01-01T00:00:00.000Z' }]);
    renderWithProviders(<LeaderboardModal opened onClose={() => {}} />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Serveur injoignable');
    await userEvent.setup().click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(await screen.findByText('Zoé')).toBeInTheDocument();
    expect(mockedLeaderboard).toHaveBeenCalledTimes(2);
  });
});
