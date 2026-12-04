import UserService from '../services/userService.js';

export const getProfile = async (req, res, next) => {
  try {
    const user = await UserService.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ message: 'Utilisateur non trouvé' });
    }

    return res.status(200).json({ user });
  } catch (error) {
    return next(error);
  }
};
