import { count, sql } from 'drizzle-orm'
import { books, reservations, users } from '../../db/schema'

const EMPTY_BOOK_TOTALS = { titles: 0, totalCopies: 0, availableCopies: 0 }

/** Перетворює рядки GROUP BY на об'єкт з усіма ключами: відсутні в БД значення стають 0. */
function countsByKey<TKey extends string>(
  keys: readonly TKey[],
  rows: readonly { key: TKey, count: number }[],
): Record<TKey, number> {
  const counts = Object.fromEntries(keys.map(key => [key, 0])) as Record<TKey, number>
  for (const row of rows) counts[row.key] = row.count
  return counts
}

/** Зведення для головної сторінки адмін-панелі. */
export default defineEventHandler(async () => {
  const db = useDb()

  const [usersByRole, [bookTotals], reservationsByStatus] = await Promise.all([
    db.select({ key: users.role, count: count() }).from(users).groupBy(users.role),
    db
      .select({
        titles: count(),
        totalCopies: sql<number>`coalesce(sum(${books.totalCopies}), 0)::int`,
        availableCopies: sql<number>`coalesce(sum(${books.availableCopies}), 0)::int`,
      })
      .from(books),
    db.select({ key: reservations.status, count: count() }).from(reservations).groupBy(reservations.status),
  ])

  const usersCount = countsByKey(USER_ROLES, usersByRole)
  const reservationsCount = countsByKey(RESERVATION_STATUSES, reservationsByStatus)

  return {
    users: usersCount,
    totalUsers: usersByRole.reduce((sum, row) => sum + row.count, 0),
    books: bookTotals ?? EMPTY_BOOK_TOTALS,
    reservations: reservationsCount,
    activeReservations: ACTIVE_RESERVATION_STATUSES.reduce((sum, status) => sum + reservationsCount[status], 0),
  }
})
