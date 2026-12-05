import api from '../../lib/api';

export interface ScoreEntry {
  score: number;
  createdAt: string;
  /** Present in the global leaderboard only. */
  username?: string;
}

export const scoreService = {
  saveScore: async (score: number): Promise<void> => {
    await api.post('/api/scores/savescore', { score });
  },

  getMyTopScores: async (): Promise<ScoreEntry[]> => {
    const { data } = await api.get<{ data: ScoreEntry[] }>('/api/scores/me');
    return data.data;
  },

  getLeaderboard: async (): Promise<ScoreEntry[]> => {
    const { data } = await api.get<{ data: ScoreEntry[] }>('/api/scores/leaderboard');
    return data.data;
  }
};
