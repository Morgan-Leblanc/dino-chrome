import ScoreService from '../../../services/scoreService.js';
import AuthService from '../../../services/authService.js';
import { seedScore } from '../../helpers.js';

const createUser = async (accountName, username) => {
  const { user } = await AuthService.register({ accountName, username, password: 'password123' });
  return user;
};

describe('ScoreService', () => {
  let user1;
  let user2;

  beforeEach(async () => {
    user1 = await createUser('testuser1', 'Test User 1');
    user2 = await createUser('testuser2', 'Test User 2');

    await seedScore(user1.id, 200, new Date(Date.UTC(2026, 0, 1)));
    await seedScore(user2.id, 150);
    await seedScore(user2.id, 100);
    await seedScore(user1.id, 50);
  });

  it('getTopThreeScores returns only the given user scores, best first', async () => {
    const top = await ScoreService.getTopThreeScores(user2.id);
    expect(top.map((entry) => entry.score)).toEqual([150, 100]);
  });

  it('getLeaderboard returns the best score of each player, best first, with ranks', async () => {
    const leaderboard = await ScoreService.getLeaderboard();

    expect(leaderboard).toEqual([
      expect.objectContaining({ rank: 1, score: 200, username: 'Test User 1' }),
      expect.objectContaining({ rank: 2, score: 150, username: 'Test User 2' })
    ]);
  });

  it('ties are ordered by the date of the best score (oldest first)', async () => {
    await seedScore(user2.id, 200);
    const [first, second] = await ScoreService.getLeaderboard();

    expect(first).toMatchObject({ rank: 1, username: 'Test User 1' });
    expect(second).toMatchObject({ rank: 2, score: 200, username: 'Test User 2' });
  });

  it('getPlayerRank returns the position of a player, or null without score', async () => {
    const outsider = await createUser('testuser3', 'Test User 3');

    expect(await ScoreService.getPlayerRank(user2.id)).toMatchObject({ rank: 2, score: 150 });
    expect(await ScoreService.getPlayerRank(outsider.id)).toBeNull();
  });

  it('rejects negative scores at the database level', async () => {
    await expect(seedScore(user1.id, -5)).rejects.toThrow();
  });

  it('createRun starts an unconsumed run owned by the player', async () => {
    const run = await ScoreService.createRun(user1.id);
    expect(run).toMatchObject({ userId: user1.id, consumed: false });
    expect(run.startedAt).toBeInstanceOf(Date);
  });
});
