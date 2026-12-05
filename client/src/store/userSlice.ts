import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { CharacterId } from '../features/game/characters';

export interface UserState {
  id: string;
  accountName: string;
  username: string;
  token: string;
  /** Created by Google/Discord and no pseudo chosen yet (absent in sessions saved before). */
  needsProfile?: boolean;
  selectedCharacter: CharacterId | null;
}

const initialState: UserState = {
  id: '',
  accountName: '',
  username: '',
  token: '',
  needsProfile: false,
  selectedCharacter: null
};

export interface SessionPayload {
  id: string;
  accountName: string;
  username: string;
  token: string;
  needsProfile?: boolean;
}

const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    sessionStarted: (state, action: PayloadAction<SessionPayload>) => ({ ...state, needsProfile: false, ...action.payload }),
    pseudoChosen: (state, action: PayloadAction<string>) => {
      state.username = action.payload;
      state.needsProfile = false;
    },
    characterSelected: (state, action: PayloadAction<CharacterId>) => {
      state.selectedCharacter = action.payload;
    },
    // The chosen character is a device preference: it survives a logout.
    loggedOut: (state) => ({ ...initialState, selectedCharacter: state.selectedCharacter })
  }
});

export const { sessionStarted, pseudoChosen, characterSelected, loggedOut } = userSlice.actions;
export default userSlice.reducer;
