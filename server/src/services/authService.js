import { APIError } from 'better-auth/api';
import { auth } from '../lib/auth.js';
import { HttpError } from '../lib/httpError.js';
import { placeholderEmail } from '../lib/socialProviders.js';

const DUPLICATE_CODES = new Set(['USERNAME_IS_ALREADY_TAKEN', 'USER_ALREADY_EXISTS', 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL']);

const REGISTER_MESSAGES = {
  USERNAME_TOO_SHORT: 'Le nom de compte doit contenir au moins 3 caractères',
  USERNAME_TOO_LONG: 'Le nom de compte doit contenir au plus 30 caractères',
  INVALID_USERNAME: 'Le nom de compte ne peut contenir que des lettres, chiffres, "_" et "."',
  PASSWORD_TOO_SHORT: 'Le mot de passe doit contenir au moins 8 caractères',
  PASSWORD_TOO_LONG: 'Le mot de passe est trop long'
};

const errorCode = (error) => (error instanceof APIError ? error.body?.code : undefined);

// Players only pick an account name; Better Auth still needs a unique e-mail per user
// (placeholderEmail, shared with Google/Discord sign-ins without a verified e-mail).
export const sanitizeUser = (user) => {
  const accountName = user.displayUsername || user.username;

  return {
    id: user.id,
    accountName,
    username: user.name,
    // Created by Google/Discord and no pseudo chosen yet: the client asks for one before playing.
    needsProfile: user.profileCompleted === false,
    createdAt: user.createdAt
  };
};

const register = async ({ accountName, username, password }) => {
  try {
    const result = await auth.api.signUpEmail({
      body: {
        email: placeholderEmail(),
        name: username,
        password,
        username: accountName,
        displayUsername: accountName
      }
    });

    return { user: sanitizeUser(result.user), token: result.token };
  } catch (error) {
    const code = errorCode(error);

    if (DUPLICATE_CODES.has(code)) {
      throw new HttpError(409, 'Ce nom de compte existe déjà');
    }
    if (code && REGISTER_MESSAGES[code]) {
      throw new HttpError(400, REGISTER_MESSAGES[code]);
    }
    throw error;
  }
};

const login = async (accountName, password) => {
  try {
    const result = await auth.api.signInUsername({
      body: { username: accountName, password }
    });

    return { user: sanitizeUser(result.user), token: result.token };
  } catch (error) {
    if (error instanceof APIError) {
      throw new HttpError(401, 'Identifiants invalides');
    }
    throw error;
  }
};

const logout = async (headers) => {
  await auth.api.signOut({ headers });
};

const AuthService = {
  register,
  login,
  logout,
  sanitizeUser
};

export default AuthService;
