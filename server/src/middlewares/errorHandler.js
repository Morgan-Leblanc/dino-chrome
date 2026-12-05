import { sendError } from '../lib/httpError.js';

export const notFoundHandler = (req, res) => sendError(res, 404, 'Route introuvable');

// Express needs the 4-argument signature to treat this as an error handler.
export const errorHandler = (err, req, res, next) => {
  // Body parser errors (invalid JSON, payload too large) carry a 4xx status and a `type`.
  if (err.type === 'entity.parse.failed') return sendError(res, 400, 'Corps de requête JSON invalide');
  if (err.type === 'entity.too.large') return sendError(res, 413, 'Requête trop volumineuse');

  const status = Number.isInteger(err.status) && err.status >= 400 && err.status < 600 ? err.status : 500;

  if (status >= 500) {
    console.error(err);
    return sendError(res, status, 'Erreur serveur');
  }

  return sendError(res, status, err.expose ? err.message : 'Requête invalide');
};
