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

const UNKNOWN_CLIENT_IP = 'unknown'

export function getClientIp(event: H3Event): string {
  return getRequestIP(event, { xForwardedFor: shouldTrustProxy() }) ?? UNKNOWN_CLIENT_IP
}
