import React from 'react';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import Login from './Login';
import { authService } from '../../services/authServices';
import { renderWithProviders } from '../../test/renderWithProviders';
import { TOKEN_STORAGE_KEY } from '../../services/api';

jest.mock('../../services/authServices', () => ({
  authService: { login: jest.fn(), register: jest.fn(), logout: jest.fn() }
}));

const mockedLogin = authService.login as jest.Mock;

const fillAndSubmit = () => {
  fireEvent.change(screen.getByLabelText(/account name/i), { target: { value: 'bob' } });
  fireEvent.change(screen.getByLabelText(/password/i), { target: { value: 'password123' } });
  fireEvent.click(screen.getByRole('button', { name: /login/i }));
};

describe('Login', () => {
  afterEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
  });

  it('stores the session and goes to the launcher on success', async () => {
    mockedLogin.mockResolvedValue({
      success: true,
      data: { token: 'tok', user: { id: 'u1', _id: 'u1', accountName: 'bob', username: 'Bob', createdAt: '' } }
    });

    const { store } = renderWithProviders(<Login />, {
      route: '/login',
      extraRoutes: [{ path: '/launcher', element: <div>Launcher page</div> }]
    });
    fillAndSubmit();

    expect(await screen.findByText('Launcher page')).toBeInTheDocument();
    expect(mockedLogin).toHaveBeenCalledWith('bob', 'password123');
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe('tok');
    expect(store.getState().user).toMatchObject({ id: 'u1', accountName: 'bob', username: 'Bob', token: 'tok' });
  });

  it('shows the server error message on failure', async () => {
    mockedLogin.mockRejectedValue({ message: 'Identifiants invalides', status: 401 });

    renderWithProviders(<Login />, { route: '/login' });
    fillAndSubmit();

    expect(await screen.findByText('Identifiants invalides')).toBeInTheDocument();
    await waitFor(() => expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull());
  });
});
