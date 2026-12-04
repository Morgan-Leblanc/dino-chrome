import userReducer, { logout, setCharacter, setUser } from './userSlice';
import gameReducer, { collectScroll, endGame, incrementScore, startGame } from './gameSlice';

describe('userSlice', () => {
  it('sets user fields and resets on logout', () => {
    let state = userReducer(undefined, setUser({ id: 'u1', username: 'Bob', token: 't' }));
    state = userReducer(state, setCharacter('girl'));
    expect(state).toMatchObject({ id: 'u1', username: 'Bob', token: 't', selectedCharacter: 'girl' });

    expect(userReducer(state, logout())).toEqual(userReducer(undefined, { type: 'init' }));
  });
});

describe('gameSlice', () => {
  it('tracks score and scrolls during a game and keeps the final score', () => {
    let state = gameReducer(undefined, startGame());
    state = gameReducer(state, incrementScore());
    state = gameReducer(state, incrementScore());
    state = gameReducer(state, collectScroll());
    state = gameReducer(state, endGame());

    expect(state).toMatchObject({ score: 2, finalScore: 2, scrollsCollected: 1, isGameStarted: false });
  });

  it('resets score and scrolls on a new game', () => {
    let state = gameReducer(undefined, incrementScore());
    state = gameReducer(state, collectScroll());
    state = gameReducer(state, startGame());

    expect(state).toMatchObject({ score: 0, scrollsCollected: 0, isGameStarted: true });
  });
});
