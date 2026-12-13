import { count, isNotNull, max, min, sql } from 'drizzle-orm'
import { books } from '../../db/schema'

/**
 * Варіанти фільтрів каталогу (FR-09): усі жанри з кількістю книг (за українською абеткою) і межі років видання.
 * Лічильники — по всьому каталогу, без урахування інших фільтрів. Доступний гостям.
 */
export default defineEventHandler(async (): Promise<CatalogFilterOptions> => {
  const db = useDb()
  const [genreRows, [yearRow]] = await Promise.all([
    db
      .select({ value: books.genre, count: count() })
      .from(books)
      .where(isNotNull(books.genre))
      .groupBy(books.genre)
      .orderBy(sql`${books.genre} COLLATE "uk-x-icu"`),
    db.select({ min: min(books.year), max: max(books.year) }).from(books),
  ])

  return {
    // isNotNull уже відсіяв порожні жанри, але тип стовпця цього не знає
    genres: genreRows.flatMap(({ value, count }) => (value ? [{ value, count }] : [])),
    years: yearRow?.min != null && yearRow.max != null ? { min: yearRow.min, max: yearRow.max } : null,
  }
})
