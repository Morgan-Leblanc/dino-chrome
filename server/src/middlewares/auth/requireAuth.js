import { fromNodeHeaders } from 'better-auth/node';
import { auth } from '../../lib/auth.js';

const requireAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.toLowerCase().startsWith('bearer ')) {
    return res.status(401).json({ message: 'Accès non autorisé. Token manquant' });
  }

  try {
    const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });

    if (!session) {
      return res.status(401).json({ message: 'Token invalide ou expiré' });
    }

    req.user = { id: session.user.id };
    req.session = session.session;
    return next();
  } catch (error) {
    return next(error);
  }
};

export default requireAuth;
