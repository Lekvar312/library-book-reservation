import { eq } from 'drizzle-orm'
import type { H3Event } from 'h3'
import type { User as SessionUser } from '#auth-utils'
import type { UserRole } from '#shared/utils/roles'
import { users, type User as DbUser } from '../db/schema'

/** Дані користувача, які кладемо в сесію (без хешу пароля та службових полів). */
export function toSessionUser(user: DbUser): SessionUser {
  return { id: user.id, name: user.name, email: user.email, role: user.role }
}

/**
 * Створює нову сесію для користувача після входу чи реєстрації.
 * replaceUserSession (а не setUserSession), щоб дані попередньої сесії не змішувалися з новою.
 */
export async function startUserSession(event: H3Event, user: DbUser): Promise<SessionUser> {
  const sessionUser = toSessionUser(user)
  await replaceUserSession(event, { user: sessionUser, loggedInAt: Date.now() })
  return sessionUser
}

/**
 * Користувач з БД, якщо він існує й не заблокований. Роль і блокування беремо з БД, а не з cookie:
 * cookie могла бути видана до того, як адміністратор змінив роль або заблокував користувача.
 */
export async function loadActiveUser(id: number): Promise<DbUser | undefined> {
  const [user] = await useDb().select().from(users).where(eq(users.id, id)).limit(1)
  return user && !user.isBlocked ? user : undefined
}

/**
 * NFR-05: перевірка прав на сервері. Роль і блокування перечитуються з БД (loadActiveUser).
 * Без переданих ролей перевіряє лише, що користувач увійшов і не заблокований.
 */
export async function requireRole(event: H3Event, ...allowedRoles: UserRole[]): Promise<DbUser> {
  const session = await requireUserSession(event, {
    statusCode: HTTP_STATUS.UNAUTHORIZED,
    message: ERROR_MESSAGES.AUTH_REQUIRED,
  })

  const user = await loadActiveUser(session.user.id)

  if (!user) {
    await clearUserSession(event)
    throw unauthorizedError()
  }

  const isRoleRestricted = allowedRoles.length > 0
  if (isRoleRestricted && !allowedRoles.includes(user.role)) {
    throw forbiddenError()
  }

  return user
}
