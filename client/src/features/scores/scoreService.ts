import api from '../../lib/api';

/** One game of the signed-in player ("Mes scores"). */
export interface ScoreEntry {
  score: number;
  createdAt: string;
}

/** Best score of one player in the global ranking. */
export interface LeaderboardEntry extends ScoreEntry {
  rank: number;
  username: string;
}

/** Position of the signed-in player in the global ranking. */
export interface PlayerRank extends ScoreEntry {
  rank: number;
}

export interface Leaderboard {
  entries: LeaderboardEntry[];
  me: PlayerRank | null;
}

export const scoreService = {
  /** Starts a game on the server; its id must come back with the score. */
  startRun: async (): Promise<string> => {
    const { data } = await api.post<{ data: { runId: string } }>('/api/scores/runs');
    return data.data.runId;
  },

  saveScore: async (runId: string, score: number): Promise<void> => {
    await api.post('/api/scores/savescore', { runId, score });
  },

  getMyTopScores: async (): Promise<ScoreEntry[]> => {
    const { data } = await api.get<{ data: ScoreEntry[] }>('/api/scores/me');
    return data.data;
  },

  getLeaderboard: async (): Promise<LeaderboardEntry[]> => {
    const { data } = await api.get<{ data: LeaderboardEntry[] }>('/api/scores/leaderboard');
    return data.data;
  },

  /** null when the player has no score yet. */
  getMyRank: async (): Promise<PlayerRank | null> => {
    const { data } = await api.get<{ data: PlayerRank | null }>('/api/scores/me/rank');
    return data.data;
  }
};
