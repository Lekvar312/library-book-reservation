// Розбір помилок $fetch / useFetch. Сервер кладе текст для користувача в data.message (див. server/utils/errors.ts).

interface ApiErrorShape {
  statusCode?: number
  statusMessage?: string
  data?: { message?: string }
}

function asApiError(error: unknown): ApiErrorShape {
  return typeof error === 'object' && error !== null ? (error as ApiErrorShape) : {}
}

/** HTTP-код відповіді або undefined, якщо запит не дійшов до сервера. */
export function getApiErrorStatus(error: unknown): number | undefined {
  return asApiError(error).statusCode
}

/** Повідомлення для користувача: текст із сервера, інакше fallback. */
export function getApiErrorMessage(error: unknown, fallback: string): string {
  const { data, statusMessage } = asApiError(error)
  return data?.message || statusMessage || fallback
}
