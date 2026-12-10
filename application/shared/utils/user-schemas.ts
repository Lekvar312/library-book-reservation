import { z } from 'zod'
import { listQuerySchema } from './pagination'
import { USER_ROLES } from './roles'

// Керування користувачами в адмінці (FR-31 – FR-33): спільне для клієнта й сервера

const role = z.enum(USER_ROLES, { error: 'Невідома роль' })

/** Список користувачів: пагінація, пошук за ім'ям та email, фільтр за роллю. */
export const userListQuerySchema = listQuerySchema.extend({
  role: role.optional(),
})

/** Зміна ролі (FR-32) та/або блокування (FR-33). Потрібне хоча б одне поле. */
export const userUpdateSchema = z
  .object({
    role: role.optional(),
    isBlocked: z.boolean({ error: 'Невірне значення блокування' }).optional(),
  })
  .refine(data => data.role !== undefined || data.isBlocked !== undefined, { error: 'Немає змін для збереження' })

export type UserUpdate = z.output<typeof userUpdateSchema>
