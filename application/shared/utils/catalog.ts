import { z } from 'zod'
import { listQuerySchema } from './pagination'

// Публічний каталог книг (FR-06, FR-08).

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

/** Запит каталогу: пагінація, пошук і сортування. */
export const catalogQuerySchema = listQuerySchema.extend({
  sort: z.enum(CATALOG_SORTS, { error: 'Невідомий варіант сортування' }).default(DEFAULT_CATALOG_SORT),
})

/**
 * Книга в списку каталогу: лише поля для картки.
 * Опис (до 5000 символів) і ISBN потрібні лише на сторінці книги, тож у список не потрапляють.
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
