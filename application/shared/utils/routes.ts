// Шляхи сторінок і API в одному місці, щоб не дублювати рядки в компонентах і middleware.

export const PAGE_ROUTES = {
  HOME: '/',
  ADMIN: '/admin',
} as const

export const API_PREFIX = '/api'

/** Усе під цим префіксом доступне лише адміністратору (див. server/middleware). */
export const ADMIN_API_PREFIX = `${API_PREFIX}/admin` as const

export const API_ROUTES = {
  LOGIN: `${API_PREFIX}/auth/login`,
  REGISTER: `${API_PREFIX}/auth/register`,
  ADMIN_STATS: `${ADMIN_API_PREFIX}/stats`,
} as const

/** Query-параметри, якими посилання відкриває модалку входу: /?auth=login&redirect=/admin */
export const AUTH_QUERY = {
  MODE: 'auth',
  REDIRECT: 'redirect',
} as const
