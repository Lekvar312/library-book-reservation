import type { ReservationStatus } from '#shared/utils/reservation-status'
import type { ReservationDto } from '#shared/utils/reservations'

// Відображення резервувань: кольори статусів, дати, оновлення списку подією WebSocket.

/** Тло пілюлі статусу на публічних сторінках. Повні назви класів — щоб Tailwind їх побачив */
export const RESERVATION_STATUS_BACKGROUNDS: Record<ReservationStatus, string> = {
  pending: 'bg-yellow',
  confirmed: 'bg-green',
  issued: 'bg-lilac',
  returned: 'bg-white',
  cancelled: 'bg-pink',
  expired: 'bg-orange',
}

/** Колір бейджа статусу в панелі бібліотекаря (Nuxt UI) */
export const RESERVATION_STATUS_BADGE_COLORS = {
  pending: 'warning',
  confirmed: 'success',
  issued: 'info',
  returned: 'neutral',
  cancelled: 'error',
  expired: 'error',
} as const satisfies Record<ReservationStatus, string>

/** Момент часу (створено, «забрати до») — у часовому поясі бібліотеки, а не браузера */
const DATE_TIME_FORMAT = new Intl.DateTimeFormat('uk-UA', { dateStyle: 'medium', timeStyle: 'short', timeZone: LIBRARY_TIME_ZONE })

export function formatReservationDateTime(iso: string): string {
  return DATE_TIME_FORMAT.format(new Date(iso))
}

/**
 * Список з оновленим резервуванням: наявне замінюється, нове додається на початок (списки — нові першими).
 * @example data.value = upsertReservation(data.value, message.reservation)
 */
export function upsertReservation(list: ReservationDto[], reservation: ReservationDto): ReservationDto[] {
  const index = list.findIndex(item => item.id === reservation.id)
  if (index === -1) return [reservation, ...list]
  return list.with(index, reservation)
}
