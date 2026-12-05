import { eq } from 'drizzle-orm'
import { users } from '../../db/schema'

export default defineEventHandler(async (event) => {
  const parsed = await readValidatedBody(event, body => loginSchema.safeParse(body))
  if (!parsed.success) {
    throw createError({ statusCode: 400, message: firstIssueMessage(parsed.error) })
  }
  const { email, password } = parsed.data

  const [user] = await useDb().select().from(users).where(eq(users.email, email)).limit(1)

  // Однакова відповідь для «немає такого email» і «невірний пароль»
  if (!user || !(await verifyUserPassword(user.passwordHash, password))) {
    throw createError({ statusCode: 401, message: 'Невірний email або пароль' })
  }

  if (user.isBlocked) {
    throw createError({ statusCode: 403, message: 'Обліковий запис заблоковано. Зверніться до бібліотеки' })
  }

  const sessionUser = toSessionUser(user)
  await setUserSession(event, { user: sessionUser, loggedInAt: Date.now() })
  return { user: sessionUser }
})
