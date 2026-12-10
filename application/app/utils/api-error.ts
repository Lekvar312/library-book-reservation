// Розбір помилок $fetch / useFetch. Сервер кладе текст для користувача в data.message (див. server/utils/errors.ts).

interface ApiErrorShape {
  statusCode?: number
  statusMessage?: string
  /** Тіло відповіді; data.data — подробиці з httpError на сервері */
  data?: { message?: string, data?: { field?: string } }
}

function asApiError(error: unknown): ApiErrorShape {
  return typeof error === 'object' && error !== null ? (error as ApiErrorShape) : {}
}

/** HTTP-код відповіді або undefined, якщо запит не дійшов до сервера. */
export function getApiErrorStatus(error: unknown): number | undefined {
  return asApiError(error).statusCode
}

/** Поле форми, до якого сервер прив'язав помилку (наприклад, зайнятий ISBN), або undefined. */
export function getApiErrorField(error: unknown): string | undefined {
  return asApiError(error).data?.data?.field
}

/** Повідомлення для користувача: текст із сервера, інакше fallback. */
export function getApiErrorMessage(error: unknown, fallback: string): string {
  const { data, statusMessage } = asApiError(error)
  return data?.message || statusMessage || fallback
}
