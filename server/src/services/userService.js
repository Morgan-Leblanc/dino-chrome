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

const setPseudo = async (userId, pseudo) => {
  const [updated] = await db
    .update(user)
    .set({ name: pseudo, profileCompleted: true, updatedAt: new Date() })
    .where(eq(user.id, userId))
    .returning();

  return updated ? sanitizeUser(updated) : null;
};

const UserService = {
  findById,
  setPseudo
};

export default UserService;
