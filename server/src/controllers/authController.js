import { fromNodeHeaders } from 'better-auth/node';
import AuthService from '../services/authService.js';
import { parseCredentials, parseRegistration } from '../lib/validation.js';

export const register = async (req, res) => {
  const result = await AuthService.register(parseRegistration(req.body));
  res.status(201).json({ success: true, message: 'Inscription réussie', data: result });
};

export const login = async (req, res) => {
  const { accountName, password } = parseCredentials(req.body);
  const result = await AuthService.login(accountName, password);
  res.status(200).json({ success: true, data: result });
};

export const logout = async (req, res) => {
  await AuthService.logout(fromNodeHeaders(req.headers));
  res.status(200).json({ success: true });
};
