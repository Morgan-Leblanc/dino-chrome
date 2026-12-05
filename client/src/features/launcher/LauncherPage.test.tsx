import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LauncherPage } from './LauncherPage';
import { authService } from '../auth/authService';
import { renderWithProviders } from '../../test/renderWithProviders';

vi.mock('../auth/authService', () => ({ authService: { logout: vi.fn() } }));

const renderLauncher = (lastScore: number | null = null) =>
  renderWithProviders(<LauncherPage />, {
    route: '/launcher',
    preloadedState: {
      user: { id: 'u1', accountName: 'bob', username: 'Bob', token: 't', selectedCharacter: null },
      game: { lastScore }
    },
    extraRoutes: [
      { path: '/game', element: <div>Game page</div> },
      { path: '/login', element: <div>Login page</div> }
    ]
  });

describe('LauncherPage', () => {
  it('needs a character before playing', async () => {
    const user = userEvent.setup();
    const { store } = renderLauncher();

    const play = screen.getByRole('button', { name: 'Jouer' });
    expect(play).toBeDisabled();
    expect(screen.getByText('Choisis un personnage pour jouer.')).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: 'Belinda' }));
    expect(store.getState().user.selectedCharacter).toBe('girl');
    expect(play).toBeEnabled();

    await user.click(play);
    expect(screen.getByText('Game page')).toBeInTheDocument();
  });

  it('shows the last score', () => {
    renderLauncher(152);
    expect(screen.getByText(/Dernière partie/)).toHaveTextContent('Dernière partie : 152 points');
  });

  it('logs out', async () => {
    const { store } = renderLauncher();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Déconnexion' }));
    expect(authService.logout).toHaveBeenCalled();
    expect(store.getState().user.token).toBe('');
    expect(screen.getByText('Login page')).toBeInTheDocument();
  });
});
