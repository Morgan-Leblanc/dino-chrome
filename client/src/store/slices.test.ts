import userReducer, { characterSelected, loggedOut, pseudoChosen, sessionStarted } from './userSlice';
import gameReducer, { gameFinished } from './gameSlice';

const session = { id: 'u1', accountName: 'bob', username: 'Bob', token: 't' };

describe('userSlice', () => {
  it('starts a session and selects a character', () => {
    let state = userReducer(undefined, sessionStarted(session));
    state = userReducer(state, characterSelected('girl'));
    expect(state).toEqual({ ...session, needsProfile: false, selectedCharacter: 'girl' });
  });

  it('clears the session on logout but keeps the character preference', () => {
    let state = userReducer(undefined, sessionStarted(session));
    state = userReducer(state, characterSelected('boy'));
    expect(userReducer(state, loggedOut())).toEqual({
      id: '', accountName: '', username: '', token: '', needsProfile: false, selectedCharacter: 'boy'
    });
  });

  it('keeps players created by Google/Discord on the pseudo step until they choose one', () => {
    let state = userReducer(undefined, sessionStarted({ ...session, needsProfile: true }));
    expect(state.needsProfile).toBe(true);
    state = userReducer(state, pseudoChosen('Dino Queen'));
    expect(state).toMatchObject({ username: 'Dino Queen', needsProfile: false });
  });
});

describe('gameSlice', () => {
  it('keeps the score of the last finished game', () => {
    expect(gameReducer(undefined, { type: 'init' }).lastScore).toBeNull();
    expect(gameReducer(undefined, gameFinished(152)).lastScore).toBe(152);
  });
});
