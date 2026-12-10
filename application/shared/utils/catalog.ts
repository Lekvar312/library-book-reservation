// Публічний каталог книг (FR-06, FR-08).

/** 24 ділиться на 2, 3 і 4 — сітка карток на будь-якій ширині заповнюється рівними рядами. */
export const CATALOG_PAGE_SIZE = 24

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
