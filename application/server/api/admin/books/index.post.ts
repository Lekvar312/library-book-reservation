import { books } from '../../../db/schema'

/** FR-11: нова книга. Усі примірники нової книги вільні. */
export default defineEventHandler(async (event) => {
  const data = await readValidatedBodyOrThrow(event, bookSchema)

  // Унікальність ISBN гарантує обмеження в БД (без гонки між перевіркою та вставкою)
  const [book] = await useDb()
    .insert(books)
    .values({ ...data, availableCopies: data.totalCopies })
    .onConflictDoNothing({ target: books.isbn })
    .returning()

  if (!book) {
    throw httpError(HTTP_STATUS.CONFLICT, ERROR_MESSAGES.ISBN_TAKEN, { field: BOOK_FIELDS.ISBN })
  }

  setResponseStatus(event, HTTP_STATUS.CREATED)
  return book
})
