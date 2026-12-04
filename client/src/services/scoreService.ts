import api from './api';
import { Score } from '../types/score';

export type TopScore = Omit<Score, 'username'>;

export const scoreService = {
  saveScore: async (score: number) => {
    const { data } = await api.post('/api/scores/savescore', { score });
    return data;
  },

  getTopScores: async (userId: string): Promise<TopScore[]> => {
    const { data } = await api.get<TopScore[]>(`/api/scores/topscore/${userId}`);
    return data;
  },

  getLeaderboard: async (): Promise<Score[]> => {
    const { data } = await api.get<{ data: Score[] }>('/api/scores/leaderboard');
    return data.data;
  }
};
