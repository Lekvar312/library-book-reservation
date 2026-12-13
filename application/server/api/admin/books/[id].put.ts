import { eq } from 'drizzle-orm'
import { books, BOOKS_ISBN_UNIQUE } from '../../../db/schema'

/**
 * FR-12, FR-14: редагування книги та кількості примірників.
 * Зменшити загальну кількість можна лише до кількості примірників, зайнятих одночасно в будь-який день
 * від сьогодні (видані й заброньовані на майбутні дати). Перевірка — лише при зменшенні: прострочена видача
 * може зайняти більше примірників, ніж є, але через це не можна забороняти інші правки книги (назву тощо).
 * Рядок книги блокується до кінця транзакції, тож паралельне
 * резервування не проскочить між перевіркою й оновленням (NFR-10). Вільні сьогодні перераховуються
 * в тому ж UPDATE. Після коміту нова кількість розсилається через WebSocket: відкриті каталоги й календарі
 * оновлюються без перезавантаження.
 */
export default defineEventHandler(async (event) => {
  const { id } = await getValidatedParamsOrThrow(event, idParamsSchema)
  const data = await readValidatedBodyOrThrow(event, bookSchema)

  const book = await useDb().transaction(async (tx) => {
    const [current] = await tx
      .select({ totalCopies: books.totalCopies })
      .from(books)
      .where(eq(books.id, id))
      .for('update')
    if (!current) {
      throw httpError(HTTP_STATUS.NOT_FOUND, ERROR_MESSAGES.BOOK_NOT_FOUND)
    }

    if (data.totalCopies < current.totalCopies) {
      const takenCopies = await maxFutureOccupancy(tx, id)
      if (data.totalCopies < takenCopies) {
        throw httpError(HTTP_STATUS.CONFLICT, copiesBelowTakenMessage(takenCopies), { field: BOOK_FIELDS.TOTAL_COPIES })
      }
    }

    try {
      const [book] = await tx
        .update(books)
        .set({ ...data, availableCopies: availableCopiesForTotal(data.totalCopies) })
        .where(eq(books.id, id))
        .returning()
      return book!
    }
    catch (error) {
      if (isUniqueViolation(error, BOOKS_ISBN_UNIQUE)) {
        throw httpError(HTTP_STATUS.CONFLICT, ERROR_MESSAGES.ISBN_TAKEN, { field: BOOK_FIELDS.ISBN })
      }
      throw error
    }
  })

  publishBookAvailability(book.id, book.availableCopies)
  return book
})
