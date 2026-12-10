import { and, count, eq, inArray } from 'drizzle-orm'
import { books, reservations } from '../../../db/schema'

/**
 * FR-13: видалення книги, якщо для неї немає активних резервувань.
 * Завершені резервування (повернені, скасовані, прострочені) видаляються разом із книгою:
 * зовнішній ключ reservations.book_id — restrict, інакше книгу з історією не можна було б видалити.
 * Файл фото обкладинки видаляється після успішної транзакції.
 */
export default defineEventHandler(async (event) => {
  const { id } = await getValidatedParamsOrThrow(event, idParamsSchema)

  const coverImage = await useDb().transaction(async (tx) => {
    // Блокуємо рядок книги до кінця транзакції: резервування, яке паралельно зменшує available_copies,
    // зачекає й не з'явиться між перевіркою та видаленням
    const [book] = await tx.select({ coverImage: books.coverImage }).from(books).where(eq(books.id, id)).for('update')
    if (!book) {
      throw httpError(HTTP_STATUS.NOT_FOUND, ERROR_MESSAGES.BOOK_NOT_FOUND)
    }

    const [active] = await tx
      .select({ count: count() })
      .from(reservations)
      .where(and(eq(reservations.bookId, id), inArray(reservations.status, [...ACTIVE_RESERVATION_STATUSES])))
    if (active && active.count > 0) {
      throw httpError(HTTP_STATUS.CONFLICT, ERROR_MESSAGES.BOOK_HAS_ACTIVE_RESERVATIONS)
    }

    await tx.delete(reservations).where(eq(reservations.bookId, id))
    await tx.delete(books).where(eq(books.id, id))
    return book.coverImage
  })

  if (coverImage) await removeCoverFile(coverImage)

  setResponseStatus(event, HTTP_STATUS.NO_CONTENT)
  return null
})
