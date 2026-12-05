import { screen } from '@testing-library/react';
import { OAuthCallbackPage } from './OAuthCallbackPage';
import { authService } from './authService';
import { OAUTH_VERIFIER_KEY } from './oauth';
import { renderWithProviders } from '../../test/renderWithProviders';
import { TOKEN_STORAGE_KEY } from '../../lib/api';

vi.mock('./authService', () => ({
  authService: { exchangeOAuthCode: vi.fn() }
}));

const mockedExchange = vi.mocked(authService.exchangeOAuthCode);
const routes = [
  { path: '/launcher', element: <div>Launcher page</div> },
  { path: '/welcome', element: <div>Pseudo page</div> }
];

const arriveAt = (url: string) => {
  window.history.replaceState(null, '', url);
  return renderWithProviders(<OAuthCallbackPage />, { route: '/auth/callback', extraRoutes: routes });
};

afterEach(() => {
  window.history.replaceState(null, '', '/');
  sessionStorage.clear();
});

describe('OAuthCallbackPage', () => {
  it('trades the code for a session, erases it from the URL and asks a new player for a pseudo', async () => {
    sessionStorage.setItem(OAUTH_VERIFIER_KEY, 'v'.repeat(43));
    mockedExchange.mockResolvedValue({
      token: 'tok',
      user: { id: 'u1', accountName: 'marie_3fa9', username: 'Marie', needsProfile: true, createdAt: '' }
    });

    const { store } = arriveAt('/auth/callback#code=one-time');

    expect(window.location.hash).toBe('');
    expect(sessionStorage.getItem(OAUTH_VERIFIER_KEY)).toBeNull();
    expect(await screen.findByText('Pseudo page')).toBeInTheDocument();
    expect(mockedExchange).toHaveBeenCalledWith('one-time', 'v'.repeat(43));
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe('tok');
    expect(store.getState().user).toMatchObject({ accountName: 'marie_3fa9', needsProfile: true });
  });

  it('opens the launcher for a returning player', async () => {
    sessionStorage.setItem(OAUTH_VERIFIER_KEY, 'v'.repeat(43));
    mockedExchange.mockResolvedValue({
      token: 'tok',
      user: { id: 'u1', accountName: 'marie_3fa9', username: 'Marie', needsProfile: false, createdAt: '' }
    });
    arriveAt('/auth/callback#code=one-time');
    expect(await screen.findByText('Launcher page')).toBeInTheDocument();
  });

  it('shows the provider error', async () => {
    arriveAt('/auth/callback?error=access_denied');
    expect(await screen.findByRole('alert')).toHaveTextContent('Connexion annulée.');
    expect(window.location.search).toBe('');
    expect(mockedExchange).not.toHaveBeenCalled();
  });

  it('refuses a code that this tab did not ask for (no verifier)', async () => {
    arriveAt('/auth/callback#code=planted');
    expect(await screen.findByRole('alert')).toHaveTextContent('La connexion a échoué');
    expect(mockedExchange).not.toHaveBeenCalled();
  });

  it('shows an error when the exchange fails', async () => {
    sessionStorage.setItem(OAUTH_VERIFIER_KEY, 'v'.repeat(43));
    mockedExchange.mockRejectedValue({ message: 'Connexion expirée', status: 400 });
    arriveAt('/auth/callback#code=old');
    expect(await screen.findByRole('alert')).toHaveTextContent('La connexion a échoué');
    expect(screen.getByRole('link', { name: 'Retour à la connexion' })).toHaveAttribute('href', '/login');
  });
});
