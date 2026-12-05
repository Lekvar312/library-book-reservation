/**
 * Статуси резервування (FR-22). Кортеж — єдине джерело для enum у БД, типів і підписів.
 * pending — Очікує, confirmed — Підтверджено, issued — Видано,
 * returned — Повернено, cancelled — Скасовано, expired — Прострочено.
 */
export const RESERVATION_STATUSES = [
  'pending',
  'confirmed',
  'issued',
  'returned',
  'cancelled',
  'expired',
] as const

export type ReservationStatus = (typeof RESERVATION_STATUSES)[number]

/** Статус щойно створеного резервування. */
export const INITIAL_RESERVATION_STATUS = 'pending' satisfies ReservationStatus

/** Резервування, яке ще «займає» книгу: рахується в ліміт (FR-19) і не може дублюватися (FR-18). */
export const ACTIVE_RESERVATION_STATUSES = [
  'pending',
  'confirmed',
  'issued',
] as const satisfies readonly ReservationStatus[]

/** Українські назви статусів для інтерфейсу (NFR-14). */
export const RESERVATION_STATUS_LABELS: Record<ReservationStatus, string> = {
  pending: 'Очікує',
  confirmed: 'Підтверджено',
  issued: 'Видано',
  returned: 'Повернено',
  cancelled: 'Скасовано',
  expired: 'Прострочено',
}
