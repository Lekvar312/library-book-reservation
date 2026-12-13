import { eq } from 'drizzle-orm'
import { users } from '../../../db/schema'

/**
 * FR-32, FR-33: зміна ролі та блокування.
 * Власний обліковий запис змінювати не можна: так адмін не позбавить себе доступу,
 * а в системі завжди лишається хоча б один адміністратор.
 * Нова роль і блокування діють одразу: requireRole перечитує їх з БД на кожному захищеному запиті,
 * а WebSocket-з'єднання користувача закриваються, щоб він підключився з новими правами.
 */
export default defineEventHandler(async (event) => {
  const { id } = await getValidatedParamsOrThrow(event, idParamsSchema)
  const changes = await readValidatedBodyOrThrow(event, userUpdateSchema)

  if (id === event.context.user?.id) {
    throw httpError(HTTP_STATUS.FORBIDDEN, ERROR_MESSAGES.CANNOT_CHANGE_SELF)
  }

  const [user] = await useDb()
    .update(users)
    .set(changes)
    .where(eq(users.id, id))
    .returning(adminUserColumns)

  if (!user) {
    throw httpError(HTTP_STATUS.NOT_FOUND, ERROR_MESSAGES.USER_NOT_FOUND)
  }
  // Підписки WebSocket залежать від ролі й блокування: клієнт підключиться заново з новими правами
  closeUserConnections(id)
  return user
})
