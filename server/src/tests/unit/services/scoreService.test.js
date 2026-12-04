import ScoreService from '../../../services/scoreService.js';
import AuthService from '../../../services/authService.js';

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

    await ScoreService.createScore({ userId: user1.id, score: 200 });
    await ScoreService.createScore({ userId: user2.id, score: 150 });
    await ScoreService.createScore({ userId: user2.id, score: 100 });
    await ScoreService.createScore({ userId: user1.id, score: 50 });
  });

  it('getTopThreeScores returns only the given user scores, best first', async () => {
    const top = await ScoreService.getTopThreeScores(user2.id);
    expect(top.map((entry) => entry.score)).toEqual([150, 100]);
  });

  it('getLeaderboard returns all scores in descending order with usernames', async () => {
    const leaderboard = await ScoreService.getLeaderboard();

    expect(leaderboard.map((entry) => entry.score)).toEqual([200, 150, 100, 50]);
    expect(leaderboard[0].username).toBe('Test User 1');
  });

  it('ties are ordered by creation date (oldest first)', async () => {
    await ScoreService.createScore({ userId: user2.id, score: 200 });
    const [first, second] = await ScoreService.getLeaderboard();

    expect(first.username).toBe('Test User 1');
    expect(second).toMatchObject({ score: 200, username: 'Test User 2' });
  });

  it('rejects negative scores at the database level', async () => {
    await expect(ScoreService.createScore({ userId: user1.id, score: -5 })).rejects.toThrow();
  });
});
