import { sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/node-postgres'
import pg from 'pg'
import * as schema from '../../server/db/schema'
import { getTestDatabaseUrl } from './test-database-url'

// Підключення до тестової бази й фабрики даних для тестів.

/** Пул більший за кількість паралельних транзакцій у тестах на гонки. */
const POOL_SIZE = 20

export function createTestDb() {
  const pool = new pg.Pool({ connectionString: getTestDatabaseUrl(), max: POOL_SIZE })
  const db = drizzle(pool, { schema })
  return { db, close: () => pool.end() }
}

export type TestDb = ReturnType<typeof createTestDb>['db']

export async function resetDatabase(db: TestDb): Promise<void> {
  await db.execute(sql`TRUNCATE reservations, books, users, settings RESTART IDENTITY CASCADE`)
}

let userCounter = 0

export async function createUser(db: TestDb, overrides: Partial<typeof schema.users.$inferInsert> = {}) {
  userCounter += 1
  const [user] = await db
    .insert(schema.users)
    .values({ name: `Читач ${userCounter}`, email: `reader${userCounter}@test.local`, passwordHash: 'x', ...overrides })
    .returning()
  return user!
}

export async function createBook(db: TestDb, copies: number) {
  const [book] = await db
    .insert(schema.books)
    .values({ title: 'Тестова книга', author: 'Автор', totalCopies: copies, availableCopies: copies })
    .returning()
  return book!
}

export async function getAvailableCopies(db: TestDb, bookId: number): Promise<number> {
  const book = await db.query.books.findFirst({ where: (books, { eq }) => eq(books.id, bookId) })
  return book!.availableCopies
}

export async function setSetting(db: TestDb, key: keyof typeof schema.DEFAULT_SETTINGS, value: number) {
  await db.insert(schema.settings).values({ key, value }).onConflictDoUpdate({ target: schema.settings.key, set: { value } })
}
