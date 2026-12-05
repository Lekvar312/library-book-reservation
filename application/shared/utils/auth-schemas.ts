import { z } from 'zod'

// Спільні схеми валідації для форм (клієнт) і API (сервер)

const email = z
  .string({ error: 'Вкажіть email' })
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: 'Невірний формат email' }))

export const loginSchema = z.object({
  email,
  password: z.string({ error: 'Вкажіть пароль' }).min(1, { error: 'Вкажіть пароль' }),
})

export const registerSchema = z.object({
  name: z
    .string({ error: 'Вкажіть ім’я' })
    .trim()
    .min(2, { error: 'Ім’я має містити щонайменше 2 символи' })
    .max(100, { error: 'Ім’я занадто довге' }),
  email,
  password: z
    .string({ error: 'Вкажіть пароль' })
    .min(8, { error: 'Пароль має містити щонайменше 8 символів' })
    .max(128, { error: 'Пароль занадто довгий' }),
})

export type LoginInput = z.infer<typeof loginSchema>
export type RegisterInput = z.infer<typeof registerSchema>

/** Перше повідомлення з помилки валідації — для показу користувачу. */
export function firstIssueMessage(error: z.ZodError): string {
  return error.issues[0]?.message ?? 'Невірні дані'
}
