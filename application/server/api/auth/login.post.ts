import { eq } from 'drizzle-orm'
import { users } from '../../db/schema'

export default defineEventHandler(async (event) => {
  const { email, password } = await readValidatedBodyOrThrow(event, loginSchema)

  const rateLimitKey = `${getClientIp(event)}:${email}`
  assertRateLimit(event, 'login', rateLimitKey)

  const [user] = await useDb().select().from(users).where(eq(users.email, email)).limit(1)
  // Пароль перевіряється навіть для неіснуючого email, щоб час відповіді був однаковим
  const isPasswordValid = await verifyUserPassword(user?.passwordHash, password)

  // Однакова відповідь для «немає такого email» і «невірний пароль»
  if (!user || !isPasswordValid) {
    throw httpError(HTTP_STATUS.UNAUTHORIZED, ERROR_MESSAGES.INVALID_CREDENTIALS)
  }

  if (user.isBlocked) {
    throw httpError(HTTP_STATUS.FORBIDDEN, ERROR_MESSAGES.ACCOUNT_BLOCKED)
  }

  resetRateLimit('login', rateLimitKey)
  return { user: await startUserSession(event, user) }
})
