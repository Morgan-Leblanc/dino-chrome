import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MantineProvider } from '@mantine/core';
import { MemoryRouter } from 'react-router';
import { AppRoutes } from './App';
import { createStore, type PreloadedState } from './store';
import { theme } from './theme';

const renderAt = (path: string, preloadedState?: PreloadedState) =>
  render(
    <Provider store={createStore(preloadedState)}>
      <MantineProvider theme={theme}>
        <MemoryRouter initialEntries={[path]}>
          <AppRoutes />
        </MemoryRouter>
      </MantineProvider>
    </Provider>
  );

const session: PreloadedState = {
  user: { id: 'u1', accountName: 'bob', username: 'Bob', token: 't', selectedCharacter: null },
  game: { lastScore: null }
};

describe('routes', () => {
  it('sends a visitor to the sign-up page', () => {
    renderAt('/');
    expect(screen.getByRole('heading', { name: 'Créer un compte' })).toBeInTheDocument();
  });

  it('protects the launcher', () => {
    renderAt('/launcher');
    expect(screen.getByRole('heading', { name: 'Connexion' })).toBeInTheDocument();
  });

  it('sends a signed-in player from the login page to the launcher', async () => {
    renderAt('/login', session);
    expect(await screen.findByRole('heading', { name: 'Dino Game' })).toBeInTheDocument();
  });

  it('asks a player created by Google/Discord for a pseudo before the launcher', async () => {
    renderAt('/launcher', { ...session, user: { id: 'u1', accountName: 'bob', username: 'Bob', token: 't', selectedCharacter: null, needsProfile: true } });
    expect(await screen.findByRole('heading', { name: 'Choisis ton pseudo' })).toBeInTheDocument();
  });

  it('leaves the pseudo step once the pseudo is chosen', async () => {
    renderAt('/welcome', session);
    expect(await screen.findByRole('heading', { name: 'Dino Game' })).toBeInTheDocument();
  });

  it('redirects unknown paths', () => {
    renderAt('/nope');
    expect(screen.getByRole('heading', { name: 'Créer un compte' })).toBeInTheDocument();
  });
});
