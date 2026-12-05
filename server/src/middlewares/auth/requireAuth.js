import { fromNodeHeaders } from 'better-auth/node';
import { auth } from '../../lib/auth.js';
import { sendError } from '../../lib/httpError.js';

const requireAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.toLowerCase().startsWith('bearer ')) {
    return sendError(res, 401, 'Connexion requise');
  }

  const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
  if (!session) {
    return sendError(res, 401, 'Session invalide ou expirée');
  }

  req.user = { id: session.user.id, needsProfile: session.user.profileCompleted === false };
  req.session = session.session;
  return next();
};

/** For game routes: a player created by Google/Discord must choose a pseudo first. */
export const requireProfile = (req, res, next) => {
  if (req.user?.needsProfile) return sendError(res, 403, 'Choisis ton pseudo avant de jouer');
  return next();
};

export default requireAuth;
