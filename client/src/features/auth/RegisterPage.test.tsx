import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RegisterPage } from './RegisterPage';
import { authService } from './authService';
import { renderWithProviders } from '../../test/renderWithProviders';
import { TOKEN_STORAGE_KEY } from '../../lib/api';

vi.mock('./authService', () => ({
  authService: { login: vi.fn(), register: vi.fn(), logout: vi.fn(), getProviders: vi.fn().mockResolvedValue([]) }
}));

const mockedRegister = vi.mocked(authService.register);

const fill = async () => {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText(/nom de compte/i), 'alice_01');
  await user.type(screen.getByLabelText(/pseudo/i), ' Alice ');
  await user.type(screen.getByLabelText(/mot de passe/i), 'password123');
  await user.click(screen.getByRole('button', { name: 'Créer le compte' }));
};

describe('RegisterPage', () => {
  it('signs the new player in and opens the launcher', async () => {
    mockedRegister.mockResolvedValue({
      token: 'tok',
      user: { id: 'u2', accountName: 'alice_01', username: 'Alice', createdAt: '' }
    });

    const { store } = renderWithProviders(<RegisterPage />, {
      route: '/register',
      extraRoutes: [{ path: '/launcher', element: <div>Launcher page</div> }]
    });
    await fill();

    expect(await screen.findByText('Launcher page')).toBeInTheDocument();
    expect(mockedRegister).toHaveBeenCalledWith('alice_01', 'Alice', 'password123');
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe('tok');
    expect(store.getState().user.username).toBe('Alice');
  });

  it('shows the server error', async () => {
    mockedRegister.mockRejectedValue({ message: 'Ce nom de compte existe déjà', status: 409 });
    renderWithProviders(<RegisterPage />, { route: '/register' });
    await fill();
    expect(await screen.findByRole('alert')).toHaveTextContent('Ce nom de compte existe déjà');
  });
});
