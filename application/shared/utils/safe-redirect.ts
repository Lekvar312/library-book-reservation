// Захист від відкритого редиректу: ?redirect= має вести лише на сторінку цього ж сайту.

/** Довільний origin, відносно якого розбираємо шлях; важливо лише, що він не змінився. */
const PARSE_BASE_ORIGIN = 'http://localhost'

const LAST_CONTROL_CHAR_CODE = 0x1F
const DELETE_CHAR_CODE = 0x7F

/**
 * Браузери трактують `\` як `/`, а керувальні символи (табуляцію, перенос рядка) просто викидають,
 * тож `/\evil.com` чи `/\t/evil.com` фактично означають `//evil.com`.
 */
function hasDangerousChars(path: string): boolean {
  return [...path].some((char) => {
    const code = char.charCodeAt(0)
    return char === '\\' || code <= LAST_CONTROL_CHAR_CODE || code === DELETE_CHAR_CODE
  })
}

/**
 * Повертає внутрішній шлях (з query і hash) або null, якщо значення може вивести на інший сайт.
 * @example safeRedirect('/admin?tab=1') // '/admin?tab=1'
 * @example safeRedirect('//evil.com')   // null
 */
export function safeRedirect(path: unknown): string | null {
  if (typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//')) return null
  if (hasDangerousChars(path)) return null

  try {
    const url = new URL(path, PARSE_BASE_ORIGIN)
    if (url.origin !== PARSE_BASE_ORIGIN) return null
    return `${url.pathname}${url.search}${url.hash}`
  }
  catch {
    return null
  }
}
