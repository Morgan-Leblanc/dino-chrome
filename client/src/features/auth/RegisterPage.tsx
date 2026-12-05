import { useState, type FormEvent } from 'react';
import { Alert, Button, PasswordInput, TextInput } from '@mantine/core';
import { getErrorMessage } from '../../lib/api';
import { AuthLayout } from './AuthLayout';
import classes from './AuthLayout.module.css';
import { authService } from './authService';
import { SocialButtons } from './SocialButtons';
import { useStartSession } from './useStartSession';

// Mirrors the server rules (Better Auth username plugin + password length).
const ACCOUNT_NAME_PATTERN = '[A-Za-z0-9_.]{3,30}';

export const RegisterPage = () => {
  const startSession = useStartSession();
  const [accountName, setAccountName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError('');

    try {
      // The API opens a session on sign-up: the player goes straight to the launcher.
      startSession(await authService.register(accountName.trim(), username.trim(), password));
    } catch (err) {
      setError(getErrorMessage(err, 'Inscription impossible'));
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Créer un compte"
      switchPrompt="Déjà inscrit ?"
      switchLabel="Se connecter"
      switchTo="/login"
    >
      <SocialButtons />
      <form onSubmit={handleSubmit} className={classes.form}>
        <TextInput
          label="Nom de compte"
          description="3 à 30 caractères : lettres, chiffres, _ et ."
          name="accountName"
          autoComplete="username"
          pattern={ACCOUNT_NAME_PATTERN}
          minLength={3}
          maxLength={30}
          value={accountName}
          onChange={(event) => setAccountName(event.currentTarget.value)}
          required
        />
        <TextInput
          label="Pseudo"
          description="Affiché dans le classement"
          name="username"
          autoComplete="nickname"
          maxLength={30}
          value={username}
          onChange={(event) => setUsername(event.currentTarget.value)}
          required
        />
        <PasswordInput
          label="Mot de passe"
          description="8 caractères minimum"
          name="password"
          autoComplete="new-password"
          minLength={8}
          maxLength={128}
          value={password}
          onChange={(event) => setPassword(event.currentTarget.value)}
          required
        />
        {error && (
          <Alert color="ember" variant="light" role="alert">
            {error}
          </Alert>
        )}
        <Button type="submit" size="md" loading={submitting} fullWidth>
          Créer le compte
        </Button>
      </form>
    </AuthLayout>
  );
};
