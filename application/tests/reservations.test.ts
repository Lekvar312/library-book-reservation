import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { addDays } from '../shared/utils/reservation-dates'
import {
  changeReservationStatus,
  createReservation,
  expireOverdueReservations,
  getBookCalendar,
  listBooksWithLoansOverdueFrom,
  maxFutureOccupancy,
  refreshAvailableCopies,
  ReservationError,
  type ReservationErrorCode,
} from '../server/utils/reservations'
import {
  createBook,
  createTestDb,
  createUser,
  getAvailableCopies,
  resetDatabase,
  setSetting,
} from './helpers/db'

// NFR-19: бізнес-логіка резервувань на справжньому PostgreSQL — транзакції, блокування й обмеження БД.
// «Зараз» фіксоване: 14 грудня 2026, 12:00 за Києвом (UTC+2 взимку).

const NOW = new Date('2026-12-14T10:00:00Z')
const TODAY = '2026-12-14'
const MS_PER_DAY = 24 * 60 * 60 * 1000

/** Момент через days днів після NOW */
function later(days: number): Date {
  return new Date(NOW.getTime() + days * MS_PER_DAY)
}

const { db, close } = createTestDb()

beforeEach(() => resetDatabase(db))
afterAll(() => close())

async function expectReservationError(promise: Promise<unknown>, code: ReservationErrorCode) {
  await expect(promise).rejects.toSatisfy(error => error instanceof ReservationError && error.code === code)
}

/** Резервування на період: за замовчуванням тиждень від сьогодні */
function reserve(userId: number, bookId: number, startDate = TODAY, endDate = addDays(startDate, 6), now = NOW) {
  return createReservation(db, { userId, bookId, startDate, endDate }, now)
}

const staff = (id: number) => ({ id, scope: 'staff' as const })
const owner = (id: number) => ({ id, scope: 'owner' as const })

describe('createReservation', () => {
  it('створює резервування «Очікує» на період і зменшує вільні сьогодні (FR-16, FR-17)', async () => {
    const user = await createUser(db)
    const book = await createBook(db, 2)

    const change = await reserve(user.id, book.id, TODAY, '2026-12-20')

    expect(change.reservation).toMatchObject({
      status: 'pending',
      startDate: TODAY,
      endDate: '2026-12-20',
      book: { id: book.id },
      user: { id: user.id },
    })
    expect(change.previousStatus).toBeNull()
    expect(change.availableCopies).toBe(1)
    expect(await getAvailableCopies(db, book.id)).toBe(1)
  })

  it('резервування на майбутні дати не зменшує вільні сьогодні', async () => {
    const user = await createUser(db)
    const book = await createBook(db, 1)

    const change = await reserve(user.id, book.id, '2026-12-20', '2026-12-25')

    expect(change.availableCopies).toBe(1)
  })

  it('один примірник можна зарезервувати різним читачам на періоди, що не перетинаються', async () => {
    const [first, second] = [await createUser(db), await createUser(db)]
    const book = await createBook(db, 1)

    await reserve(first.id, book.id, TODAY, '2026-12-20')
    await expect(reserve(second.id, book.id, '2026-12-21', '2026-12-27')).resolves.toBeDefined()
  })

  it('не дає зарезервувати, якщо хоч один день періоду вже зайнятий', async () => {
    const [first, second] = [await createUser(db), await createUser(db)]
    const book = await createBook(db, 1)
    await reserve(first.id, book.id, '2026-12-18', '2026-12-20')

    await expectReservationError(reserve(second.id, book.id, '2026-12-20', '2026-12-24'), 'NO_COPIES')
    await expectReservationError(reserve(second.id, book.id, TODAY, '2026-12-31'), 'NO_COPIES')
  })

  it('рахує одночасну зайнятість, а не суму резервувань за період', async () => {
    const [a, b, c] = [await createUser(db), await createUser(db), await createUser(db)]
    const book = await createBook(db, 2)
    await reserve(a.id, book.id, TODAY, '2026-12-16')
    await reserve(b.id, book.id, '2026-12-20', '2026-12-22')

    // Перетинається з обома, але ніколи з двома одночасно: у кожен день зайнятий лише один примірник з двох
    await expect(reserve(c.id, book.id, TODAY, '2026-12-25')).resolves.toBeDefined()
  })

  it('останній примірник на ті самі дні отримує лише один з одночасних запитів (NFR-10)', async () => {
    const book = await createBook(db, 1)
    const users = await Promise.all(Array.from({ length: 5 }, () => createUser(db)))

    const results = await Promise.allSettled(users.map(user => reserve(user.id, book.id)))

    expect(results.filter(result => result.status === 'fulfilled')).toHaveLength(1)
    for (const result of results.filter(result => result.status === 'rejected')) {
      expect((result.reason as ReservationError).code).toBe('NO_COPIES')
    }
    expect(await getAvailableCopies(db, book.id)).toBe(0)
  })

  it.each([
    ['у минулому', addDays(TODAY, -1), TODAY, 'IN_PAST'],
    ['кінець раніше за початок', '2026-12-20', '2026-12-18', 'END_BEFORE_START'],
    ['довше за 30 днів', TODAY, addDays(TODAY, 30), 'TOO_LONG'],
    ['початок пізніше ніж за 60 днів', addDays(TODAY, 61), addDays(TODAY, 62), 'TOO_FAR'],
  ])('відхиляє період: %s', async (_label, startDate, endDate, periodError) => {
    const user = await createUser(db)
    const book = await createBook(db, 1)

    await expect(reserve(user.id, book.id, startDate, endDate)).rejects.toMatchObject({
      code: 'INVALID_PERIOD',
      details: { periodError },
    })
  })

  it('приймає крайні допустимі значення періоду', async () => {
    const [a, b] = [await createUser(db), await createUser(db)]
    const book = await createBook(db, 2)

    await expect(reserve(a.id, book.id, TODAY, addDays(TODAY, 29))).resolves.toBeDefined()
    await expect(reserve(b.id, book.id, addDays(TODAY, 60), addDays(TODAY, 60))).resolves.toBeDefined()
  })

  it('бере правила періоду з налаштувань', async () => {
    await setSetting(db, 'reservationMaxDays', 3)
    const user = await createUser(db)
    const book = await createBook(db, 1)

    await expectReservationError(reserve(user.id, book.id, TODAY, addDays(TODAY, 3)), 'INVALID_PERIOD')
  })

  it('не дає зарезервувати неіснуючу книгу', async () => {
    const user = await createUser(db)

    await expectReservationError(reserve(user.id, 999), 'BOOK_NOT_FOUND')
  })

  it('не дає зарезервувати ту саму книгу двічі, навіть на інші дні (FR-18)', async () => {
    const user = await createUser(db)
    const book = await createBook(db, 3)
    await reserve(user.id, book.id, TODAY, '2026-12-15')

    await expectReservationError(reserve(user.id, book.id, '2026-12-20', '2026-12-21'), 'ALREADY_RESERVED')
  })

  it('після скасування ту саму книгу можна зарезервувати знову', async () => {
    const user = await createUser(db)
    const book = await createBook(db, 1)
    const { reservation } = await reserve(user.id, book.id)
    await changeReservationStatus(db, reservation.id, 'cancelled', owner(user.id), NOW)

    const again = await reserve(user.id, book.id)

    expect(again.reservation.status).toBe('pending')
  })

  it('обмежує кількість активних резервувань, зокрема при одночасних запитах (FR-19)', async () => {
    await setSetting(db, 'reservationLimit', 2)
    const user = await createUser(db)
    const books = await Promise.all(Array.from({ length: 4 }, () => createBook(db, 1)))

    const results = await Promise.allSettled(books.map(book => reserve(user.id, book.id)))

    expect(results.filter(result => result.status === 'fulfilled')).toHaveLength(2)
    for (const result of results.filter(result => result.status === 'rejected')) {
      expect(result.reason).toMatchObject({ code: 'LIMIT_REACHED', details: { limit: 2 } })
    }
  })

  it('заблокований користувач не може резервувати (FR-33)', async () => {
    const user = await createUser(db, { isBlocked: true })
    const book = await createBook(db, 1)

    await expectReservationError(reserve(user.id, book.id), 'USER_BLOCKED')
    expect(await getAvailableCopies(db, book.id)).toBe(1)
  })
})

describe('getBookCalendar', () => {
  it('показує вільні примірники на кожен день від сьогодні до найпізнішого можливого', async () => {
    const user = await createUser(db)
    const book = await createBook(db, 2)
    await reserve(user.id, book.id, '2026-12-16', '2026-12-18')

    const calendar = await getBookCalendar(db, book.id, NOW)

    expect(calendar).toMatchObject({ bookId: book.id, totalCopies: 2, today: TODAY, maxDays: 30, maxAdvanceDays: 60 })
    // 60 днів наперед + найдовший період 30 днів
    expect(calendar.days).toHaveLength(90)
    expect(calendar.days[0]).toEqual({ date: TODAY, free: 2 })
    const free = Object.fromEntries(calendar.days.map(day => [day.date, day.free]))
    expect([free['2026-12-15'], free['2026-12-16'], free['2026-12-18'], free['2026-12-19']]).toEqual([2, 1, 1, 2])
  })

  it('скасоване резервування звільняє дні', async () => {
    const user = await createUser(db)
    const book = await createBook(db, 1)
    const { reservation } = await reserve(user.id, book.id, TODAY, '2026-12-15')
    await changeReservationStatus(db, reservation.id, 'cancelled', owner(user.id), NOW)

    const calendar = await getBookCalendar(db, book.id, NOW)

    expect(calendar.days.every(day => day.free === 1)).toBe(true)
  })
})

describe('changeReservationStatus', () => {
  async function reserved(startDate = TODAY, endDate = addDays(startDate, 6)) {
    const user = await createUser(db)
    const librarian = await createUser(db, { role: 'librarian' })
    const book = await createBook(db, 1)
    const { reservation } = await reserve(user.id, book.id, startDate, endDate)
    return { user, librarian, book, reservation }
  }

  it('підтвердження ставить термін «забрати до»: кілька днів від початку періоду (FR-23)', async () => {
    const { librarian, reservation } = await reserved('2026-12-19', '2026-12-28')

    const change = await changeReservationStatus(db, reservation.id, 'confirmed', staff(librarian.id), NOW)

    expect(change.reservation.status).toBe('confirmed')
    expect(change.previousStatus).toBe('pending')
    // 19 грудня + 3 дні → до опівночі 22 грудня за Києвом
    expect(change.reservation.expiresAt).toBe('2026-12-21T22:00:00.000Z')
  })

  it('термін «забрати до» не виходить за кінець періоду', async () => {
    const { librarian, reservation } = await reserved('2026-12-19', '2026-12-19')

    const change = await changeReservationStatus(db, reservation.id, 'confirmed', staff(librarian.id), NOW)

    expect(change.reservation.expiresAt).toBe('2026-12-19T22:00:00.000Z')
  })

  it('видати книгу можна лише з першого дня періоду', async () => {
    const { librarian, reservation } = await reserved('2026-12-19', '2026-12-28')
    await changeReservationStatus(db, reservation.id, 'confirmed', staff(librarian.id), NOW)

    await expect(changeReservationStatus(db, reservation.id, 'issued', staff(librarian.id), NOW))
      .rejects.toMatchObject({ code: 'NOT_STARTED', details: { startDate: '2026-12-19' } })
    await expect(changeReservationStatus(db, reservation.id, 'issued', staff(librarian.id), later(5)))
      .resolves.toMatchObject({ reservation: { status: 'issued', expiresAt: null } })
  })

  it('повний цикл: підтвердити → видати → повернути звільняє примірник (FR-24, FR-27)', async () => {
    const { librarian, book, reservation } = await reserved()

    await changeReservationStatus(db, reservation.id, 'confirmed', staff(librarian.id), NOW)
    await changeReservationStatus(db, reservation.id, 'issued', staff(librarian.id), NOW)
    expect(await getAvailableCopies(db, book.id)).toBe(0)

    const returned = await changeReservationStatus(db, reservation.id, 'returned', staff(librarian.id), NOW)
    expect(returned.availableCopies).toBe(1)
    expect(await getAvailableCopies(db, book.id)).toBe(1)
  })

  it('видана книга, термін якої не минув, займає примірник лише до кінця періоду', async () => {
    const { librarian, book, reservation } = await reserved(TODAY, '2026-12-16')
    await changeReservationStatus(db, reservation.id, 'confirmed', staff(librarian.id), NOW)
    await changeReservationStatus(db, reservation.id, 'issued', staff(librarian.id), NOW)

    const calendar = await getBookCalendar(db, book.id, NOW)

    expect(calendar.days.find(day => day.date === '2026-12-16')!.free).toBe(0)
    expect(calendar.days.find(day => day.date === '2026-12-17')!.free).toBe(1)
  })

  it('видана й не повернена вчасно книга займає примірник на всі дні до повернення', async () => {
    const { librarian, book, reservation } = await reserved(TODAY, '2026-12-16')
    await changeReservationStatus(db, reservation.id, 'confirmed', staff(librarian.id), NOW)
    await changeReservationStatus(db, reservation.id, 'issued', staff(librarian.id), NOW)

    const overdue = await getBookCalendar(db, book.id, later(5))
    expect(overdue.days[0]).toEqual({ date: '2026-12-19', free: 0 })
    expect(overdue.days.every(day => day.free === 0)).toBe(true)

    await changeReservationStatus(db, reservation.id, 'returned', staff(librarian.id), later(5))

    const afterReturn = await getBookCalendar(db, book.id, later(5))
    expect(afterReturn.days.every(day => day.free === 1)).toBe(true)
  })

  it('прострочену видану книгу не можна зарезервувати на майбутні дні, доки її не повернуть', async () => {
    const { librarian, book, reservation } = await reserved(TODAY, '2026-12-16')
    await changeReservationStatus(db, reservation.id, 'confirmed', staff(librarian.id), NOW)
    await changeReservationStatus(db, reservation.id, 'issued', staff(librarian.id), NOW)
    const other = await createUser(db)

    await expectReservationError(reserve(other.id, book.id, '2026-12-25', '2026-12-27', later(5)), 'NO_COPIES')

    await changeReservationStatus(db, reservation.id, 'returned', staff(librarian.id), later(5))
    await expect(reserve(other.id, book.id, '2026-12-25', '2026-12-27', later(5))).resolves.toBeDefined()
  })

  it('читач скасовує своє резервування, і примірник звільняється (FR-21, FR-24)', async () => {
    const { user, book, reservation } = await reserved()

    const change = await changeReservationStatus(db, reservation.id, 'cancelled', owner(user.id), NOW)

    expect(change.reservation.status).toBe('cancelled')
    expect(change.availableCopies).toBe(1)
    expect(await getAvailableCopies(db, book.id)).toBe(1)
  })

  it('читач не може скасувати видану книгу (FR-21)', async () => {
    const { user, librarian, reservation } = await reserved()
    await changeReservationStatus(db, reservation.id, 'confirmed', staff(librarian.id), NOW)
    await changeReservationStatus(db, reservation.id, 'issued', staff(librarian.id), NOW)

    await expectReservationError(
      changeReservationStatus(db, reservation.id, 'cancelled', owner(user.id), NOW),
      'INVALID_TRANSITION',
    )
  })

  it('читач може лише скасувати, а не підтвердити', async () => {
    const { user, reservation } = await reserved()

    await expectReservationError(
      changeReservationStatus(db, reservation.id, 'confirmed', owner(user.id), NOW),
      'INVALID_TRANSITION',
    )
  })

  it('чуже резервування для читача «не існує»', async () => {
    const { reservation } = await reserved()
    const stranger = await createUser(db)

    await expectReservationError(
      changeReservationStatus(db, reservation.id, 'cancelled', owner(stranger.id), NOW),
      'RESERVATION_NOT_FOUND',
    )
  })

  it('забороняє переходи поза діаграмою статусів', async () => {
    const { librarian, reservation } = await reserved()

    await expectReservationError(
      changeReservationStatus(db, reservation.id, 'issued', staff(librarian.id), NOW),
      'INVALID_TRANSITION',
    )
  })

  it('з двох одночасних скасувань проходить одне', async () => {
    const { user, librarian, book, reservation } = await reserved()

    const results = await Promise.allSettled([
      changeReservationStatus(db, reservation.id, 'cancelled', owner(user.id), NOW),
      changeReservationStatus(db, reservation.id, 'cancelled', staff(librarian.id), NOW),
    ])

    expect(results.filter(result => result.status === 'fulfilled')).toHaveLength(1)
    expect(await getAvailableCopies(db, book.id)).toBe(1)
  })

  it('скасування одночасно з новим резервуванням дає правильні вільні сьогодні', async () => {
    for (let attempt = 0; attempt < 10; attempt++) {
      const [first, second] = [await createUser(db), await createUser(db)]
      const book = await createBook(db, 2)
      const { reservation } = await reserve(first.id, book.id)

      await Promise.all([
        changeReservationStatus(db, reservation.id, 'cancelled', owner(first.id), NOW),
        reserve(second.id, book.id),
      ])

      // Скасоване звільнило примірник, нове зайняло: з двох вільний один
      expect(await getAvailableCopies(db, book.id)).toBe(1)
    }
  })
})

describe('expireOverdueReservations', () => {
  it('прострочує підтверджене резервування, яке не забрали до терміну (FR-23)', async () => {
    const librarian = await createUser(db, { role: 'librarian' })
    const [overdue, onTime] = [await createUser(db), await createUser(db)]
    const book = await createBook(db, 2)
    const late = (await reserve(overdue.id, book.id, TODAY, '2026-12-24')).reservation
    const fresh = (await reserve(onTime.id, book.id, '2026-12-20', '2026-12-24')).reservation
    await changeReservationStatus(db, late.id, 'confirmed', staff(librarian.id), NOW)
    await changeReservationStatus(db, fresh.id, 'confirmed', staff(librarian.id), NOW)

    // Термін першого — до опівночі 17 грудня; 18 грудня він прострочений, а другий ще чекає
    const changes = await expireOverdueReservations(db, later(4))

    expect(changes).toHaveLength(1)
    expect(changes[0]).toMatchObject({
      reservation: { id: late.id, status: 'expired' },
      previousStatus: 'confirmed',
      availableCopies: 2,
    })
    expect(await expireOverdueReservations(db, later(4))).toHaveLength(0)
  })

  it('прострочує непідтверджене резервування, період якого минув', async () => {
    const user = await createUser(db)
    const book = await createBook(db, 1)
    const { reservation } = await reserve(user.id, book.id, TODAY, '2026-12-15')

    expect(await expireOverdueReservations(db, later(1))).toHaveLength(0)
    const changes = await expireOverdueReservations(db, later(2))

    expect(changes).toMatchObject([{ reservation: { id: reservation.id, status: 'expired' }, previousStatus: 'pending' }])
  })
})

describe('вільні примірники з часом', () => {
  it('refreshAvailableCopies оновлює вільні сьогодні, коли починається період', async () => {
    const user = await createUser(db)
    const book = await createBook(db, 1)
    await reserve(user.id, book.id, '2026-12-15', '2026-12-16')

    expect(await refreshAvailableCopies(db, NOW)).toEqual([])
    expect(await refreshAvailableCopies(db, later(1))).toEqual([{ bookId: book.id, availableCopies: 0 }])
    expect(await refreshAvailableCopies(db, later(3))).toEqual([{ bookId: book.id, availableCopies: 1 }])
  })

  it('maxFutureOccupancy — найбільше одночасно зайнятих примірників від сьогодні (FR-14)', async () => {
    const [a, b, c] = [await createUser(db), await createUser(db), await createUser(db)]
    const book = await createBook(db, 3)
    await reserve(a.id, book.id, TODAY, '2026-12-15')
    await reserve(b.id, book.id, '2026-12-20', '2026-12-25')
    await reserve(c.id, book.id, '2026-12-22', '2026-12-23')

    expect(await maxFutureOccupancy(db, book.id, NOW)).toBe(2)
  })

  it('прострочена видача може зайняти більше примірників, ніж є: тому адмін перевіряє лише зменшення кількості', async () => {
    const [reader, other] = [await createUser(db), await createUser(db)]
    const librarian = await createUser(db, { role: 'librarian' })
    const book = await createBook(db, 1)
    const { reservation } = await reserve(reader.id, book.id, TODAY, '2026-12-16')
    await changeReservationStatus(db, reservation.id, 'confirmed', staff(librarian.id), NOW)
    await changeReservationStatus(db, reservation.id, 'issued', staff(librarian.id), NOW)
    // Поки видача не прострочена, майбутні дні вільні
    await reserve(other.id, book.id, '2026-12-18', '2026-12-20', NOW)

    expect(await maxFutureOccupancy(db, book.id, later(3))).toBe(2)
  })
})

describe('listBooksWithLoansOverdueFrom', () => {
  async function issued(endDate: string) {
    const user = await createUser(db)
    const librarian = await createUser(db, { role: 'librarian' })
    const book = await createBook(db, 1)
    const { reservation } = await reserve(user.id, book.id, TODAY, endDate)
    await changeReservationStatus(db, reservation.id, 'confirmed', staff(librarian.id), NOW)
    await changeReservationStatus(db, reservation.id, 'issued', staff(librarian.id), NOW)
    return { librarian, book, reservation }
  }

  it('повертає книги, видача яких стала простроченою саме цього дня', async () => {
    const { book } = await issued('2026-12-16')

    expect(await listBooksWithLoansOverdueFrom(db, '2026-12-16')).toEqual([])
    expect(await listBooksWithLoansOverdueFrom(db, '2026-12-17')).toEqual([{ bookId: book.id, availableCopies: 0 }])
    expect(await listBooksWithLoansOverdueFrom(db, '2026-12-18')).toEqual([])
  })

  it('не повертає книгу, яку вже повернули', async () => {
    const { librarian, reservation } = await issued('2026-12-16')
    await changeReservationStatus(db, reservation.id, 'returned', staff(librarian.id), later(2))

    expect(await listBooksWithLoansOverdueFrom(db, '2026-12-17')).toEqual([])
  })
})
