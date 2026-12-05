import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export interface GameState {
  /** Score of the last finished game, null before the first one. */
  lastScore: number | null;
}

const initialState: GameState = { lastScore: null };

const gameSlice = createSlice({
  name: 'game',
  initialState,
  reducers: {
    gameFinished: (state, action: PayloadAction<number>) => {
      state.lastScore = action.payload;
    }
  }
});

export const { gameFinished } = gameSlice.actions;
export default gameSlice.reducer;
