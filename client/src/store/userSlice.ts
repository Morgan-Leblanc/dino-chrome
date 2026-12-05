import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { CharacterId } from '../features/game/characters';

export interface UserState {
  id: string;
  accountName: string;
  username: string;
  token: string;
  selectedCharacter: CharacterId | null;
}

const initialState: UserState = {
  id: '',
  accountName: '',
  username: '',
  token: '',
  selectedCharacter: null
};

export interface SessionPayload {
  id: string;
  accountName: string;
  username: string;
  token: string;
}

const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    sessionStarted: (state, action: PayloadAction<SessionPayload>) => ({ ...state, ...action.payload }),
    characterSelected: (state, action: PayloadAction<CharacterId>) => {
      state.selectedCharacter = action.payload;
    },
    // The chosen character is a device preference: it survives a logout.
    loggedOut: (state) => ({ ...initialState, selectedCharacter: state.selectedCharacter })
  }
});

export const { sessionStarted, characterSelected, loggedOut } = userSlice.actions;
export default userSlice.reducer;
