import { asc, count, ilike, or, sql } from 'drizzle-orm'
import { books } from '../../db/schema'

/**
 * Сортування за українською абеткою (ICU є в офіційному образі PostgreSQL).
 * Колація БД (en_US) ставить «Інтернат» перед «Ворошиловград»: І, Ї, Є, Ґ порівнюються за кодом символу.
 */
const titleUkrainianOrder = sql`${books.title} COLLATE "uk-x-icu"`

/** Публічний каталог (FR-06, FR-08): пагінація і пошук за назвою та автором, за абеткою. Доступний гостям. */
export default defineEventHandler(async (event) => {
  const query = await getValidatedQueryOrThrow(event, listQuerySchema)
  const where = query.q
    ? or(ilike(books.title, containsPattern(query.q)), ilike(books.author, containsPattern(query.q)))
    : undefined

  const db = useDb()
  const [items, [totals]] = await Promise.all([
    db
      .select({
        id: books.id,
        title: books.title,
        author: books.author,
        genre: books.genre,
        year: books.year,
        coverImage: books.coverImage,
        totalCopies: books.totalCopies,
        availableCopies: books.availableCopies,
      })
      .from(books)
      .where(where)
      // id — щоб порядок книг з однаковою назвою не стрибав між сторінками
      .orderBy(asc(titleUkrainianOrder), asc(books.id))
      .limit(query.pageSize)
      .offset(pageOffset(query)),
    db.select({ total: count() }).from(books).where(where),
  ])

  return {
    items: items satisfies CatalogBook[],
    total: totals?.total ?? 0,
    page: query.page,
    pageSize: query.pageSize,
  }
})
