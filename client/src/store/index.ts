import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { FLUSH, PAUSE, PERSIST, persistReducer, persistStore, PURGE, REGISTER, REHYDRATE } from 'redux-persist';
import userReducer, { type UserState } from './userSlice';
import gameReducer, { type GameState } from './gameSlice';

// Small localStorage adapter (redux-persist's own one is CommonJS and breaks under Vite's ESM build).
const storage = {
  getItem: async (key: string) => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem: async (key: string, value: string) => {
    try {
      localStorage.setItem(key, value);
    } catch {
      // Storage full or disabled: the session simply is not remembered.
    }
  },
  removeItem: async (key: string) => {
    try {
      localStorage.removeItem(key);
    } catch {
      // Same as above.
    }
  }
};

const rootReducer = combineReducers({
  // Same storage key as before ("persist:root"): existing sessions stay logged in.
  user: persistReducer({ key: 'root', storage }, userReducer),
  game: gameReducer
});

export interface PreloadedState {
  user?: UserState;
  game?: GameState;
}

export const createStore = (preloadedState?: PreloadedState) =>
  configureStore({
    reducer: rootReducer,
    ...(preloadedState ? { preloadedState: preloadedState as ReturnType<typeof rootReducer> } : {}),
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({
        serializableCheck: { ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER] }
      })
  });

export const store = createStore();
export const persistor = persistStore(store);

export type AppStore = ReturnType<typeof createStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];
