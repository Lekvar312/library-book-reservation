import { sql } from 'drizzle-orm'
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core'

export const userRole = pgEnum('user_role', ['user', 'librarian', 'admin'])

/**
 * Статуси резервування (FR-22):
 * pending — Очікує, confirmed — Підтверджено, issued — Видано,
 * returned — Повернено, cancelled — Скасовано, expired — Прострочено.
 */
export const reservationStatus = pgEnum('reservation_status', [
  'pending',
  'confirmed',
  'issued',
  'returned',
  'cancelled',
  'expired',
])

const timestamps = {
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  role: userRole('role').notNull().default('user'),
  isBlocked: boolean('is_blocked').notNull().default(false),
  ...timestamps,
})

export const books = pgTable(
  'books',
  {
    id: serial('id').primaryKey(),
    title: text('title').notNull(),
    author: text('author').notNull(),
    genre: text('genre'),
    year: integer('year'),
    isbn: text('isbn').unique(),
    description: text('description'),
    coverUrl: text('cover_url'),
    totalCopies: integer('total_copies').notNull().default(1),
    availableCopies: integer('available_copies').notNull().default(1),
    ...timestamps,
  },
  t => [
    index('books_title_idx').on(t.title),
    index('books_author_idx').on(t.author),
    index('books_genre_idx').on(t.genre),
    index('books_year_idx').on(t.year),
    check('books_total_copies_check', sql`${t.totalCopies} >= 0`),
    check(
      'books_available_copies_check',
      sql`${t.availableCopies} >= 0 AND ${t.availableCopies} <= ${t.totalCopies}`,
    ),
  ],
)

export const reservations = pgTable(
  'reservations',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    bookId: integer('book_id')
      .notNull()
      .references(() => books.id, { onDelete: 'restrict' }),
    status: reservationStatus('status').notNull().default('pending'),
    ...timestamps,
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    /** Крайній термін, щоб забрати підтверджену книгу (FR-23) */
    expiresAt: timestamp('expires_at', { withTimezone: true }),
  },
  t => [
    index('reservations_user_idx').on(t.userId),
    index('reservations_book_idx').on(t.bookId),
    index('reservations_status_idx').on(t.status),
    // FR-18: не більше одного активного резервування однієї книги на користувача
    uniqueIndex('reservations_active_user_book_uniq')
      .on(t.userId, t.bookId)
      .where(sql`${t.status} IN ('pending', 'confirmed', 'issued')`),
  ],
)

/** Параметри системи (FR-34): ключ → значення */
export const settings = pgTable('settings', {
  key: text('key').primaryKey(),
  value: jsonb('value').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
})

export const DEFAULT_SETTINGS = {
  /** FR-19: ліміт активних резервувань на користувача */
  reservationLimit: 5,
  /** FR-23: скільки днів підтверджене резервування чекає на видачу */
  reservationTermDays: 3,
} as const

export type User = typeof users.$inferSelect
export type Book = typeof books.$inferSelect
export type NewBook = typeof books.$inferInsert
export type Reservation = typeof reservations.$inferSelect
export type UserRole = (typeof userRole.enumValues)[number]
export type ReservationStatus = (typeof reservationStatus.enumValues)[number]
