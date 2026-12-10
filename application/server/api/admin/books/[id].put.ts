import { and, eq, sql } from 'drizzle-orm'
import { books, BOOKS_ISBN_UNIQUE, type Book } from '../../../db/schema'
import type { BookData } from '#shared/utils/book-schemas'

/**
 * Оновлює книгу одним UPDATE. Кількість зайнятих примірників (total − available) не змінюється,
 * тож вільні зсуваються на ту саму різницю, що й загальна кількість (FR-14). Обчислення йде від поточних
 * значень рядка, тому паралельне резервування не загубиться (NFR-10). Якщо вільних стало б менше нуля — рядок
 * не оновлюється й повертається undefined.
 */
async function updateBook(id: number, data: BookData): Promise<Book | undefined> {
  const nextAvailableCopies = sql`${books.availableCopies} + (${data.totalCopies}::int - ${books.totalCopies})`
  try {
    const [book] = await useDb()
      .update(books)
      .set({ ...data, availableCopies: nextAvailableCopies })
      .where(and(eq(books.id, id), sql`${nextAvailableCopies} >= 0`))
      .returning()
    return book
  }
  catch (error) {
    if (isUniqueViolation(error, BOOKS_ISBN_UNIQUE)) {
      throw httpError(HTTP_STATUS.CONFLICT, ERROR_MESSAGES.ISBN_TAKEN, { field: BOOK_FIELDS.ISBN })
    }
    throw error
  }
}

/** FR-12, FR-14: редагування книги та кількості примірників. */
export default defineEventHandler(async (event) => {
  const { id } = await getValidatedParamsOrThrow(event, idParamsSchema)
  const data = await readValidatedBodyOrThrow(event, bookSchema)

  const updated = await updateBook(id, data)
  if (updated) return updated

  // UPDATE нічого не змінив: або книги немає, або нова кількість менша за зайняті примірники
  const [current] = await useDb()
    .select({ totalCopies: books.totalCopies, availableCopies: books.availableCopies })
    .from(books)
    .where(eq(books.id, id))
    .limit(1)

  if (!current) {
    throw httpError(HTTP_STATUS.NOT_FOUND, ERROR_MESSAGES.BOOK_NOT_FOUND)
  }
  throw httpError(
    HTTP_STATUS.CONFLICT,
    copiesBelowTakenMessage(current.totalCopies - current.availableCopies),
    { field: BOOK_FIELDS.TOTAL_COPIES },
  )
})
