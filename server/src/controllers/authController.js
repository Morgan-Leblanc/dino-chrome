import { fromNodeHeaders } from 'better-auth/node';
import AuthService, { AuthError } from '../services/authService.js';

const isNonEmptyString = (value) => typeof value === 'string' && value.trim().length > 0;

const handleAuthError = (error, res, next) => {
  if (error instanceof AuthError) {
    return res.status(error.status).json({ success: false, error: error.message });
  }
  return next(error);
};

export const register = async (req, res, next) => {
  const { accountName, username, password } = req.body ?? {};

  if (![accountName, username, password].every(isNonEmptyString)) {
    return res.status(400).json({ success: false, error: 'Tous les champs sont requis' });
  }

  try {
    const result = await AuthService.register({
      accountName: accountName.trim(),
      username: username.trim(),
      password
    });

    return res.status(201).json({
      success: true,
      message: 'Inscription réussie',
      data: result
    });
  } catch (error) {
    return handleAuthError(error, res, next);
  }
};

export const login = async (req, res, next) => {
  const { accountName, password } = req.body ?? {};

  if (!isNonEmptyString(accountName) || !isNonEmptyString(password)) {
    return res.status(400).json({ success: false, error: 'Nom de compte et mot de passe requis' });
  }

  try {
    const result = await AuthService.login(accountName.trim(), password);
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    return handleAuthError(error, res, next);
  }
};

export const logout = async (req, res, next) => {
  try {
    await AuthService.logout(fromNodeHeaders(req.headers));
    return res.status(200).json({ success: true });
  } catch (error) {
    return next(error);
  }
};
