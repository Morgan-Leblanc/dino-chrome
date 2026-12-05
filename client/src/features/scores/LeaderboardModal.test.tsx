import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LeaderboardModal } from './LeaderboardModal';
import { scoreService } from './scoreService';
import { renderWithProviders } from '../../test/renderWithProviders';

vi.mock('./scoreService', () => ({
  scoreService: { getLeaderboard: vi.fn(), getMyRank: vi.fn(), getMyTopScores: vi.fn(), saveScore: vi.fn(), startRun: vi.fn() }
}));

const mockedLeaderboard = vi.mocked(scoreService.getLeaderboard);
const mockedMyRank = vi.mocked(scoreService.getMyRank);

const entry = (rank: number, username: string, score: number) => ({
  rank,
  username,
  score,
  createdAt: `2026-01-${String(rank).padStart(2, '0')}T00:00:00.000Z`
});

describe('LeaderboardModal', () => {
  beforeEach(() => {
    mockedMyRank.mockResolvedValue(null);
  });

  it('lists one row per player with the rank sent by the server', async () => {
    mockedLeaderboard.mockResolvedValue([entry(1, 'Alice', 1200), entry(2, 'Bob', 80)]);

    renderWithProviders(<LeaderboardModal opened onClose={() => {}} />);

    const rows = await screen.findAllByRole('listitem');
    expect(rows).toHaveLength(2);
    expect(within(rows[0] as HTMLElement).getByText('Alice')).toBeInTheDocument();
    expect(within(rows[0] as HTMLElement).getByLabelText('Rang 1')).toBeInTheDocument();
    expect(rows[0]).toHaveTextContent(/1\s?200/);
    expect(within(rows[1] as HTMLElement).getByText('Bob')).toBeInTheDocument();
    expect(within(rows[1] as HTMLElement).getByLabelText('Rang 2')).toBeInTheDocument();
  });

  it("highlights the signed-in player's row and does not repeat it below", async () => {
    mockedLeaderboard.mockResolvedValue([entry(1, 'Alice', 1200), entry(2, 'Bob', 80)]);
    mockedMyRank.mockResolvedValue({ rank: 2, score: 80, createdAt: '2026-01-02T00:00:00.000Z' });

    renderWithProviders(<LeaderboardModal opened onClose={() => {}} />);

    const rows = await screen.findAllByRole('listitem');
    expect(rows[1]).toHaveAttribute('aria-current', 'true');
    expect(rows[1]).toHaveTextContent('(toi)');
    expect(rows[0]).not.toHaveAttribute('aria-current');
    expect(screen.queryByTestId('my-rank')).not.toBeInTheDocument();
  });

  it('shows the position and best score of a player outside the top 10 under the table', async () => {
    mockedLeaderboard.mockResolvedValue(Array.from({ length: 10 }, (_, i) => entry(i + 1, `P${i + 1}`, 5000 - i)));
    mockedMyRank.mockResolvedValue({ rank: 42, score: 1234, createdAt: '2026-02-01T00:00:00.000Z' });

    renderWithProviders(<LeaderboardModal opened onClose={() => {}} />);

    const mine = await screen.findByTestId('my-rank');
    expect(mine).toHaveTextContent(/42e/);
    expect(mine).toHaveTextContent(/1\s?234/);
    expect(screen.getAllByRole('listitem').some((row) => row.hasAttribute('aria-current'))).toBe(false);
  });

  it('still shows the leaderboard when the player position cannot be loaded', async () => {
    mockedLeaderboard.mockResolvedValue([entry(1, 'Alice', 1200)]);
    mockedMyRank.mockRejectedValue({ message: 'down', status: 500 });

    renderWithProviders(<LeaderboardModal opened onClose={() => {}} />);

    expect(await screen.findByText('Alice')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows an empty state', async () => {
    mockedLeaderboard.mockResolvedValue([]);
    renderWithProviders(<LeaderboardModal opened onClose={() => {}} />);
    expect(await screen.findByText(/Aucun score pour l'instant/)).toBeInTheDocument();
  });

  it('shows the error and retries', async () => {
    mockedLeaderboard.mockRejectedValueOnce({ message: 'Serveur injoignable, vérifie ta connexion', status: 0 });
    mockedLeaderboard.mockResolvedValueOnce([entry(1, 'Zoé', 5)]);
    renderWithProviders(<LeaderboardModal opened onClose={() => {}} />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Serveur injoignable');
    await userEvent.setup().click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(await screen.findByText('Zoé')).toBeInTheDocument();
    expect(mockedLeaderboard).toHaveBeenCalledTimes(2);
  });
});
