import { useState, type FormEvent } from 'react';
import { Alert, Button, PasswordInput, TextInput } from '@mantine/core';
import { getErrorMessage } from '../../lib/api';
import { AuthLayout } from './AuthLayout';
import classes from './AuthLayout.module.css';
import { authService } from './authService';
import { SocialButtons } from './SocialButtons';
import { useStartSession } from './useStartSession';

export const LoginPage = () => {
  const startSession = useStartSession();
  const [accountName, setAccountName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError('');

    try {
      startSession(await authService.login(accountName.trim(), password));
    } catch (err) {
      setError(getErrorMessage(err, 'Connexion impossible'));
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Connexion"
      switchPrompt="Pas encore de compte ?"
      switchLabel="Créer un compte"
      switchTo="/register"
    >
      <SocialButtons />
      <form onSubmit={handleSubmit} className={classes.form}>
        <TextInput
          label="Nom de compte"
          name="accountName"
          autoComplete="username"
          value={accountName}
          onChange={(event) => setAccountName(event.currentTarget.value)}
          required
        />
        <PasswordInput
          label="Mot de passe"
          name="password"
          autoComplete="current-password"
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
          Se connecter
        </Button>
      </form>
    </AuthLayout>
  );
};
