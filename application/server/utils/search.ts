/** Символи, які в LIKE мають особливе значення (\ — символ екранування в PostgreSQL за замовчуванням). */
const LIKE_SPECIAL_CHARS = /[\\%_]/g

/**
 * Шаблон для ILIKE «містить текст». Спецсимволи екрануються, тож пошук «50%» шукає саме «50%».
 * @example ilike(books.title, containsPattern(q))
 */
export function containsPattern(text: string): string {
  return `%${text.replace(LIKE_SPECIAL_CHARS, '\\$&')}%`
}
