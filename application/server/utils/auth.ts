import { eq } from 'drizzle-orm'
import type { H3Event } from 'h3'
import { users, type User as DbUser, type UserRole } from '../db/schema'

/** Дані користувача, які кладемо в сесію (без хешу пароля та службових полів). */
export function toSessionUser(user: DbUser) {
  return { id: user.id, name: user.name, email: user.email, role: user.role }
}

/**
 * NFR-05: перевірка прав на сервері.
 * Роль і блокування перечитуються з БД, бо cookie могла бути видана до того,
 * як адміністратор змінив роль або заблокував користувача.
 */
export async function requireRole(event: H3Event, ...roles: UserRole[]): Promise<DbUser> {
  const session = await requireUserSession(event, {
    statusCode: 401,
    message: 'Потрібно увійти в систему',
  })

  const [user] = await useDb().select().from(users).where(eq(users.id, session.user.id)).limit(1)

  if (!user || user.isBlocked) {
    await clearUserSession(event)
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized', message: 'Потрібно увійти в систему' })
  }

  if (roles.length && !roles.includes(user.role)) {
    throw createError({ statusCode: 403, statusMessage: 'Forbidden', message: 'Недостатньо прав доступу' })
  }

  return user
}
