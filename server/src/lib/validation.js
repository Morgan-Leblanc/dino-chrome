import { HttpError } from './httpError.js';

export const LIMITS = {
  accountName: { min: 3, max: 30, pattern: /^[A-Za-z0-9_.]+$/ },
  username: { min: 1, max: 30 },
  password: { min: 8, max: 128 },
  score: { max: 10_000_000 }
};

const requireString = (value, message) => {
  if (typeof value !== 'string' || value.trim().length === 0) throw new HttpError(400, message);
  return value;
};

const parsePseudoValue = (value, missing) => {
  const display = requireString(value, missing).trim();
  if (display.length > LIMITS.username.max) {
    throw new HttpError(400, `Le pseudo doit contenir au plus ${LIMITS.username.max} caractères`);
  }
  return display;
};

/** Pseudo chosen after a first Google/Discord sign-in: same rules as at registration. */
export const parsePseudo = (body) => parsePseudoValue(body?.username, 'Le pseudo est requis');

export const parseRegistration = (body) => {
  const { accountName, username, password } = body ?? {};
  const missing = 'Tous les champs sont requis';
  const name = requireString(accountName, missing).trim();
  const display = parsePseudoValue(username, missing);
  requireString(password, missing);

  if (name.length < LIMITS.accountName.min || name.length > LIMITS.accountName.max) {
    throw new HttpError(400, `Le nom de compte doit contenir entre ${LIMITS.accountName.min} et ${LIMITS.accountName.max} caractères`);
  }
  if (!LIMITS.accountName.pattern.test(name)) {
    throw new HttpError(400, 'Le nom de compte ne peut contenir que des lettres, chiffres, "_" et "."');
  }
  if (password.length < LIMITS.password.min) {
    throw new HttpError(400, `Le mot de passe doit contenir au moins ${LIMITS.password.min} caractères`);
  }
  if (password.length > LIMITS.password.max) {
    throw new HttpError(400, 'Le mot de passe est trop long');
  }

  return { accountName: name, username: display, password };
};

export const parseCredentials = (body) => {
  const { accountName, password } = body ?? {};
  const message = 'Nom de compte et mot de passe requis';
  const name = requireString(accountName, message).trim();
  requireString(password, message);

  // Longer values cannot match an account: answer like a wrong password, without hashing.
  if (name.length > LIMITS.accountName.max || password.length > LIMITS.password.max) {
    throw new HttpError(401, 'Identifiants invalides');
  }
  return { accountName: name, password };
};

export const parseScore = (body) => {
  const { score } = body ?? {};
  if (!Number.isSafeInteger(score) || score < 0 || score > LIMITS.score.max) {
    throw new HttpError(400, `Score invalide : entier attendu entre 0 et ${LIMITS.score.max}`);
  }
  return score;
};

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Id of the run returned by POST /api/scores/runs, required to save a score. */
export const parseRunId = (body) => {
  const { runId } = body ?? {};
  if (typeof runId !== 'string' || !UUID_PATTERN.test(runId)) {
    throw new HttpError(400, 'Partie invalide : relance une partie pour enregistrer ton score');
  }
  return runId.toLowerCase();
};
