/**
 * Наповнення БД тестовими даними. Ідемпотентно: повторний запуск нічого не дублює.
 *   npm run db:seed
 */
import { drizzle } from 'drizzle-orm/node-postgres'
import pg from 'pg'
import { hashUserPassword } from '../utils/password'
import * as schema from './schema'
import { seedBooks } from './seed-data'

try {
  process.loadEnvFile()
}
catch {
  // .env відсутній — змінні мають прийти з оточення (Docker)
}

const url = process.env.NUXT_DATABASE_URL
if (!url) {
  throw new Error('NUXT_DATABASE_URL не задано (див. .env.example)')
}

/** ISBN-13 з префіксом 978-617 (Україна) і правильною контрольною цифрою. */
function makeIsbn(n: number): string {
  const body = `978617${String(100000 + n).padStart(6, '0')}`
  const sum = [...body].reduce((acc, d, i) => acc + Number(d) * (i % 2 === 0 ? 1 : 3), 0)
  const checkDigit = (10 - (sum % 10)) % 10
  return body + checkDigit
}

async function main() {
  const pool = new pg.Pool({ connectionString: url })
  const db = drizzle(pool, { schema })

  // Службові акаунти: ролями керуватиме адмін лише в ітерації 3
  const staff = [
    {
      name: 'Бібліотекар',
      email: process.env.SEED_LIBRARIAN_EMAIL || 'librarian@library.local',
      password: process.env.SEED_LIBRARIAN_PASSWORD || 'librarian123',
      role: 'librarian' as const,
    },
    {
      name: 'Адміністратор',
      email: process.env.SEED_ADMIN_EMAIL || 'admin@library.local',
      password: process.env.SEED_ADMIN_PASSWORD || 'admin12345',
      role: 'admin' as const,
    },
  ]

  for (const { password, ...user } of staff) {
    const inserted = await db
      .insert(schema.users)
      .values({ ...user, passwordHash: await hashUserPassword(password) })
      .onConflictDoNothing({ target: schema.users.email })
      .returning({ id: schema.users.id })
    console.log(`${inserted.length ? '+' : '='} ${user.role}: ${user.email}`)
  }

  const insertedBooks = await db
    .insert(schema.books)
    .values(
      seedBooks.map(({ copies, taken = 0, ...book }, i) => ({
        ...book,
        isbn: makeIsbn(i + 1),
        totalCopies: copies,
        availableCopies: copies - taken,
      })),
    )
    .onConflictDoNothing({ target: schema.books.isbn })
    .returning({ id: schema.books.id })
  console.log(`+ книг додано: ${insertedBooks.length} (усього в сіді: ${seedBooks.length})`)

  await db
    .insert(schema.settings)
    .values(Object.entries(schema.DEFAULT_SETTINGS).map(([key, value]) => ({ key, value })))
    .onConflictDoNothing({ target: schema.settings.key })

  await pool.end()
  console.log('Сідування завершено')
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
