import { users } from '../../db/schema'

export default defineEventHandler(async (event) => {
  const parsed = await readValidatedBody(event, body => registerSchema.safeParse(body))
  if (!parsed.success) {
    throw createError({ statusCode: 400, message: firstIssueMessage(parsed.error) })
  }
  const { name, email, password } = parsed.data

  // FR-03: унікальність email гарантує unique-обмеження в БД (без гонки між перевіркою та вставкою)
  const [user] = await useDb()
    .insert(users)
    .values({ name, email, passwordHash: await hashUserPassword(password), role: 'user' })
    .onConflictDoNothing({ target: users.email })
    .returning()

  if (!user) {
    throw createError({ statusCode: 409, message: 'Цей email вже зареєстровано' })
  }

  const sessionUser = toSessionUser(user)
  await setUserSession(event, { user: sessionUser, loggedInAt: Date.now() })
  setResponseStatus(event, 201)
  return { user: sessionUser }
})
