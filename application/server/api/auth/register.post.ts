import { users } from '../../db/schema'

export default defineEventHandler(async (event) => {
  assertRateLimit(event, 'register', getClientIp(event))

  const { name, email, password } = await readValidatedBodyOrThrow(event, registerSchema)

  // FR-03: унікальність email гарантує unique-обмеження в БД (без гонки між перевіркою та вставкою)
  const [user] = await useDb()
    .insert(users)
    .values({ name, email, passwordHash: await hashUserPassword(password), role: ROLE.USER })
    .onConflictDoNothing({ target: users.email })
    .returning()

  if (!user) {
    throw httpError(HTTP_STATUS.CONFLICT, ERROR_MESSAGES.EMAIL_TAKEN)
  }

  const sessionUser = await startUserSession(event, user)
  setResponseStatus(event, HTTP_STATUS.CREATED)
  return { user: sessionUser }
})
