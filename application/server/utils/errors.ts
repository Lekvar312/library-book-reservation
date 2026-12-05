// Тексти помилок API і фабрики для них: однакові коди й повідомлення в усіх обробниках.

export const ERROR_MESSAGES = {
  AUTH_REQUIRED: 'Потрібно увійти в систему',
  FORBIDDEN: 'Недостатньо прав доступу',
  INVALID_CREDENTIALS: 'Невірний email або пароль',
  ACCOUNT_BLOCKED: 'Обліковий запис заблоковано. Зверніться до бібліотеки',
  EMAIL_TAKEN: 'Цей email вже зареєстровано',
  TOO_MANY_ATTEMPTS: 'Забагато спроб. Спробуйте пізніше',
  CROSS_SITE_REQUEST: 'Запит з іншого сайту відхилено',
} as const

type HttpStatus = (typeof HTTP_STATUS)[keyof typeof HTTP_STATUS]

/** Помилка з кодом і повідомленням, яке клієнт покаже користувачу (data.message). */
export function httpError(statusCode: HttpStatus, message: string) {
  return createError({ statusCode, message })
}

export function unauthorizedError() {
  return httpError(HTTP_STATUS.UNAUTHORIZED, ERROR_MESSAGES.AUTH_REQUIRED)
}

export function forbiddenError() {
  return httpError(HTTP_STATUS.FORBIDDEN, ERROR_MESSAGES.FORBIDDEN)
}
