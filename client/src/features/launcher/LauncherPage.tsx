import { useState } from 'react';
import { Button } from '@mantine/core';
import { useNavigate } from 'react-router';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { characterSelected, loggedOut } from '../../store/userSlice';
import { authService } from '../auth/authService';
import { LeaderboardModal } from '../scores/LeaderboardModal';
import { MyScoresModal } from '../scores/MyScoresModal';
import { CharacterPicker } from './CharacterPicker';
import classes from './LauncherPage.module.css';

type OpenModal = 'mine' | 'leaderboard' | null;

export const LauncherPage = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const username = useAppSelector((state) => state.user.username);
  const character = useAppSelector((state) => state.user.selectedCharacter);
  const lastScore = useAppSelector((state) => state.game.lastScore);
  const [openModal, setOpenModal] = useState<OpenModal>(null);

  const handleLogout = () => {
    void authService.logout();
    dispatch(loggedOut());
    navigate('/login', { replace: true });
  };

  return (
    <div className="forest">
      <header className={classes.header}>
        <p className={classes.player}>
          <span className="visually-hidden">Connecté en tant que </span>
          {username}
        </p>
        <nav aria-label="Compte" className={classes.actions}>
          <Button variant="default" size="xs" onClick={() => setOpenModal('mine')}>
            Mes scores
          </Button>
          <Button variant="default" size="xs" onClick={() => setOpenModal('leaderboard')}>
            Classement
          </Button>
          <Button color="ember" size="xs" onClick={handleLogout}>
            Déconnexion
          </Button>
        </nav>
      </header>

      <main className={classes.main}>
        <h1 className="game-title">Dino Game</h1>

        <section className={`panel ${classes.panel}`} aria-label="Préparer la partie">
          {lastScore !== null && (
            <p className={classes.last}>
              Dernière partie : <strong>{lastScore}</strong> points
            </p>
          )}
          <CharacterPicker value={character} onChange={(id) => dispatch(characterSelected(id))} />
          <Button
            size="lg"
            fullWidth
            disabled={character === null}
            onClick={() => navigate('/game')}
            aria-describedby={character === null ? 'play-hint' : undefined}
          >
            Jouer
          </Button>
          {character === null && (
            <p id="play-hint" className={classes.hint}>
              Choisis un personnage pour jouer.
            </p>
          )}
        </section>
      </main>

      <MyScoresModal opened={openModal === 'mine'} onClose={() => setOpenModal(null)} />
      <LeaderboardModal opened={openModal === 'leaderboard'} onClose={() => setOpenModal(null)} />
    </div>
  );
};
