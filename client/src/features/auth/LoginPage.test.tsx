import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LoginPage } from './LoginPage';
import { authService } from './authService';
import { renderWithProviders } from '../../test/renderWithProviders';
import { TOKEN_STORAGE_KEY } from '../../lib/api';

vi.mock('./authService', () => ({
  authService: { login: vi.fn(), register: vi.fn(), logout: vi.fn(), getProviders: vi.fn().mockResolvedValue([]) }
}));

const mockedLogin = vi.mocked(authService.login);

const fillAndSubmit = async () => {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText(/nom de compte/i), 'bob');
  await user.type(screen.getByLabelText(/mot de passe/i), 'password123');
  await user.keyboard('{Enter}');
};

describe('LoginPage', () => {
  it('stores the session and goes to the launcher on success (Enter submits)', async () => {
    mockedLogin.mockResolvedValue({
      token: 'tok',
      user: { id: 'u1', accountName: 'bob', username: 'Bob', createdAt: '' }
    });

    const { store } = renderWithProviders(<LoginPage />, {
      route: '/login',
      extraRoutes: [{ path: '/launcher', element: <div>Launcher page</div> }]
    });
    await fillAndSubmit();

    expect(await screen.findByText('Launcher page')).toBeInTheDocument();
    expect(mockedLogin).toHaveBeenCalledWith('bob', 'password123');
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe('tok');
    expect(store.getState().user).toMatchObject({ id: 'u1', accountName: 'bob', username: 'Bob', token: 'tok' });
  });

  it('shows the server error message on failure', async () => {
    mockedLogin.mockRejectedValue({ message: 'Identifiants invalides', status: 401 });

    renderWithProviders(<LoginPage />, { route: '/login' });
    await fillAndSubmit();

    expect(await screen.findByRole('alert')).toHaveTextContent('Identifiants invalides');
    await waitFor(() => expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull());
    expect(screen.getByRole('button', { name: 'Se connecter' })).toBeEnabled();
  });

  it('submits only once while the request is pending', async () => {
    mockedLogin.mockReturnValue(new Promise(() => {}));
    renderWithProviders(<LoginPage />, { route: '/login' });
    await fillAndSubmit();
    await userEvent.setup().keyboard('{Enter}');
    expect(mockedLogin).toHaveBeenCalledTimes(1);
  });
});
