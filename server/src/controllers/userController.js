import UserService from '../services/userService.js';
import { HttpError } from '../lib/httpError.js';

export const getProfile = async (req, res) => {
  const user = await UserService.findById(req.user.id);
  if (!user) throw new HttpError(404, 'Utilisateur introuvable');
  res.status(200).json({ success: true, user });
};
