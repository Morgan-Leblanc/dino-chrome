import React from 'react';
import { screen } from '@testing-library/react';
import { LeaderboardModal } from './LeaderboardModal';
import { scoreService } from '../../services/scoreService';
import { renderWithProviders } from '../../test/renderWithProviders';

jest.mock('../../services/scoreService', () => ({
  scoreService: { getLeaderboard: jest.fn(), getTopScores: jest.fn(), saveScore: jest.fn() }
}));

const mockedLeaderboard = scoreService.getLeaderboard as jest.Mock;

describe('LeaderboardModal', () => {
  it('lists the scores with their players', async () => {
    mockedLeaderboard.mockResolvedValue([
      { score: 120, username: 'Alice', createdAt: '2026-01-01T00:00:00.000Z' },
      { score: 80, username: 'Bob', createdAt: '2026-01-02T00:00:00.000Z' }
    ]);

    renderWithProviders(<LeaderboardModal isOpen onClose={() => {}} />);

    expect(await screen.findByText(/#1 - 120 points/)).toBeInTheDocument();
    expect(screen.getByText(/by Alice/)).toBeInTheDocument();
    expect(screen.getByText(/by Bob/)).toBeInTheDocument();
  });

  it('shows an empty state', async () => {
    mockedLeaderboard.mockResolvedValue([]);
    renderWithProviders(<LeaderboardModal isOpen onClose={() => {}} />);
    expect(await screen.findByText('No scores yet!')).toBeInTheDocument();
  });

  it('shows an error when the request fails', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    mockedLeaderboard.mockRejectedValue({ message: 'boom', status: 500 });
    renderWithProviders(<LeaderboardModal isOpen onClose={() => {}} />);
    expect(await screen.findByText("Can't get the leaderboard")).toBeInTheDocument();
  });
});
