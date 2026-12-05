import type { H3Event } from 'h3'

/*
 * Обмеження кількості спроб (захист від підбору паролів).
 * Лічильники живуть у пам'яті процесу: після перезапуску вони обнуляються,
 * а за кількох екземплярів сервера кожен рахує окремо. Для одного контейнера цього достатньо.
 */

const MS_PER_SECOND = 1000
const MS_PER_MINUTE = 60 * MS_PER_SECOND

interface RateLimitRule {
  maxAttempts: number
  windowMs: number
}

export const RATE_LIMITS = {
  /** Ключ — IP + email: підбір пароля до одного акаунта */
  login: { maxAttempts: 10, windowMs: 15 * MS_PER_MINUTE },
  /** Ключ — IP: масове створення акаунтів */
  register: { maxAttempts: 5, windowMs: 60 * MS_PER_MINUTE },
} as const satisfies Record<string, RateLimitRule>

export type RateLimitBucket = keyof typeof RATE_LIMITS

interface AttemptCounter {
  attempts: number
  resetAt: number
}

const counters = new Map<string, AttemptCounter>()

/** Як часто прибирати лічильники з минулим вікном, щоб Map не росла без меж. */
const CLEANUP_INTERVAL_MS = MS_PER_MINUTE
let lastCleanupAt = 0

function removeExpiredCounters(now: number): void {
  if (now - lastCleanupAt < CLEANUP_INTERVAL_MS) return
  lastCleanupAt = now
  for (const [id, counter] of counters) {
    if (counter.resetAt <= now) counters.delete(id)
  }
}

function counterId(bucket: RateLimitBucket, key: string): string {
  return `${bucket}:${key}`
}

/**
 * Рахує спробу і кидає 429 (з заголовком Retry-After), якщо ліміт вичерпано.
 * @example assertRateLimit(event, 'login', `${getClientIp(event)}:${email}`)
 */
export function assertRateLimit(event: H3Event, bucket: RateLimitBucket, key: string): void {
  const now = Date.now()
  removeExpiredCounters(now)

  const rule = RATE_LIMITS[bucket]
  const id = counterId(bucket, key)
  const counter = counters.get(id)

  if (!counter || counter.resetAt <= now) {
    counters.set(id, { attempts: 1, resetAt: now + rule.windowMs })
    return
  }

  if (counter.attempts >= rule.maxAttempts) {
    const retryAfterSeconds = Math.ceil((counter.resetAt - now) / MS_PER_SECOND)
    setResponseHeader(event, 'Retry-After', retryAfterSeconds)
    throw httpError(HTTP_STATUS.TOO_MANY_REQUESTS, ERROR_MESSAGES.TOO_MANY_ATTEMPTS)
  }

  counter.attempts++
}

/** Скидає лічильник, наприклад після успішного входу. */
export function resetRateLimit(bucket: RateLimitBucket, key: string): void {
  counters.delete(counterId(bucket, key))
}
