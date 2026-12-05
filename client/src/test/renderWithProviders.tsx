import type { ReactElement } from 'react';
import { render } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MantineProvider } from '@mantine/core';
import { MemoryRouter, Route, Routes } from 'react-router';
import { createStore, type PreloadedState } from '../store';
import { theme } from '../theme';

interface Options {
  route?: string;
  extraRoutes?: { path: string; element: ReactElement }[];
  preloadedState?: PreloadedState;
}

export const renderWithProviders = (ui: ReactElement, { route = '/', extraRoutes = [], preloadedState }: Options = {}) => {
  const store = createStore(preloadedState);
  const utils = render(
    <Provider store={store}>
      <MantineProvider theme={theme}>
        <MemoryRouter initialEntries={[route]}>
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
