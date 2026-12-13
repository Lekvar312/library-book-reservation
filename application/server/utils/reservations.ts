import { and, count, desc, eq, ilike, inArray, lt, or, sql, type SQL } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
// Явні відносні імпорти (а не автоімпорти Nitro): сервіс викликають і тести поза Nuxt
import {
  addDays,
  checkReservationPeriod,
  LIBRARY_TIME_ZONE,
  libraryToday,
  type IsoDate,
  type PeriodErrorCode,
  type ReservationPeriodRules,
} from '../../shared/utils/reservation-dates'
import {
  ACTIVE_RESERVATION_STATUSES,
  canTransition,
  isUserCancellableStatus,
  type ReservationStatus,
} from '../../shared/utils/reservation-status'
import type {
  BookCalendar,
  CreateReservationInput,
  ReservationDto,
  StaffReservationListQuery,
} from '../../shared/utils/reservations'
import { pageOffset } from '../../shared/utils/pagination'
import type * as schema from '../db/schema'
import { books, DEFAULT_SETTINGS, RESERVATIONS_ACTIVE_USER_BOOK_UNIQUE, reservations, settings, users } from '../db/schema'
import { isUniqueViolation } from './db-errors'
import { containsPattern } from './search'

// Бізнес-логіка резервувань (FR-16 – FR-28, NFR-10).
// Читач бронює книгу на період — цілі дні «з … по …» включно. Резервування займає примірник у кожен день
// свого періоду, поки воно активне (очікує, підтверджене, видане); видана й не повернена книга займає його
// і після кінця періоду. Примірник вільний на дату, якщо таких резервувань менше, ніж примірників.
// books.available_copies — кількість вільних сьогодні: її бачить каталог (фільтр «у наявності», картки).
// Сервіс оновлює її після кожної зміни, а раз на хвилину — для всіх книг (новий день, прострочення).
//
// Сервіс не знає про HTTP: помилки — ReservationError з кодом, а обробник API перекладає код у відповідь
// (server/utils/reservation-errors.ts). Кожна зміна — одна транзакція.

type Db = NodePgDatabase<typeof schema>
type Tx = Parameters<Parameters<Db['transaction']>[0]>[0]
type Executor = Db | Tx

/** Дата, пізніша за будь-яке резервування: «від сьогодні й надалі» */
const FAR_FUTURE: IsoDate = '9999-12-31'

export type ReservationErrorCode
  = | 'USER_BLOCKED'
    | 'BOOK_NOT_FOUND'
    | 'INVALID_PERIOD'
    | 'NO_COPIES'
    | 'ALREADY_RESERVED'
    | 'LIMIT_REACHED'
    | 'RESERVATION_NOT_FOUND'
    | 'INVALID_TRANSITION'
    | 'NOT_STARTED'

export interface ReservationErrorDetails {
  /** LIMIT_REACHED: ліміт резервувань */
  limit?: number
  /** INVALID_PERIOD: що не так із періодом і правила, з якими його порівнювали */
  periodError?: PeriodErrorCode
  rules?: ReservationPeriodRules
  /** NOT_STARTED: з якого дня можна видати книгу */
  startDate?: IsoDate
}

export class ReservationError extends Error {
  constructor(
    readonly code: ReservationErrorCode,
    readonly details: ReservationErrorDetails = {},
  ) {
    super(code)
    this.name = 'ReservationError'
  }
}

export type ReservationSettings = { [K in keyof typeof DEFAULT_SETTINGS]: number }

/** Результат зміни: що опублікувати через WebSocket після коміту транзакції. */
export interface ReservationChange {
  reservation: ReservationDto
  /** null — резервування щойно створено */
  previousStatus: ReservationStatus | null
  /** Скільки примірників книги вільно сьогодні після зміни */
  availableCopies: number
}

/** Хто змінює статус: читач — лише своє резервування і лише скасувати; персонал — за діаграмою статусів. */
export interface ReservationActor {
  id: number
  scope: 'owner' | 'staff'
}

function isPositiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0
}

/** Параметри з таблиці settings (FR-34). Відсутнє чи зіпсоване значення — значення за замовчуванням. */
export async function getReservationSettings(db: Executor): Promise<ReservationSettings> {
  const keys = Object.keys(DEFAULT_SETTINGS) as (keyof ReservationSettings)[]
  const rows = await db.select().from(settings).where(inArray(settings.key, keys))
  const stored = new Map(rows.map(row => [row.key, row.value]))

  return Object.fromEntries(keys.map((key) => {
    const value = stored.get(key)
    return [key, isPositiveInteger(value) ? value : DEFAULT_SETTINGS[key]]
  })) as ReservationSettings
}

function periodRules(config: ReservationSettings, today: IsoDate): ReservationPeriodRules {
  return { today, maxDays: config.reservationMaxDays, maxAdvanceDays: config.reservationMaxAdvanceDays }
}

// --- Зайнятість примірників за датами ---------------------------------------------------------

/** Активні статуси як SQL-літерали: значення з константи в коді, не з введення користувача */
const ACTIVE_STATUSES_SQL = sql.raw(ACTIVE_RESERVATION_STATUSES.map(status => `'${status}'`).join(', '))

/**
 * Умова «резервування r займає примірник у день day».
 * Видана книга, яку не повернули вчасно, займає примірник на всі дні до повернення: коли її повернуть, невідомо.
 */
function occupiesDay(day: SQL, today: IsoDate): SQL {
  return sql`r.status IN (${ACTIVE_STATUSES_SQL})
    AND r.start_date <= ${day}
    AND ${day} <= CASE WHEN r.status = 'issued' AND r.end_date < ${today}::date THEN ${FAR_FUTURE}::date ELSE r.end_date END`
}

/** Скільки примірників книги вільно сьогодні — вираз для UPDATE books. */
function freeTodaySql(totalCopies: SQL, today: IsoDate): SQL {
  return sql`GREATEST(${totalCopies} - (
    SELECT count(*) FROM reservations r WHERE r.book_id = ${books.id} AND ${occupiesDay(sql`${today}::date`, today)}
  )::int, 0)`
}

/**
 * Найбільша кількість примірників, зайнятих одночасно в будь-який день періоду [from, to].
 * Зайнятість зростає лише в дні, коли починаються резервування, тож досить перевірити перший день
 * і початки резервувань усередині періоду.
 */
async function maxOccupancy(db: Executor, bookId: number, from: IsoDate, to: IsoDate, today: IsoDate): Promise<number> {
  const result = await db.execute<{ max: number }>(sql`
    SELECT COALESCE(MAX(occupied), 0)::int AS max FROM (
      SELECT (
        SELECT count(*) FROM reservations r WHERE r.book_id = ${bookId} AND ${occupiesDay(sql`p.day`, today)}
      ) AS occupied
      FROM (
        SELECT ${from}::date AS day
        UNION
        SELECT r.start_date FROM reservations r
        WHERE r.book_id = ${bookId} AND r.status IN (${ACTIVE_STATUSES_SQL})
          AND r.start_date > ${from}::date AND r.start_date <= ${to}::date
      ) p
    ) x`)
  return result.rows[0]?.max ?? 0
}

/**
 * FR-14: менше примірників, ніж зайнято одночасно в будь-який день від сьогодні, книга мати не може.
 * Виклик — у транзакції з заблокованим рядком книги, щоб паралельне резервування не проскочило.
 */
export async function maxFutureOccupancy(db: Executor, bookId: number, now: Date = new Date()): Promise<number> {
  const today = libraryToday(now)
  return maxOccupancy(db, bookId, today, FAR_FUTURE, today)
}

/** Вираз для books.available_copies у UPDATE книги з новою загальною кількістю (admin PUT). */
export function availableCopiesForTotal(totalCopies: number, now: Date = new Date()): SQL {
  return freeTodaySql(sql`${totalCopies}::int`, libraryToday(now))
}

/**
 * Перераховує books.available_copies (вільні сьогодні) для вказаних книг або для всіх.
 * Повертає лише книги, у яких значення змінилося.
 */
export async function refreshAvailableCopies(
  db: Executor,
  now: Date = new Date(),
  bookIds?: number[],
): Promise<{ bookId: number, availableCopies: number }[]> {
  if (bookIds?.length === 0) return []
  const byIds = bookIds ? inArray(books.id, bookIds) : undefined
  // Власна транзакція (у транзакції виклику — savepoint): блокування рядків тримається до UPDATE.
  return db.transaction(async (tx) => {
    // Спершу блокуємо рядки книг окремим запитом. Інакше UPDATE, дочекавшись блокування паралельної
    // транзакції, порахував би підзапит зі знімком, зробленим до її коміту (READ COMMITTED), і записав
    // застаріле значення. Новий запит після блокування бачить усі закомічені зміни.
    // Порядок за id — той самий у всіх, хто блокує кілька книг, тож взаємного блокування не буде.
    await tx.select({ id: books.id }).from(books).where(byIds).orderBy(books.id).for('update')
    const free = freeTodaySql(sql`${books.totalCopies}`, libraryToday(now))
    return tx
      .update(books)
      .set({ availableCopies: free })
      .where(and(byIds, sql`${books.availableCopies} <> ${free}`))
      .returning({ bookId: books.id, availableCopies: books.availableCopies })
  })
}

/**
 * Книги, видача яких стала простроченою в день day (кінець періоду — напередодні). З цього дня видача
 * займає примірник на всі майбутні дні, тож календарі книги змінюються, хоча вільні сьогодні — ні.
 */
export async function listBooksWithLoansOverdueFrom(
  db: Executor,
  day: IsoDate,
): Promise<{ bookId: number, availableCopies: number }[]> {
  return db
    .selectDistinct({ bookId: books.id, availableCopies: books.availableCopies })
    .from(reservations)
    .innerJoin(books, eq(reservations.bookId, books.id))
    .where(and(eq(reservations.status, 'issued'), eq(reservations.endDate, addDays(day, -1))))
    .orderBy(books.id)
}

/** Оновлює й повертає кількість вільних сьогодні примірників однієї книги. */
async function refreshBookAvailability(tx: Tx, bookId: number, now: Date): Promise<number> {
  await refreshAvailableCopies(tx, now, [bookId])
  const [book] = await tx.select({ availableCopies: books.availableCopies }).from(books).where(eq(books.id, bookId))
  if (!book) throw new ReservationError('BOOK_NOT_FOUND')
  return book.availableCopies
}

/**
 * Календар доступності книги: скільки примірників вільно в кожен день, який можна зарезервувати
 * (від сьогодні до найпізнішого початку + найдовший період).
 */
export async function getBookCalendar(db: Executor, bookId: number, now: Date = new Date()): Promise<BookCalendar> {
  const [book] = await db.select({ totalCopies: books.totalCopies }).from(books).where(eq(books.id, bookId))
  if (!book) throw new ReservationError('BOOK_NOT_FOUND')

  const today = libraryToday(now)
  const config = await getReservationSettings(db)
  const lastDay = addDays(today, config.reservationMaxAdvanceDays + config.reservationMaxDays - 1)

  const result = await db.execute<{ date: string, occupied: number }>(sql`
    SELECT to_char(d.day, 'YYYY-MM-DD') AS date, (
      SELECT count(*) FROM reservations r WHERE r.book_id = ${bookId} AND ${occupiesDay(sql`d.day`, today)}
    )::int AS occupied
    FROM (SELECT generate_series(${today}::date, ${lastDay}::date, interval '1 day')::date AS day) d
    ORDER BY d.day`)

  return {
    bookId,
    totalCopies: book.totalCopies,
    today,
    maxDays: config.reservationMaxDays,
    maxAdvanceDays: config.reservationMaxAdvanceDays,
    days: result.rows.map(row => ({ date: row.date, free: Math.max(book.totalCopies - row.occupied, 0) })),
  }
}

// --- Резервування -------------------------------------------------------------------------------

const reservationDtoColumns = {
  id: reservations.id,
  status: reservations.status,
  createdAt: reservations.createdAt,
  updatedAt: reservations.updatedAt,
  startDate: reservations.startDate,
  endDate: reservations.endDate,
  expiresAt: reservations.expiresAt,
  bookId: books.id,
  bookTitle: books.title,
  bookAuthor: books.author,
  bookCoverImage: books.coverImage,
  userId: users.id,
  userName: users.name,
  userEmail: users.email,
}

type ReservationRow = Awaited<ReturnType<typeof selectReservationRows>>[number]

function toReservationDto(row: ReservationRow): ReservationDto {
  return {
    id: row.id,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    startDate: row.startDate,
    endDate: row.endDate,
    expiresAt: row.expiresAt?.toISOString() ?? null,
    book: { id: row.bookId, title: row.bookTitle, author: row.bookAuthor, coverImage: row.bookCoverImage },
    user: { id: row.userId, name: row.userName, email: row.userEmail },
  }
}

function selectReservationRows(db: Executor) {
  return db
    .select(reservationDtoColumns)
    .from(reservations)
    .innerJoin(books, eq(reservations.bookId, books.id))
    .innerJoin(users, eq(reservations.userId, users.id))
}

async function loadReservationDtos(db: Executor, ids: number[]): Promise<ReservationDto[]> {
  if (ids.length === 0) return []
  const rows = await selectReservationRows(db).where(inArray(reservations.id, ids))
  return rows.map(toReservationDto)
}

async function loadReservationDto(db: Executor, id: number): Promise<ReservationDto> {
  const [dto] = await loadReservationDtos(db, [id])
  if (!dto) throw new ReservationError('RESERVATION_NOT_FOUND')
  return dto
}

/**
 * FR-16 – FR-19: резервування книги на період. Одна транзакція (NFR-10):
 * 1. рядок користувача блокується — паралельні запити одного читача виконуються по черзі й не обійдуть ліміт;
 * 2. перевіряються період (правила з налаштувань), повтор тієї ж книги (FR-18) і ліміт (FR-19);
 * 3. рядок книги блокується — резервування однієї книги виконуються по черзі, тож двоє не візьмуть
 *    останній вільний примірник на ті самі дні;
 * 4. якщо в будь-який день періоду всі примірники зайняті — відмова;
 * 5. вставка резервування. Частковий unique-індекс — друга лінія захисту від повтору.
 */
export async function createReservation(
  db: Db,
  { userId, bookId, startDate, endDate }: { userId: number } & CreateReservationInput,
  now: Date = new Date(),
): Promise<ReservationChange> {
  const today = libraryToday(now)

  return db.transaction(async (tx) => {
    const [user] = await tx
      .select({ isBlocked: users.isBlocked })
      .from(users)
      .where(eq(users.id, userId))
      .for('update')
    if (!user || user.isBlocked) throw new ReservationError('USER_BLOCKED')

    const config = await getReservationSettings(tx)
    const rules = periodRules(config, today)
    const periodError = checkReservationPeriod({ startDate, endDate }, rules)
    if (periodError) throw new ReservationError('INVALID_PERIOD', { periodError, rules })

    const active = await tx
      .select({ bookId: reservations.bookId })
      .from(reservations)
      .where(and(eq(reservations.userId, userId), inArray(reservations.status, [...ACTIVE_RESERVATION_STATUSES])))
    if (active.some(row => row.bookId === bookId)) throw new ReservationError('ALREADY_RESERVED')
    if (active.length >= config.reservationLimit) {
      throw new ReservationError('LIMIT_REACHED', { limit: config.reservationLimit })
    }

    const [book] = await tx
      .select({ totalCopies: books.totalCopies })
      .from(books)
      .where(eq(books.id, bookId))
      .for('update')
    if (!book) throw new ReservationError('BOOK_NOT_FOUND')

    const occupied = await maxOccupancy(tx, bookId, startDate, endDate, today)
    if (occupied >= book.totalCopies) throw new ReservationError('NO_COPIES')

    const [inserted] = await tx
      .insert(reservations)
      .values({ userId, bookId, startDate, endDate })
      .returning({ id: reservations.id })
      .catch((error: unknown) => {
        if (isUniqueViolation(error, RESERVATIONS_ACTIVE_USER_BOOK_UNIQUE)) {
          throw new ReservationError('ALREADY_RESERVED')
        }
        throw error
      })

    return {
      reservation: await loadReservationDto(tx, inserted!.id),
      previousStatus: null,
      availableCopies: await refreshBookAvailability(tx, bookId, now),
    }
  })
}

/**
 * FR-21, FR-24, FR-26, FR-27: зміна статусу за діаграмою переходів.
 * Читач може лише скасувати власне резервування, поки книгу не видано. Чуже резервування для читача
 * «не існує» (404), щоб не розкривати, які id зайняті.
 * Підтвердження ставить термін, до якого книгу треба забрати (FR-23): кілька днів від початку періоду
 * (або від сьогодні, якщо період уже почався), але не пізніше за кінець періоду.
 * Видати книгу можна з першого дня періоду. Скасування й повернення звільняють примірник.
 */
export async function changeReservationStatus(
  db: Db,
  reservationId: number,
  to: ReservationStatus,
  actor: ReservationActor,
  now: Date = new Date(),
): Promise<ReservationChange> {
  const today = libraryToday(now)

  return db.transaction(async (tx) => {
    const [current] = await tx
      .select({
        status: reservations.status,
        userId: reservations.userId,
        bookId: reservations.bookId,
        startDate: reservations.startDate,
      })
      .from(reservations)
      .where(eq(reservations.id, reservationId))
      .for('update')

    if (!current || (actor.scope === 'owner' && current.userId !== actor.id)) {
      throw new ReservationError('RESERVATION_NOT_FOUND')
    }

    const isAllowedForActor = actor.scope === 'staff'
      || (to === 'cancelled' && isUserCancellableStatus(current.status))
    if (!isAllowedForActor || !canTransition(current.status, to)) {
      throw new ReservationError('INVALID_TRANSITION')
    }
    if (to === 'issued' && today < current.startDate) {
      throw new ReservationError('NOT_STARTED', { startDate: current.startDate })
    }

    let expiresAt: SQL | null | undefined
    if (to === 'confirmed') {
      const { reservationTermDays } = await getReservationSettings(tx)
      // Опівночі (час бібліотеки) дня, після якого незабране резервування прострочується
      expiresAt = sql`(LEAST(
        GREATEST(${reservations.startDate}, ${today}::date) + ${reservationTermDays}::int,
        ${reservations.endDate} + 1
      )::timestamp AT TIME ZONE ${LIBRARY_TIME_ZONE})`
    }
    else if (to === 'issued') {
      // Книга в читача: термін «забрати до» більше не діє
      expiresAt = null
    }

    await tx
      .update(reservations)
      .set({ status: to, ...(expiresAt !== undefined && { expiresAt }) })
      .where(eq(reservations.id, reservationId))

    return {
      reservation: await loadReservationDto(tx, reservationId),
      previousStatus: current.status,
      availableCopies: await refreshBookAvailability(tx, current.bookId, now),
    }
  })
}

/**
 * FR-23: прострочення.
 * - підтверджене резервування, яке не забрали до терміну;
 * - непідтверджене резервування, період якого вже минув.
 * UPDATE ... WHERE status = ... безпечний поруч зі зміною статусу бібліотекарем: PostgreSQL дочекається
 * її коміту й перевірить умову ще раз, тож видану книгу не буде прострочено.
 */
export async function expireOverdueReservations(db: Db, now: Date = new Date()): Promise<ReservationChange[]> {
  const today = libraryToday(now)

  return db.transaction(async (tx) => {
    const notPickedUp = await tx
      .update(reservations)
      .set({ status: 'expired' })
      .where(and(eq(reservations.status, 'confirmed'), lt(reservations.expiresAt, now)))
      .returning({ id: reservations.id, bookId: reservations.bookId })
    const neverConfirmed = await tx
      .update(reservations)
      .set({ status: 'expired' })
      .where(and(eq(reservations.status, 'pending'), lt(reservations.endDate, today)))
      .returning({ id: reservations.id, bookId: reservations.bookId })

    const expired = [
      ...notPickedUp.map(row => ({ ...row, previousStatus: 'confirmed' as const })),
      ...neverConfirmed.map(row => ({ ...row, previousStatus: 'pending' as const })),
    ]
    if (expired.length === 0) return []

    const bookIds = [...new Set(expired.map(row => row.bookId))]
    await refreshAvailableCopies(tx, now, bookIds)
    const availability = new Map(
      (await tx.select({ id: books.id, availableCopies: books.availableCopies }).from(books).where(inArray(books.id, bookIds)))
        .map(book => [book.id, book.availableCopies]),
    )

    const dtos = new Map((await loadReservationDtos(tx, expired.map(row => row.id))).map(dto => [dto.id, dto]))
    return expired.map(row => ({
      reservation: dtos.get(row.id)!,
      previousStatus: row.previousStatus,
      availableCopies: availability.get(row.bookId) ?? 0,
    }))
  })
}

/** FR-20: резервування користувача, нові першими. */
export async function listUserReservations(
  db: Executor,
  userId: number,
  status?: ReservationStatus,
): Promise<ReservationDto[]> {
  const rows = await selectReservationRows(db)
    .where(and(eq(reservations.userId, userId), status ? eq(reservations.status, status) : undefined))
    .orderBy(desc(reservations.createdAt), desc(reservations.id))
  return rows.map(toReservationDto)
}

/** FR-25: усі резервування для бібліотекаря — фільтри за статусом і книгою, пошук за читачем і назвою книги. */
export async function listStaffReservations(db: Executor, query: StaffReservationListQuery) {
  const conditions: (SQL | undefined)[] = [
    query.status ? eq(reservations.status, query.status) : undefined,
    query.bookId ? eq(reservations.bookId, query.bookId) : undefined,
  ]
  if (query.q) {
    const pattern = containsPattern(query.q)
    conditions.push(or(ilike(users.name, pattern), ilike(users.email, pattern), ilike(books.title, pattern)))
  }
  const where = and(...conditions)

  const [rows, [totals]] = await Promise.all([
    selectReservationRows(db)
      .where(where)
      .orderBy(desc(reservations.createdAt), desc(reservations.id))
      .limit(query.pageSize)
      .offset(pageOffset(query)),
    db
      .select({ total: count() })
      .from(reservations)
      .innerJoin(books, eq(reservations.bookId, books.id))
      .innerJoin(users, eq(reservations.userId, users.id))
      .where(where),
  ])

  return {
    items: rows.map(toReservationDto),
    total: totals?.total ?? 0,
    page: query.page,
    pageSize: query.pageSize,
  }
}
