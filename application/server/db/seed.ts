/**
 * Наповнення БД тестовими даними. Ідемпотентно: повторний запуск нічого не дублює.
 *   npm run db:seed
 *
 * Скрипт запускається через tsx поза Nuxt, тому всі імпорти явні (без автоімпорту й #shared).
 */
import { sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/node-postgres'
import pg from 'pg'
import { newPasswordSchema } from '../../shared/utils/auth-schemas'
import { ROLE, ROLE_LABELS, type UserRole } from '../../shared/utils/roles'
import { hashUserPassword } from '../utils/password'
import { loadDatabaseUrl, requireEnv } from './env'
import * as schema from './schema'
import { seedBooks } from './seed-data'

/** ISBN-13 українських видавництв починається з 978-617. */
const ISBN_UA_PREFIX = '978617'
/** Довжина номера видання після префікса (разом 12 цифр без контрольної). */
const ISBN_SEQUENCE_DIGITS = 6
/** Зсув номерів, щоб тестові ISBN не починалися з нулів. */
const ISBN_SEQUENCE_OFFSET = 100_000
/** ISBN-13: цифри на парних позиціях множаться на 1, на непарних — на 3. */
const ISBN_DIGIT_WEIGHTS = [1, 3] as const
const ISBN_CHECK_MODULUS = 10

/** ISBN-13 з префіксом 978-617 (Україна) і правильною контрольною цифрою. */
function makeIsbn(sequenceNumber: number): string {
  const sequence = String(ISBN_SEQUENCE_OFFSET + sequenceNumber).padStart(ISBN_SEQUENCE_DIGITS, '0')
  const body = `${ISBN_UA_PREFIX}${sequence}`
  const weightedSum = [...body].reduce(
    (sum, digit, index) => sum + Number(digit) * ISBN_DIGIT_WEIGHTS[index % ISBN_DIGIT_WEIGHTS.length]!,
    0,
  )
  const checkDigit = (ISBN_CHECK_MODULUS - (weightedSum % ISBN_CHECK_MODULUS)) % ISBN_CHECK_MODULUS
  return `${body}${checkDigit}`
}

interface StaffAccount {
  role: UserRole
  emailEnv: string
  passwordEnv: string
}

// Службові акаунти: ролями керуватиме адмін лише в ітерації 3.
// Облікові дані лише зі змінних оточення: вбудованих паролів за замовчуванням немає.
const STAFF_ACCOUNTS: StaffAccount[] = [
  { role: ROLE.LIBRARIAN, emailEnv: 'SEED_LIBRARIAN_EMAIL', passwordEnv: 'SEED_LIBRARIAN_PASSWORD' },
  { role: ROLE.ADMIN, emailEnv: 'SEED_ADMIN_EMAIL', passwordEnv: 'SEED_ADMIN_PASSWORD' },
]

function readStaffPassword(envName: string): string {
  const parsed = newPasswordSchema.safeParse(requireEnv(envName))
  if (!parsed.success) {
    throw new Error(`${envName}: ${parsed.error.issues[0]?.message}`)
  }
  return parsed.data
}

/** Читає й перевіряє облікові дані всіх службових акаунтів до будь-яких змін у БД. */
function readStaffUsers() {
  return STAFF_ACCOUNTS.map(account => ({
    name: ROLE_LABELS[account.role],
    email: requireEnv(account.emailEnv).trim().toLowerCase(),
    role: account.role,
    password: readStaffPassword(account.passwordEnv),
  }))
}

async function main() {
  // loadDatabaseUrl() також читає .env, тому йде першим
  const databaseUrl = loadDatabaseUrl()
  const staffUsers = readStaffUsers()
  const pool = new pg.Pool({ connectionString: databaseUrl })
  const db = drizzle(pool, { schema })

  // Для службових акаунтів джерело істини — .env: якщо акаунт уже є,
  // оновлюємо пароль, ім'я та роль і знімаємо блокування.
  for (const { password, ...user } of staffUsers) {
    const passwordHash = await hashUserPassword(password)
    const [row] = await db
      .insert(schema.users)
      .values({ ...user, passwordHash })
      .onConflictDoUpdate({
        target: schema.users.email,
        set: { name: user.name, role: user.role, passwordHash, isBlocked: false },
      })
      // xmax = 0 лише для щойно вставленого рядка (не оновленого)
      .returning({ inserted: sql<boolean>`(xmax = 0)` })
    console.log(`${row?.inserted ? '+ створено' : '~ оновлено'} ${user.role}: ${user.email}`)
  }

  const insertedBooks = await db
    .insert(schema.books)
    .values(
      seedBooks.map(({ copies, taken = 0, ...book }, index) => ({
        ...book,
        isbn: makeIsbn(index + 1),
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
