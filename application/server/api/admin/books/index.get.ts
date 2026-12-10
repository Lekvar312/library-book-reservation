import { count, desc, ilike, or } from 'drizzle-orm'
import { books } from '../../../db/schema'

/** Список книг для адмінки: пагінація і пошук за назвою та автором. Нові книги — першими. */
export default defineEventHandler(async (event) => {
  const query = await getValidatedQueryOrThrow(event, listQuerySchema)
  const where = query.q
    ? or(ilike(books.title, containsPattern(query.q)), ilike(books.author, containsPattern(query.q)))
    : undefined

  const db = useDb()
  const [items, [totals]] = await Promise.all([
    db
      .select()
      .from(books)
      .where(where)
      .orderBy(desc(books.id))
      .limit(query.pageSize)
      .offset(pageOffset(query)),
    db.select({ total: count() }).from(books).where(where),
  ])

  return {
    items,
    total: totals?.total ?? 0,
    page: query.page,
    pageSize: query.pageSize,
  }
})
