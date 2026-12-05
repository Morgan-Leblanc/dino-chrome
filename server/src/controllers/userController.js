import UserService from '../services/userService.js';
import { HttpError } from '../lib/httpError.js';
import { parsePseudo } from '../lib/validation.js';

export const getProfile = async (req, res) => {
  const user = await UserService.findById(req.user.id);
  if (!user) throw new HttpError(404, 'Utilisateur introuvable');
  res.status(200).json({ success: true, user });
};

/** Pseudo shown in rankings; also completes the profile of players created by Google/Discord. */
export const setPseudo = async (req, res) => {
  const user = await UserService.setPseudo(req.user.id, parsePseudo(req.body));
  if (!user) throw new HttpError(404, 'Utilisateur introuvable');
  res.status(200).json({ success: true, user });
};
