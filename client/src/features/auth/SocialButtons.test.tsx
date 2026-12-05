import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LoginPage } from './LoginPage';
import { RegisterPage } from './RegisterPage';
import { authService } from './authService';
import { startSocialSignIn } from './oauth';
import { renderWithProviders } from '../../test/renderWithProviders';

vi.mock('./authService', () => ({
  authService: { login: vi.fn(), register: vi.fn(), logout: vi.fn(), getProviders: vi.fn() }
}));
vi.mock('./oauth', () => ({ startSocialSignIn: vi.fn().mockResolvedValue(undefined) }));

const mockedProviders = vi.mocked(authService.getProviders);

describe('Google / Discord buttons', () => {
  it('are not shown when the API enables no provider', async () => {
    mockedProviders.mockResolvedValue([]);
    renderWithProviders(<LoginPage />, { route: '/login' });

    await waitFor(() => expect(mockedProviders).toHaveBeenCalled());
    expect(screen.queryByRole('button', { name: /continuer avec/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Se connecter' })).toBeInTheDocument();
  });

  it('are not shown when the API is unreachable', async () => {
    mockedProviders.mockRejectedValue({ message: 'down', status: 0 });
    renderWithProviders(<LoginPage />, { route: '/login' });

    await waitFor(() => expect(mockedProviders).toHaveBeenCalled());
    expect(screen.queryByRole('button', { name: /continuer avec/i })).not.toBeInTheDocument();
  });

  it('show only the enabled providers, on sign-in and sign-up', async () => {
    mockedProviders.mockResolvedValue(['discord']);
    renderWithProviders(<RegisterPage />, { route: '/register' });

    expect(await screen.findByRole('button', { name: 'Continuer avec Discord' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Continuer avec Google' })).not.toBeInTheDocument();
  });

  it('start the provider sign-in on click', async () => {
    mockedProviders.mockResolvedValue(['google', 'discord']);
    renderWithProviders(<LoginPage />, { route: '/login' });

    await userEvent.setup().click(await screen.findByRole('button', { name: 'Continuer avec Google' }));

    expect(startSocialSignIn).toHaveBeenCalledWith('google');
    expect(screen.getByRole('button', { name: 'Continuer avec Discord' })).toBeDisabled();
  });
});
