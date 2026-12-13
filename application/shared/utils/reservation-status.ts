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

/**
 * Дозволені переходи між статусами (state-діаграма з requirements/Iterations.md,
 * доповнена простроченням непідтвердженого резервування, коли його період минув).
 * Завершені статуси (returned, cancelled, expired) нікуди не переходять.
 */
export const RESERVATION_TRANSITIONS: Record<ReservationStatus, readonly ReservationStatus[]> = {
  // expired — система: період минув, а бібліотекар так і не підтвердив
  pending: ['confirmed', 'cancelled', 'expired'],
  confirmed: ['issued', 'cancelled', 'expired'],
  issued: ['returned'],
  returned: [],
  cancelled: [],
  expired: [],
}

/** Статуси, після переходу в які примірник повертається у вільні (FR-24, FR-23). */
export const COPY_RELEASING_STATUSES = [
  'cancelled',
  'expired',
  'returned',
] as const satisfies readonly ReservationStatus[]

/** Поки книгу не видано, читач може скасувати резервування сам (FR-21). */
export const USER_CANCELLABLE_STATUSES = [
  'pending',
  'confirmed',
] as const satisfies readonly ReservationStatus[]

/** Чи можна перевести резервування зі статусу from у статус to. */
export function canTransition(from: ReservationStatus, to: ReservationStatus): boolean {
  return RESERVATION_TRANSITIONS[from].includes(to)
}

export function isCopyReleasingStatus(status: ReservationStatus): boolean {
  return (COPY_RELEASING_STATUSES as readonly ReservationStatus[]).includes(status)
}

export function isUserCancellableStatus(status: ReservationStatus): boolean {
  return (USER_CANCELLABLE_STATUSES as readonly ReservationStatus[]).includes(status)
}

/** Статуси, які бібліотекар виставляє вручну (expired ставить лише система, FR-23). */
export const STAFF_SETTABLE_STATUSES = [
  'confirmed',
  'issued',
  'returned',
  'cancelled',
] as const satisfies readonly ReservationStatus[]

export type StaffSettableStatus = (typeof STAFF_SETTABLE_STATUSES)[number]

/** Назва дії бібліотекаря, що переводить резервування в статус (кнопки в панелі). */
export const STAFF_ACTION_LABELS: Record<StaffSettableStatus, string> = {
  confirmed: 'Підтвердити',
  issued: 'Видати',
  returned: 'Прийняти повернення',
  cancelled: 'Скасувати',
}
