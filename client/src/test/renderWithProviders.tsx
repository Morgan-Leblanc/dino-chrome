import React, { ReactElement } from 'react';
import { render } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { MantineProvider } from '@mantine/core';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import userReducer from '../redux/slices/userSlice';
import gameReducer from '../redux/slices/gameSlice';

export const createTestStore = () => configureStore({
  reducer: { user: userReducer, game: gameReducer }
});

export const renderWithProviders = (
  ui: ReactElement,
  { route = '/', extraRoutes = [] as { path: string; element: ReactElement }[] } = {}
) => {
  const store = createTestStore();
  const utils = render(
    <Provider store={store}>
      <MantineProvider>
        <MemoryRouter initialEntries={[route]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Routes>
            <Route path={route} element={ui} />
            {extraRoutes.map(({ path, element }) => (
              <Route key={path} path={path} element={element} />
            ))}
          </Routes>
        </MemoryRouter>
      </MantineProvider>
    </Provider>
  );
  return { store, ...utils };
};
