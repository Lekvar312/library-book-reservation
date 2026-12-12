import { z, type ZodType } from 'zod'
import { listQuerySchema } from './pagination'
import { BOOK_LIMITS } from './validation-limits'

// Публічний каталог книг (FR-06, FR-08, FR-09).

/** 24 ділиться на 2, 3 і 4 — сітка карток на будь-якій ширині заповнюється рівними рядами. */
export const CATALOG_PAGE_SIZE = 24

/** Варіанти сортування каталогу. Порядок — як у списку на сторінці. */
export const CATALOG_SORTS = ['title', 'author', 'year-desc', 'year-asc', 'added', 'available'] as const
export type CatalogSort = (typeof CATALOG_SORTS)[number]

export const DEFAULT_CATALOG_SORT: CatalogSort = 'title'

export const CATALOG_SORT_LABELS: Record<CatalogSort, string> = {
  'title': 'За назвою (А–Я)',
  'author': 'За автором (А–Я)',
  'year-desc': 'Спочатку новіші видання',
  'year-asc': 'Спочатку старіші видання',
  'added': 'Нещодавно додані',
  'available': 'Спочатку доступні',
}

/**
 * Сортування з query-параметра адреси. Відсутнє чи невідоме значення — сортування за замовчуванням.
 * @example parseCatalogSort(route.query.sort)
 */
export function parseCatalogSort(value: unknown): CatalogSort {
  return CATALOG_SORTS.find(sort => sort === value) ?? DEFAULT_CATALOG_SORT
}

/** Скільки жанрів можна вибрати одночасно: запит лишається коротким, а більше й не потрібно */
export const CATALOG_GENRES_MAX = 20

const INVALID_YEAR_MESSAGE = 'Невірний рік видання'
/**
 * Верхня межа року у фільтрі: рік із чотирьох цифр, як у полях фільтра.
 * Без неї завелике число дійшло б до PostgreSQL, і порівняння з колонкою integer впало б із 500
 */
const FILTER_YEAR_MAX = 9999

/** Повторюваний query-параметр (?genre=A&genre=B): один параметр приходить рядком, кілька — масивом */
function toList(value: unknown): unknown[] {
  if (value === undefined) return []
  return Array.isArray(value) ? value : [value]
}

/** Рік у фільтрі. Порожнє значення — без обмеження */
const filterYear = z.preprocess(
  value => (value === '' ? undefined : value),
  z.coerce
    .number({ error: INVALID_YEAR_MESSAGE })
    .int({ error: INVALID_YEAR_MESSAGE })
    .min(BOOK_LIMITS.yearMin, { error: `Рік видання — не раніше ${BOOK_LIMITS.yearMin}` })
    .max(FILTER_YEAR_MAX, { error: INVALID_YEAR_MESSAGE })
    .optional(),
)

/**
 * Фільтри каталогу (FR-09). Ключі — як у query-параметрах адреси й API:
 * ?genre=Роман&genre=Фентезі&yearFrom=2000&yearTo=2020&available=1
 */
const catalogFiltersShape = {
  /** Жанри: книга підходить, якщо має будь-який із них */
  genre: z.preprocess(
    toList,
    z
      .array(z.string().trim().min(1, { error: 'Порожній жанр' }).max(BOOK_LIMITS.genreMax, { error: 'Назва жанру занадто довга' }))
      .max(CATALOG_GENRES_MAX, { error: `Не більше ${CATALOG_GENRES_MAX} жанрів` })
      .transform(genres => [...new Set(genres)]),
  ),
  yearFrom: filterYear,
  yearTo: filterYear,
  /** Лише книги, які є в наявності */
  available: z.stringbool({ error: 'Невірне значення фільтра наявності' }).default(false),
}

export type CatalogFilters = z.output<z.ZodObject<typeof catalogFiltersShape>>

export const EMPTY_CATALOG_FILTERS: CatalogFilters = { genre: [], yearFrom: undefined, yearTo: undefined, available: false }

/** Запит каталогу: пагінація, пошук, сортування і фільтри. */
export const catalogQuerySchema = listQuerySchema
  .extend({
    sort: z.enum(CATALOG_SORTS, { error: 'Невідомий варіант сортування' }).default(DEFAULT_CATALOG_SORT),
    ...catalogFiltersShape,
  })
  .refine(({ yearFrom, yearTo }) => yearFrom === undefined || yearTo === undefined || yearFrom <= yearTo, {
    error: 'Початковий рік не може бути більшим за кінцевий',
    path: ['yearTo'],
  })

/** Значення поля або запасне, якщо в адресі сміття: невалідний фільтр з адреси просто не застосовується */
function parseOr<T>(schema: ZodType<T>, value: unknown, fallback: T): T {
  const parsed = schema.safeParse(value)
  return parsed.success ? parsed.data : fallback
}

/**
 * Фільтри з query-параметрів адреси. Невалідні значення відкидаються, тож сервер не отримає запит, на який відповість 400.
 * @example const filters = parseCatalogFilters(route.query)
 */
export function parseCatalogFilters(query: Record<string, unknown>): CatalogFilters {
  const filters: CatalogFilters = {
    genre: parseOr(catalogFiltersShape.genre, query.genre, []),
    yearFrom: parseOr(catalogFiltersShape.yearFrom, query.yearFrom, undefined),
    yearTo: parseOr(catalogFiltersShape.yearTo, query.yearTo, undefined),
    available: parseOr(catalogFiltersShape.available, query.available, false),
  }
  // Переплутаний діапазон не застосовуємо: лишаємо тільки початок
  if (filters.yearFrom !== undefined && filters.yearTo !== undefined && filters.yearFrom > filters.yearTo) {
    filters.yearTo = undefined
  }
  return filters
}

/**
 * Фільтри як query-параметри для адреси й запиту до API. Невибрані фільтри стають undefined і в адресу не потрапляють.
 * @example router.replace({ query: { ...route.query, ...catalogFiltersQuery(filters) } })
 */
export function catalogFiltersQuery(filters: CatalogFilters) {
  return {
    genre: filters.genre,
    yearFrom: filters.yearFrom,
    yearTo: filters.yearTo,
    available: filters.available ? '1' : undefined,
  }
}

/** Скільки фільтрів увімкнено: кожен жанр окремо, діапазон років — один фільтр */
export function countCatalogFilters(filters: CatalogFilters): number {
  const hasYears = filters.yearFrom !== undefined || filters.yearTo !== undefined
  return filters.genre.length + Number(hasYears) + Number(filters.available)
}

/** Варіант жанру у фільтрі: назва і скільки книг цього жанру в каталозі */
export interface CatalogGenreOption {
  value: string
  count: number
}

/** Дані для фільтрів каталогу: жанри з кількістю книг і роки видань (null — у каталозі немає книг з роком) */
export interface CatalogFilterOptions {
  genres: CatalogGenreOption[]
  years: { min: number, max: number } | null
}

/**
 * Книга в списку каталогу: лише поля для картки.
 * Опис, анотація й ISBN потрібні лише на сторінці книги, тож у список не потрапляють.
 */
export interface CatalogBook {
  id: number
  title: string
  author: string
  genre: string | null
  year: number | null
  /** Ім'я файлу фото обкладинки; адреса — coverImageUrl() */
  coverImage: string | null
  totalCopies: number
  availableCopies: number
}

/** Книга на її сторінці (FR-07): поля картки, а також ISBN, опис і анотація */
export interface BookDetails extends CatalogBook {
  isbn: string | null
  /** Опис від бібліотеки: про що книга */
  description: string | null
  /** Анотація з самої книги; абзаци розділені переносом рядка */
  annotation: string | null
}
