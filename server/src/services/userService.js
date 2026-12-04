import { eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { user } from '../db/schema.js';
import { sanitizeUser } from './authService.js';

const findById = async (userId) => {
  if (!userId) {
    throw new Error('UserId est requis');
  }

  const [found] = await db.select().from(user).where(eq(user.id, userId)).limit(1);

  return found ? sanitizeUser(found) : null;
};

const UserService = {
  findById
};

export default UserService;
