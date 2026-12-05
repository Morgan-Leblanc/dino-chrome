import { useState, type FormEvent } from 'react';
import { Alert, Button, TextInput } from '@mantine/core';
import { useNavigate } from 'react-router';
import { getErrorMessage } from '../../lib/api';
import { selectUser, useAppDispatch, useAppSelector } from '../../store/hooks';
import { pseudoChosen } from '../../store/userSlice';
import { AuthLayout } from './AuthLayout';
import classes from './AuthLayout.module.css';
import { authService } from './authService';

/** First Google/Discord sign-in: the player picks the pseudo shown in rankings before playing. */
export const ChoosePseudoPage = () => {
  const { accountName, username: suggested } = useAppSelector(selectUser);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [username, setUsername] = useState(suggested);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError('');

    try {
      const user = await authService.setPseudo(username.trim());
      dispatch(pseudoChosen(user.username));
      navigate('/launcher', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Impossible d’enregistrer ton pseudo'));
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout title="Choisis ton pseudo">
      <p className={classes.intro}>
        Bienvenue ! Ton nom de compte est <strong>{accountName}</strong>. Choisis le pseudo affiché dans le classement.
      </p>
      <form onSubmit={handleSubmit} className={classes.form}>
        <TextInput
          label="Pseudo"
          description="Affiché dans le classement, 30 caractères maximum"
          name="username"
          autoComplete="nickname"
          maxLength={30}
          value={username}
          onChange={(event) => setUsername(event.currentTarget.value)}
          required
        />
        {error && (
          <Alert color="ember" variant="light" role="alert">
            {error}
          </Alert>
        )}
        <Button type="submit" size="md" loading={submitting} fullWidth>
          Jouer
        </Button>
      </form>
    </AuthLayout>
  );
};
