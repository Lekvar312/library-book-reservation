import { sql } from 'drizzle-orm'
import {
  boolean,
  check,
  date,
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
// Відносні шляхи, а не #shared: схему також завантажують drizzle-kit і tsx (seed)
import {
  ACTIVE_RESERVATION_STATUSES,
  INITIAL_RESERVATION_STATUS,
  RESERVATION_STATUSES,
  type ReservationStatus,
} from '../../shared/utils/reservation-status'
import { ROLE, USER_ROLES, type UserRole } from '../../shared/utils/roles'

export const userRole = pgEnum('user_role', USER_ROLES)

/** Статуси резервування (FR-22), опис — у shared/utils/reservation-status.ts */
export const reservationStatus = pgEnum('reservation_status', RESERVATION_STATUSES)

/** Скільки примірників має нова книга, якщо не вказано інше. */
const DEFAULT_BOOK_COPIES = 1

/**
 * Список активних статусів як SQL-літерали для умови часткового індексу: ('pending', 'confirmed', 'issued').
 * sql.raw тут безпечний — значення беруться з константи в коді, а не з введення користувача.
 */
const activeStatusesSqlList = sql.raw(ACTIVE_RESERVATION_STATUSES.map(status => `'${status}'`).join(', '))

/** Ім'я unique-обмеження ISBN: за ним API розпізнає дубль і відповідає 409. */
export const BOOKS_ISBN_UNIQUE = 'books_isbn_unique'

/** Ім'я часткового unique-індексу FR-18: за ним сервіс розпізнає повторне резервування тієї ж книги. */
export const RESERVATIONS_ACTIVE_USER_BOOK_UNIQUE = 'reservations_active_user_book_uniq'

const timestamps = {
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  role: userRole('role').notNull().default(ROLE.USER),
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
    isbn: text('isbn').unique(BOOKS_ISBN_UNIQUE),
    description: text('description'),
    /** Анотація з самої книги — окремо від опису бібліотеки. Абзаци розділені переносом рядка */
    annotation: text('annotation'),
    /** Ім'я файлу фото обкладинки в каталозі завантажень (див. server/utils/covers.ts) */
    coverImage: text('cover_image'),
    totalCopies: integer('total_copies').notNull().default(DEFAULT_BOOK_COPIES),
    availableCopies: integer('available_copies').notNull().default(DEFAULT_BOOK_COPIES),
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
    status: reservationStatus('status').notNull().default(INITIAL_RESERVATION_STATUS),
    ...timestamps,
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    /** Перший день періоду користування (цілі дні, час бібліотеки) */
    startDate: date('start_date', { mode: 'string' }).notNull(),
    /** Останній день періоду, включно */
    endDate: date('end_date', { mode: 'string' }).notNull(),
    /** Крайній термін, щоб забрати підтверджену книгу (FR-23) */
    expiresAt: timestamp('expires_at', { withTimezone: true }),
  },
  t => [
    check('reservations_period_check', sql`${t.endDate} >= ${t.startDate}`),
    // Перевірка вільних примірників на період: активні резервування книги за датами
    index('reservations_book_period_idx').on(t.bookId, t.startDate, t.endDate),
    index('reservations_user_idx').on(t.userId),
    index('reservations_book_idx').on(t.bookId),
    index('reservations_status_idx').on(t.status),
    // FR-18: не більше одного активного резервування однієї книги на користувача
    uniqueIndex(RESERVATIONS_ACTIVE_USER_BOOK_UNIQUE)
      .on(t.userId, t.bookId)
      .where(sql`${t.status} IN (${activeStatusesSqlList})`),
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
  /** FR-23: скільки днів від початку періоду підтверджене резервування чекає на видачу */
  reservationTermDays: 3,
  /** Найдовший період резервування, днів */
  reservationMaxDays: 30,
  /** Найпізніший початок періоду — за стільки днів від сьогодні */
  reservationMaxAdvanceDays: 60,
} as const

export type User = typeof users.$inferSelect
export type Book = typeof books.$inferSelect
export type NewBook = typeof books.$inferInsert
export type Reservation = typeof reservations.$inferSelect
export type { ReservationStatus, UserRole }
