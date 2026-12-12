import { eq } from 'drizzle-orm'
import { books } from '../../db/schema'

/** Сторінка книги (FR-07): усі поля, які бачить читач, разом з ISBN, описом і анотацією. Доступна гостям. */
export default defineEventHandler(async (event) => {
  const { id } = await getValidatedParamsOrThrow(event, idParamsSchema)

  const [book] = await useDb()
    .select({
      id: books.id,
      title: books.title,
      author: books.author,
      genre: books.genre,
      year: books.year,
      isbn: books.isbn,
      description: books.description,
      annotation: books.annotation,
      coverImage: books.coverImage,
      totalCopies: books.totalCopies,
      availableCopies: books.availableCopies,
    })
    .from(books)
    .where(eq(books.id, id))
    .limit(1)

  if (!book) {
    throw httpError(HTTP_STATUS.NOT_FOUND, ERROR_MESSAGES.BOOK_NOT_FOUND)
  }
  return book satisfies BookDetails
})
