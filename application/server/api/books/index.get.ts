import { asc, count, desc, ilike, or, sql, type SQL } from 'drizzle-orm'
import { books } from '../../db/schema'

/**
 * Порівняння за українською абеткою (ICU є в офіційному образі PostgreSQL).
 * Колація БД (en_US) ставить «Інтернат» перед «Ворошиловград»: І, Ї, Є, Ґ порівнюються за кодом символу.
 */
const titleUkrainianOrder = sql`${books.title} COLLATE "uk-x-icu"`
/**
 * Автор у БД — «Ім'я Прізвище», а в бібліотеці шукають за прізвищем: беремо останнє слово.
 * «Джон Р. Р. Толкін» → «Толкін», «Антуан де Сент-Екзюпері» → «Сент-Екзюпері».
 */
const authorSurnameOrder = sql`regexp_replace(${books.author}, '^.*\\s', '') COLLATE "uk-x-icu"`
const authorUkrainianOrder = sql`${books.author} COLLATE "uk-x-icu"`

/** Наприкінці кожного порядку — назва та id: рівні книги не міняються місцями між сторінками. */
const TIE_BREAKERS = [asc(titleUkrainianOrder), asc(books.id)]

/** Порядок для кожного варіанта сортування. Книги без року — в кінці за будь-якого напрямку. */
const CATALOG_ORDER: Record<CatalogSort, SQL[]> = {
  'title': TIE_BREAKERS,
  'author': [asc(authorSurnameOrder), asc(authorUkrainianOrder), ...TIE_BREAKERS],
  'year-desc': [sql`${books.year} DESC NULLS LAST`, ...TIE_BREAKERS],
  'year-asc': [sql`${books.year} ASC NULLS LAST`, ...TIE_BREAKERS],
  'added': [desc(books.createdAt), desc(books.id)],
  'available': [sql`${books.availableCopies} > 0 DESC`, ...TIE_BREAKERS],
}

/** Публічний каталог (FR-06, FR-08): пагінація, пошук за назвою та автором, сортування. Доступний гостям. */
export default defineEventHandler(async (event) => {
  const query = await getValidatedQueryOrThrow(event, catalogQuerySchema)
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
      .orderBy(...CATALOG_ORDER[query.sort])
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
