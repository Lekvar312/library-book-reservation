import { HTTP_STATUS } from '../../shared/utils/http-status'
import { formatIsoDate, periodErrorMessage } from '../../shared/utils/reservation-dates'
import { ERROR_MESSAGES, httpError, reservationLimitMessage, type HttpStatus } from './errors'
import { ReservationError, type ReservationErrorCode, type ReservationErrorDetails } from './reservations'

// Переклад доменних помилок сервісу резервувань у відповіді API.

const RESPONSES: Record<ReservationErrorCode, [status: HttpStatus, message: (details: ReservationErrorDetails) => string]> = {
  USER_BLOCKED: [HTTP_STATUS.FORBIDDEN, () => ERROR_MESSAGES.ACCOUNT_BLOCKED],
  BOOK_NOT_FOUND: [HTTP_STATUS.NOT_FOUND, () => ERROR_MESSAGES.BOOK_NOT_FOUND],
  INVALID_PERIOD: [
    HTTP_STATUS.BAD_REQUEST,
    ({ periodError, rules }) => (periodError && rules ? periodErrorMessage(periodError, rules) : 'Невірний період'),
  ],
  NO_COPIES: [HTTP_STATUS.CONFLICT, () => ERROR_MESSAGES.NO_COPIES],
  ALREADY_RESERVED: [HTTP_STATUS.CONFLICT, () => ERROR_MESSAGES.ALREADY_RESERVED],
  LIMIT_REACHED: [HTTP_STATUS.CONFLICT, ({ limit }) => reservationLimitMessage(limit ?? 0)],
  RESERVATION_NOT_FOUND: [HTTP_STATUS.NOT_FOUND, () => ERROR_MESSAGES.RESERVATION_NOT_FOUND],
  INVALID_TRANSITION: [HTTP_STATUS.CONFLICT, () => ERROR_MESSAGES.INVALID_RESERVATION_TRANSITION],
  NOT_STARTED: [
    HTTP_STATUS.CONFLICT,
    ({ startDate }) => (startDate ? `Видати книгу можна з ${formatIsoDate(startDate, true)} — початку періоду` : 'Період ще не почався'),
  ],
}

/**
 * Виконує дію сервісу; ReservationError стає HTTP-помилкою з українським повідомленням, інші летять далі.
 * @example const change = await withReservationErrors(() => createReservation(useDb(), input))
 */
export async function withReservationErrors<T>(action: () => Promise<T>): Promise<T> {
  try {
    return await action()
  }
  catch (error) {
    if (!(error instanceof ReservationError)) throw error
    const [status, message] = RESPONSES[error.code]
    throw httpError(status, message(error.details))
  }
}
