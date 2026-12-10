import { z } from 'zod'
import { SEARCH_QUERY_MAX_LENGTH } from './validation-limits'

// Пагінація та пошук у списках адмінки: query-параметри ?page=2&pageSize=20&q=...

export const DEFAULT_PAGE_SIZE = 20
/** Верхня межа, щоб один запит не тягнув усю таблицю. */
export const MAX_PAGE_SIZE = 100
const FIRST_PAGE = 1

export const listQuerySchema = z.object({
  page: z.coerce
    .number({ error: 'Невірний номер сторінки' })
    .int({ error: 'Невірний номер сторінки' })
    .min(FIRST_PAGE, { error: 'Невірний номер сторінки' })
    .default(FIRST_PAGE),
  pageSize: z.coerce
    .number({ error: 'Невірний розмір сторінки' })
    .int({ error: 'Невірний розмір сторінки' })
    .min(1, { error: 'Невірний розмір сторінки' })
    .max(MAX_PAGE_SIZE, { error: `Не більше ${MAX_PAGE_SIZE} записів на сторінці` })
    .default(DEFAULT_PAGE_SIZE),
  q: z
    .string()
    .trim()
    .max(SEARCH_QUERY_MAX_LENGTH, { error: 'Пошуковий запит занадто довгий' })
    .optional()
    .transform(value => value || undefined),
})

export type ListQuery = z.output<typeof listQuerySchema>

/** Зсув для SQL OFFSET. */
export function pageOffset({ page, pageSize }: Pick<ListQuery, 'page' | 'pageSize'>): number {
  return (page - FIRST_PAGE) * pageSize
}
