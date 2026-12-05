import { randomBytes } from 'node:crypto';
import { LIMITS } from './validation.js';
import { isPlaceholderEmail } from './socialProviders.js';

const BASE_MAX = 20;
const FALLBACK_BASE = 'joueur';

/** Lowercase letters, digits, "_" and "." only (accents dropped), at most 20 characters. */
export const accountNameBase = ({ name, email } = {}) => {
  const localPart = email && !isPlaceholderEmail(email) ? email.split('@')[0] : '';

  for (const candidate of [name, localPart]) {
    const base = (candidate ?? '')
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9_.]/g, '')
      .replace(/^[._]+|[._]+$/g, '')
      .slice(0, BASE_MAX);
    if (base.length >= LIMITS.accountName.min) return base;
  }
  return FALLBACK_BASE;
};

const suffix = (bytes) => randomBytes(bytes).toString('hex');

/**
 * Unique account name for a player created by a Google/Discord sign-in, e.g. `marie_3fa9`.
 * Always matches LIMITS.accountName (3 to 30 characters of [a-z0-9_.]).
 */
export const generateAccountName = async (profile, isTaken) => {
  const base = accountNameBase(profile);

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const candidate = `${base}_${suffix(2)}`;
    if (!(await isTaken(candidate))) return candidate;
  }
  // 5 collisions in a row on 65k suffixes: use a much wider random part.
  return `${base}_${suffix(4)}`;
};
