import { count, sql } from 'drizzle-orm'
import { books, reservations, users } from '../../db/schema'

/** Зведення для головної сторінки адмін-панелі. */
export default defineEventHandler(async () => {
  const db = useDb()

  const [usersByRole, [bookTotals], reservationsByStatus] = await Promise.all([
    db.select({ role: users.role, count: count() }).from(users).groupBy(users.role),
    db
      .select({
        titles: count(),
        totalCopies: sql<number>`coalesce(sum(${books.totalCopies}), 0)::int`,
        availableCopies: sql<number>`coalesce(sum(${books.availableCopies}), 0)::int`,
      })
      .from(books),
    db.select({ status: reservations.status, count: count() }).from(reservations).groupBy(reservations.status),
  ])

  return {
    users: Object.fromEntries(usersByRole.map(r => [r.role, r.count])),
    books: bookTotals ?? { titles: 0, totalCopies: 0, availableCopies: 0 },
    reservations: Object.fromEntries(reservationsByStatus.map(r => [r.status, r.count])),
  }
})
