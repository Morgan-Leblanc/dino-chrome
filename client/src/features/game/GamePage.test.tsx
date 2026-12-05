import { act, fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GamePage } from './GamePage';
import { scoreService } from '../scores/scoreService';
import { renderWithProviders } from '../../test/renderWithProviders';
import type { PreloadedState } from '../../store';

vi.mock('../scores/scoreService', () => ({
  scoreService: { startRun: vi.fn(), saveScore: vi.fn(), getLeaderboard: vi.fn(), getMyTopScores: vi.fn(), getMyRank: vi.fn() }
}));

const mockedSave = vi.mocked(scoreService.saveScore);
const mockedStartRun = vi.mocked(scoreService.startRun);

const loggedIn = (selectedCharacter: 'boy' | null = 'boy'): PreloadedState => ({
  user: { id: 'u1', accountName: 'bob', username: 'Bob', token: 't', selectedCharacter },
  game: { lastScore: null }
});

const setHidden = (hidden: boolean) => {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden });
  document.dispatchEvent(new Event('visibilitychange'));
};

const renderGame = () =>
  renderWithProviders(<GamePage />, {
    route: '/game',
    preloadedState: loggedIn(),
    extraRoutes: [{ path: '/launcher', element: <div>Launcher page</div> }]
  });

describe('GamePage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'setTimeout', 'clearTimeout', 'performance'] });
    mockedSave.mockResolvedValue();
    mockedStartRun.mockResolvedValue('run-1');
  });

  afterEach(() => {
    vi.useRealTimers();
    setHidden(false);
  });

  const startGame = () => {
    fireEvent.click(screen.getByRole('button', { name: 'Lancer la partie' }));
    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument();
  };

  it('sends the player back to the launcher without a character', () => {
    renderWithProviders(<GamePage />, {
      route: '/game',
      preloadedState: loggedIn(null),
      extraRoutes: [{ path: '/launcher', element: <div>Launcher page</div> }]
    });
    expect(screen.getByText('Launcher page')).toBeInTheDocument();
  });

  it('saves the score exactly once when the run ends', async () => {
    const { store } = renderGame();
    startGame();

    // jsdom scenes have no width: the first obstacle (2 s) hits the character at once.
    await act(async () => {
      vi.advanceTimersByTime(4_000);
    });

    expect(screen.getByRole('heading', { name: 'Partie terminée' })).toBeInTheDocument();
    expect(mockedStartRun).toHaveBeenCalledTimes(1);
    expect(mockedSave).toHaveBeenCalledTimes(1);
    expect(mockedSave.mock.calls[0]?.[0]).toBe('run-1');
    const saved = mockedSave.mock.calls[0]?.[1] ?? 0;
    expect(saved).toBeGreaterThan(100);
    expect(store.getState().game.lastScore).toBe(saved);
    expect(screen.getByText('Score enregistré')).toBeInTheDocument();

    await act(async () => {
      vi.advanceTimersByTime(5_000);
    });
    expect(mockedSave).toHaveBeenCalledTimes(1);
  });

  it('offers to retry a failed save', async () => {
    mockedSave.mockRejectedValueOnce({ message: 'down', status: 0 });
    renderGame();
    startGame();
    await act(async () => {
      vi.advanceTimersByTime(4_000);
    });

    expect(screen.getByText(/n’a pas pu être enregistré/)).toBeInTheDocument();
    vi.useRealTimers();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(await screen.findByText('Score enregistré')).toBeInTheDocument();
    expect(mockedSave).toHaveBeenCalledTimes(2);
  });

  it('starts a new run on the server for every game', async () => {
    mockedStartRun.mockResolvedValueOnce('run-1').mockResolvedValueOnce('run-2');
    renderGame();
    startGame();
    await act(async () => {
      vi.advanceTimersByTime(4_000);
    });
    fireEvent.click(screen.getByRole('button', { name: 'Rejouer' }));
    await act(async () => {
      vi.advanceTimersByTime(4_000);
    });

    expect(mockedStartRun).toHaveBeenCalledTimes(2);
    expect(mockedSave.mock.calls.map((call) => call[0])).toEqual(['run-1', 'run-2']);
  });

  it('explains that the score cannot be saved when the run could not start, without crashing', async () => {
    mockedStartRun.mockRejectedValueOnce({ message: 'Serveur injoignable, vérifie ta connexion', status: 0 });
    renderGame();
    startGame();
    await act(async () => {
      vi.advanceTimersByTime(4_000);
    });

    expect(screen.getByRole('heading', { name: 'Partie terminée' })).toBeInTheDocument();
    expect(screen.getByText(/partie n’a pas pu être lancée sur le serveur/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Réessayer' })).not.toBeInTheDocument();
    expect(mockedSave).not.toHaveBeenCalled();
  });

  it('shows a refusal of the server without offering a useless retry', async () => {
    mockedSave.mockRejectedValueOnce({ message: 'Score impossible pour la durée de la partie', status: 422 });
    renderGame();
    startGame();
    await act(async () => {
      vi.advanceTimersByTime(4_000);
    });

    expect(screen.getByText(/Score impossible pour la durée de la partie/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Réessayer' })).not.toBeInTheDocument();
  });

  it('pauses when the tab is hidden and resumes on demand', async () => {
    renderGame();
    startGame();
    await act(async () => {
      vi.advanceTimersByTime(500);
    });
    const scoreBefore = screen.getByTestId('score').textContent;

    act(() => setHidden(true));
    expect(screen.getByRole('heading', { name: 'Pause' })).toBeInTheDocument();
    await act(async () => {
      vi.advanceTimersByTime(10_000);
    });
    expect(screen.getByTestId('score').textContent).toBe(scoreBefore);
    expect(mockedSave).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Reprendre' }));
    expect(screen.queryByRole('heading', { name: 'Pause' })).not.toBeInTheDocument();
  });

  it('jumps with Space without scrolling the page, and pauses with Escape', () => {
    renderGame();
    startGame();

    const space = new KeyboardEvent('keydown', { code: 'Space', bubbles: true, cancelable: true });
    act(() => {
      window.dispatchEvent(space);
    });
    expect(space.defaultPrevented).toBe(true);

    act(() => {
      fireEvent.keyDown(window, { code: 'Escape' });
    });
    expect(screen.getByRole('heading', { name: 'Pause' })).toBeInTheDocument();
  });
});
