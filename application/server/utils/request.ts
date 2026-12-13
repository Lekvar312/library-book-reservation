import type { H3Event } from 'h3'

// Відомості про запит з урахуванням того, чи стоїть сервер за reverse proxy.

/** Чи довіряти заголовкам X-Forwarded-* (NUXT_TRUST_PROXY=true лише за власним проксі, інакше їх підробить будь-хто). */
function shouldTrustProxy(): boolean {
  return useRuntimeConfig().trustProxy === true
}

/** true, якщо pathname — це сам prefix або шлях усередині нього (/api/admin, /api/admin/stats, але не /api/administrators). */
export function isPathWithin(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`)
}

/** Origin, за яким клієнт звертається до сервера, наприклад https://library.example. */
export function getServerOrigin(event: H3Event): string {
  const trustProxy = shouldTrustProxy()
  return getRequestURL(event, { xForwardedHost: trustProxy, xForwardedProto: trustProxy }).origin
}

/**
 * Origin, з якого браузер надіслав запит: заголовок Origin, а якщо його немає — з Referer.
 * undefined — запит не з браузера (curl, інший сервер): браузер завжди додає Origin до POST і WebSocket.
 */
export function getRequestSourceOrigin(origin: string | null | undefined, referer: string | null | undefined): string | undefined {
  if (origin) return origin
  if (!referer) return undefined
  try {
    return new URL(referer).origin
  }
  catch {
    // Зіпсований Referer — трактуємо як чужий сайт
    return referer
  }
}

/**
 * Чи прийшов запит на WebSocket-з'єднання зі сторінки цього ж сайту (захист від Cross-Site WebSocket Hijacking).
 * Браузер не обмежує WebSocket політикою same-origin і надсилає cookie сесії, тож чужа сторінка
 * інакше могла б слухати сповіщення від імені користувача. Порівнюємо хост: протокол за проксі ненадійний.
 */
export function isSameSiteUpgrade(headers: Headers): boolean {
  const sourceOrigin = getRequestSourceOrigin(headers.get('origin'), headers.get('referer'))
  if (!sourceOrigin) return true

  const forwardedHost = shouldTrustProxy() ? headers.get('x-forwarded-host')?.split(',')[0]?.trim() : undefined
  const serverHost = forwardedHost || headers.get('host')
  try {
    return Boolean(serverHost) && new URL(sourceOrigin).host === serverHost
  }
  catch {
    return false
  }
}

const UNKNOWN_CLIENT_IP = 'unknown'

export function getClientIp(event: H3Event): string {
  return getRequestIP(event, { xForwardedFor: shouldTrustProxy() }) ?? UNKNOWN_CLIENT_IP
}
