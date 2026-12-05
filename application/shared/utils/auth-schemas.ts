import { z } from 'zod'
import { EMAIL_MAX_LENGTH, NAME_LENGTH, PASSWORD_LENGTH } from './validation-limits'

// Спільні схеми валідації для форм (клієнт) і API (сервер)

const FALLBACK_VALIDATION_MESSAGE = 'Невірні дані'

const email = z
  .string({ error: 'Вкажіть email' })
  .trim()
  .toLowerCase()
  .max(EMAIL_MAX_LENGTH, { error: 'Email занадто довгий' })
  .pipe(z.email({ error: 'Невірний формат email' }))

/** Пароль при вході: лише непорожній і не довший за ліміт (вимоги до складності — при реєстрації). */
const existingPassword = z
  .string({ error: 'Вкажіть пароль' })
  .min(1, { error: 'Вкажіть пароль' })
  .max(PASSWORD_LENGTH.max, { error: 'Пароль занадто довгий' })

/** Новий пароль: правило спільне для реєстрації та службових акаунтів у seed. */
export const newPasswordSchema = z
  .string({ error: 'Вкажіть пароль' })
  .min(PASSWORD_LENGTH.min, { error: `Пароль має містити щонайменше ${PASSWORD_LENGTH.min} символів` })
  .max(PASSWORD_LENGTH.max, { error: 'Пароль занадто довгий' })

export const loginSchema = z.object({
  email,
  password: existingPassword,
})

export const registerSchema = z.object({
  name: z
    .string({ error: 'Вкажіть ім’я' })
    .trim()
    .min(NAME_LENGTH.min, { error: `Ім’я має містити щонайменше ${NAME_LENGTH.min} символи` })
    .max(NAME_LENGTH.max, { error: 'Ім’я занадто довге' }),
  email,
  password: newPasswordSchema,
})

export type LoginInput = z.infer<typeof loginSchema>
export type RegisterInput = z.infer<typeof registerSchema>

/** Перше повідомлення з помилки валідації — для показу користувачу. */
export function firstIssueMessage(error: z.ZodError): string {
  return error.issues[0]?.message ?? FALLBACK_VALIDATION_MESSAGE
}
