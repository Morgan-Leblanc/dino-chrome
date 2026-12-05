import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ChoosePseudoPage } from './ChoosePseudoPage';
import { authService } from './authService';
import { renderWithProviders } from '../../test/renderWithProviders';

vi.mock('./authService', () => ({
  authService: { setPseudo: vi.fn() }
}));

const mockedSetPseudo = vi.mocked(authService.setPseudo);
const preloadedState = {
  user: { id: 'u1', accountName: 'marie_3fa9', username: 'Marie Curie', token: 't', needsProfile: true, selectedCharacter: null },
  game: { lastScore: null }
};

const renderPage = () =>
  renderWithProviders(<ChoosePseudoPage />, {
    route: '/welcome',
    preloadedState,
    extraRoutes: [{ path: '/launcher', element: <div>Launcher page</div> }]
  });

describe('ChoosePseudoPage', () => {
  it('shows the generated account name and suggests the provider name', () => {
    renderPage();
    expect(screen.getByText('marie_3fa9')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: /pseudo/i })).toHaveValue('Marie Curie');
  });

  it('saves the pseudo and opens the launcher', async () => {
    mockedSetPseudo.mockResolvedValue({ id: 'u1', accountName: 'marie_3fa9', username: 'Dino Queen', needsProfile: false, createdAt: '' });
    const { store } = renderPage();
    const user = userEvent.setup();

    await user.clear(screen.getByRole('textbox', { name: /pseudo/i }));
    await user.type(screen.getByRole('textbox', { name: /pseudo/i }), ' Dino Queen ');
    await user.click(screen.getByRole('button', { name: 'Jouer' }));

    expect(await screen.findByText('Launcher page')).toBeInTheDocument();
    expect(mockedSetPseudo).toHaveBeenCalledWith('Dino Queen');
    expect(store.getState().user).toMatchObject({ username: 'Dino Queen', needsProfile: false });
  });

  it('shows the server validation error', async () => {
    mockedSetPseudo.mockRejectedValue({ message: 'Le pseudo est requis', status: 400 });
    renderPage();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Jouer' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Le pseudo est requis');
  });
});
