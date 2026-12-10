// Шляхи сторінок і API в одному місці, щоб не дублювати рядки в компонентах і middleware.

export const PAGE_ROUTES = {
  HOME: '/',
  CATALOG: '/catalog',
  ADMIN: '/admin',
  ADMIN_BOOKS: '/admin/books',
  ADMIN_USERS: '/admin/users',
} as const

export const API_PREFIX = '/api'

/** Усе під цим префіксом доступне лише адміністратору (див. server/middleware). */
export const ADMIN_API_PREFIX = `${API_PREFIX}/admin` as const

export const API_ROUTES = {
  LOGIN: `${API_PREFIX}/auth/login`,
  REGISTER: `${API_PREFIX}/auth/register`,
  /** Публічний каталог: доступний і гостям */
  BOOKS: `${API_PREFIX}/books`,
  ADMIN_STATS: `${ADMIN_API_PREFIX}/stats`,
  ADMIN_BOOKS: `${ADMIN_API_PREFIX}/books`,
  ADMIN_USERS: `${ADMIN_API_PREFIX}/users`,
} as const

/** Маршрут однієї книги в адмінці: /api/admin/books/42 */
export function adminBookRoute(id: number) {
  return `${API_ROUTES.ADMIN_BOOKS}/${id}` as const
}

/** Маршрут одного користувача в адмінці: /api/admin/users/42 */
export function adminUserRoute(id: number) {
  return `${API_ROUTES.ADMIN_USERS}/${id}` as const
}

/** Query-параметри, якими посилання відкриває модалку входу: /?auth=login&redirect=/admin */
export const AUTH_QUERY = {
  MODE: 'auth',
  REDIRECT: 'redirect',
} as const
