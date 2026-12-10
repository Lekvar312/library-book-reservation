// Розпізнавання помилок PostgreSQL. Drizzle загортає помилку драйвера pg у власну, оригінал лежить у cause.

/** SQLSTATE порушення unique-обмеження. */
const PG_UNIQUE_VIOLATION = '23505'

interface PgErrorFields {
  code?: string
  constraint?: string
}

function findPgError(error: unknown): PgErrorFields | undefined {
  let current: unknown = error
  while (typeof current === 'object' && current !== null) {
    const fields = current as PgErrorFields & { cause?: unknown }
    if (typeof fields.code === 'string') return fields
    current = fields.cause
  }
  return undefined
}

/**
 * true, якщо запит упав на unique-обмеженні (за потреби — саме на цьому).
 * @example if (isUniqueViolation(error, 'books_isbn_unique')) throw httpError(...)
 */
export function isUniqueViolation(error: unknown, constraint?: string): boolean {
  const pgError = findPgError(error)
  if (pgError?.code !== PG_UNIQUE_VIOLATION) return false
  return constraint === undefined || pgError.constraint === constraint
}
