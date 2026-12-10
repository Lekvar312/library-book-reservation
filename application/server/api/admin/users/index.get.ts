import { and, count, desc, eq, ilike, or } from 'drizzle-orm'
import { users } from '../../../db/schema'

/** FR-31: список користувачів з пошуком за ім'ям та email і фільтром за роллю. Нові — першими. */
export default defineEventHandler(async (event) => {
  const query = await getValidatedQueryOrThrow(event, userListQuerySchema)
  const where = and(
    query.q ? or(ilike(users.name, containsPattern(query.q)), ilike(users.email, containsPattern(query.q))) : undefined,
    query.role ? eq(users.role, query.role) : undefined,
  )

  const db = useDb()
  const [items, [totals]] = await Promise.all([
    db
      .select(adminUserColumns)
      .from(users)
      .where(where)
      .orderBy(desc(users.id))
      .limit(query.pageSize)
      .offset(pageOffset(query)),
    db.select({ total: count() }).from(users).where(where),
  ])

  return {
    items,
    total: totals?.total ?? 0,
    page: query.page,
    pageSize: query.pageSize,
  }
})
