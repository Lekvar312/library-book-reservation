import { z } from 'zod'
import { listQuerySchema } from './pagination'
import { isoDateSchema, type IsoDate } from './reservation-dates'
import { RESERVATION_STATUSES, STAFF_SETTABLE_STATUSES, type ReservationStatus } from './reservation-status'

// Резервування (FR-16 – FR-28): типи відповідей API і схеми запитів, спільні для клієнта й сервера.

const INVALID_BOOK_MESSAGE = 'Невірний ідентифікатор книги'

/**
 * Створення резервування на період: POST /api/reservations { bookId, startDate, endDate }.
 * Дати — цілі дні YYYY-MM-DD, обидві включно. Правила періоду перевіряє сервіс (checkReservationPeriod)
 */
export const createReservationSchema = z.object({
  bookId: z
    .number({ error: INVALID_BOOK_MESSAGE })
    .int({ error: INVALID_BOOK_MESSAGE })
    .positive({ error: INVALID_BOOK_MESSAGE }),
  startDate: isoDateSchema,
  endDate: isoDateSchema,
})

export type CreateReservationInput = z.output<typeof createReservationSchema>

const status = z.enum(RESERVATION_STATUSES, { error: 'Невідомий статус резервування' })

/** «Мої резервування»: необов'язковий фільтр за статусом. */
export const myReservationsQuerySchema = z.object({
  status: status.optional(),
})

/** Список резервувань для бібліотекаря (FR-25): пагінація, пошук за читачем і книгою, фільтр за статусом. */
export const staffReservationListQuerySchema = listQuerySchema.extend({
  status: status.optional(),
  bookId: z.coerce.number({ error: INVALID_BOOK_MESSAGE }).int({ error: INVALID_BOOK_MESSAGE }).positive({ error: INVALID_BOOK_MESSAGE }).optional(),
})

export type StaffReservationListQuery = z.output<typeof staffReservationListQuerySchema>

/** Зміна статусу бібліотекарем (FR-26, FR-27). */
export const staffStatusUpdateSchema = z.object({
  status: z.enum(STAFF_SETTABLE_STATUSES, { error: 'Цей статус не можна встановити вручну' }),
})

/** Резервування у відповідях API і в повідомленнях WebSocket. Дати — ISO-рядки. */
export interface ReservationDto {
  id: number
  status: ReservationStatus
  createdAt: string
  updatedAt: string
  /** Перший день періоду користування (YYYY-MM-DD) */
  startDate: IsoDate
  /** Останній день періоду, включно */
  endDate: IsoDate
  /** До коли забрати підтверджену книгу (FR-23); null для інших статусів */
  expiresAt: string | null
  book: {
    id: number
    title: string
    author: string
    coverImage: string | null
  }
  user: {
    id: number
    name: string
    email: string
  }
}

/** Відповідь на створення резервування: саме резервування і нова кількість вільних примірників книги. */
export interface CreatedReservation {
  reservation: ReservationDto
  availableCopies: number
}

/** Сторінка списку резервувань для бібліотекаря. */
export interface StaffReservationPage {
  items: ReservationDto[]
  total: number
  page: number
  pageSize: number
}

/** День у календарі книги: скільки примірників вільно на цю дату. */
export interface BookCalendarDay {
  date: IsoDate
  free: number
}

/**
 * Календар доступності книги: GET /api/books/:id/availability.
 * days — від сьогодні до найпізнішого дня, який можна зарезервувати; правила — з налаштувань системи
 */
export interface BookCalendar {
  bookId: number
  totalCopies: number
  today: IsoDate
  maxDays: number
  maxAdvanceDays: number
  days: BookCalendarDay[]
}
