import { z } from 'zod'
import { isValidIsbn, normalizeIsbn } from './isbn'
import { BOOK_LIMITS } from './validation-limits'

// Схема книги для форми адмінки (клієнт) і API (сервер), FR-11, FR-12, FR-15.
// Необов'язкові поля: порожній рядок означає «не вказано» і на виході стає null, як у БД.

const HTTP_PROTOCOLS = /^https?$/

function requiredText(requiredMessage: string, max: number, tooLongMessage: string) {
  return z
    .string({ error: requiredMessage })
    .trim()
    .min(1, { error: requiredMessage })
    .max(max, { error: tooLongMessage })
}

function optionalText(max: number, tooLongMessage: string) {
  return z
    .string()
    .trim()
    .max(max, { error: tooLongMessage })
    .nullish()
    .transform(value => value || null)
}

const year = z
  .number({ error: 'Рік має бути числом' })
  .int({ error: 'Рік має бути цілим числом' })
  .min(BOOK_LIMITS.yearMin, { error: `Рік видання — не раніше ${BOOK_LIMITS.yearMin}` })
  // Перевірка під час виклику, а не при завантаженні модуля: сервер може працювати й після Нового року
  .refine(value => value <= new Date().getFullYear(), { error: 'Рік видання не може бути в майбутньому' })
  .nullish()
  .transform(value => value ?? null)

const isbn = z
  .string()
  .nullish()
  .transform(value => normalizeIsbn(value ?? '') || null)
  .refine(value => value === null || isValidIsbn(value), {
    error: 'Невірний ISBN: потрібно 10 або 13 цифр із правильною контрольною цифрою',
  })

/** Лише http(s): посилання javascript: чи data: в src обкладинки небезпечні (NFR-07). */
const coverUrl = optionalText(BOOK_LIMITS.coverUrlMax, 'Посилання занадто довге').pipe(
  z.url({ protocol: HTTP_PROTOCOLS, error: 'Вкажіть посилання, що починається з http:// або https://' }).nullable(),
)

export const bookSchema = z.object({
  title: requiredText('Вкажіть назву', BOOK_LIMITS.titleMax, 'Назва занадто довга'),
  author: requiredText('Вкажіть автора', BOOK_LIMITS.authorMax, 'Ім’я автора занадто довге'),
  genre: optionalText(BOOK_LIMITS.genreMax, 'Назва жанру занадто довга'),
  year,
  isbn,
  description: optionalText(BOOK_LIMITS.descriptionMax, 'Опис занадто довгий'),
  coverUrl,
  totalCopies: z
    .number({ error: 'Вкажіть кількість примірників' })
    .int({ error: 'Кількість примірників має бути цілим числом' })
    .min(0, { error: 'Кількість примірників не може бути від’ємною' })
    .max(BOOK_LIMITS.copiesMax, { error: `Не більше ${BOOK_LIMITS.copiesMax} примірників` }),
})

/** Поля, до яких сервер прив'язує помилки 409 (див. httpError). */
export const BOOK_FIELDS = {
  ISBN: 'isbn',
  TOTAL_COPIES: 'totalCopies',
} as const satisfies Record<string, keyof typeof bookSchema.shape>

/** Значення полів форми до перевірки. */
export type BookInput = z.input<typeof bookSchema>
/** Перевірені дані книги: так їх зберігає сервер. */
export type BookData = z.output<typeof bookSchema>

/** Книга, яку відкрили на редагування: поля, як їх повертає API, і скільки примірників вільно. */
export type EditableBook = BookData & { id: number, availableCopies: number }
