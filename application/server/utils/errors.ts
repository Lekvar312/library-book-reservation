// Тексти помилок API і фабрики для них: однакові коди й повідомлення в усіх обробниках.

export const ERROR_MESSAGES = {
  AUTH_REQUIRED: 'Потрібно увійти в систему',
  FORBIDDEN: 'Недостатньо прав доступу',
  INVALID_CREDENTIALS: 'Невірний email або пароль',
  ACCOUNT_BLOCKED: 'Обліковий запис заблоковано. Зверніться до бібліотеки',
  EMAIL_TAKEN: 'Цей email вже зареєстровано',
  TOO_MANY_ATTEMPTS: 'Забагато спроб. Спробуйте пізніше',
  CROSS_SITE_REQUEST: 'Запит з іншого сайту відхилено',
  BOOK_NOT_FOUND: 'Книгу не знайдено',
  ISBN_TAKEN: 'Книга з таким ISBN уже є в каталозі',
  BOOK_HAS_ACTIVE_RESERVATIONS: 'Книгу не можна видалити: є активні резервування',
  COVER_NOT_FOUND: 'Обкладинку не знайдено',
  CONTENT_LENGTH_REQUIRED: 'Не вдалося визначити розмір файлу: запит має містити заголовок Content-Length',
  USER_NOT_FOUND: 'Користувача не знайдено',
  CANNOT_CHANGE_SELF: 'Не можна змінити роль або заблокувати власний обліковий запис',
  NO_COPIES: 'На вибрані дати вільних примірників немає. Оберіть інші дні',
  ALREADY_RESERVED: 'Ви вже зарезервували цю книгу',
  RESERVATION_NOT_FOUND: 'Резервування не знайдено',
  INVALID_RESERVATION_TRANSITION: 'Статус резервування вже змінився. Оновіть сторінку',
} as const

/** FR-19: досягнуто ліміту активних резервувань. */
export function reservationLimitMessage(limit: number): string {
  return `Можна мати не більше ${limit} активних резервувань. Скасуйте одне з них або дочекайтеся видачі`
}

/** FR-14: загальна кількість не може бути меншою, ніж примірників зайнято одночасно (зараз або на майбутні дати). */
export function copiesBelowTakenMessage(takenCopies: number): string {
  return `Одночасно зарезервовано або видано до ${takenCopies} прим. (з урахуванням майбутніх дат). Загальна кількість не може бути меншою`
}

export type HttpStatus = (typeof HTTP_STATUS)[keyof typeof HTTP_STATUS]

/** Додаткові відомості для клієнта (у відповіді — data.data). */
export interface HttpErrorDetails {
  /** Поле форми, біля якого показати повідомлення */
  field?: string
}

/**
 * Помилка з кодом і повідомленням, яке клієнт покаже користувачу (data.message).
 * @example httpError(HTTP_STATUS.CONFLICT, ERROR_MESSAGES.ISBN_TAKEN, { field: 'isbn' })
 */
export function httpError(statusCode: HttpStatus, message: string, details?: HttpErrorDetails) {
  return createError({ statusCode, message, data: details })
}

export function unauthorizedError() {
  return httpError(HTTP_STATUS.UNAUTHORIZED, ERROR_MESSAGES.AUTH_REQUIRED)
}

export function forbiddenError() {
  return httpError(HTTP_STATUS.FORBIDDEN, ERROR_MESSAGES.FORBIDDEN)
}
