// Шляхи сторінок і API в одному місці, щоб не дублювати рядки в компонентах і middleware.

export const PAGE_ROUTES = {
  HOME: '/',
  CATALOG: '/catalog',
  ADMIN: '/admin',
  ADMIN_BOOKS: '/admin/books',
  ADMIN_USERS: '/admin/users',
  MY_RESERVATIONS: '/reservations',
  STAFF_RESERVATIONS: '/librarian/reservations',
} as const

export const API_PREFIX = '/api'

/** Усе під цим префіксом доступне лише адміністратору (див. server/middleware). */
export const ADMIN_API_PREFIX = `${API_PREFIX}/admin` as const

/** Усе під цим префіксом доступне бібліотекарю й адміністратору (див. server/middleware). */
export const LIBRARIAN_API_PREFIX = `${API_PREFIX}/librarian` as const

export const API_ROUTES = {
  LOGIN: `${API_PREFIX}/auth/login`,
  REGISTER: `${API_PREFIX}/auth/register`,
  /** Публічний каталог: доступний і гостям */
  BOOKS: `${API_PREFIX}/books`,
  /** Варіанти фільтрів каталогу: жанри з кількістю книг, межі років */
  BOOK_FILTERS: `${API_PREFIX}/books/filters`,
  ADMIN_STATS: `${ADMIN_API_PREFIX}/stats`,
  ADMIN_BOOKS: `${ADMIN_API_PREFIX}/books`,
  ADMIN_USERS: `${ADMIN_API_PREFIX}/users`,
  /** Резервування поточного користувача: GET — список, POST — нове */
  RESERVATIONS: `${API_PREFIX}/reservations`,
  /** Усі резервування для бібліотекаря */
  STAFF_RESERVATIONS: `${LIBRARIAN_API_PREFIX}/reservations`,
} as const

/** Скасування власного резервування: POST /api/reservations/42/cancel */
export function reservationCancelRoute(id: number) {
  return `${API_ROUTES.RESERVATIONS}/${id}/cancel` as const
}

/** Зміна статусу резервування бібліотекарем: PATCH /api/librarian/reservations/42 */
export function staffReservationRoute(id: number) {
  return `${API_ROUTES.STAFF_RESERVATIONS}/${id}` as const
}

/** Сторінка книги в каталозі: /catalog/42 */
export function bookPageRoute(id: number) {
  return `${PAGE_ROUTES.CATALOG}/${id}` as const
}

/** Одна книга в публічному API: /api/books/42 */
export function bookRoute(id: number) {
  return `${API_ROUTES.BOOKS}/${id}` as const
}

/** Календар доступності книги: /api/books/42/availability */
export function bookAvailabilityRoute(id: number) {
  return `${bookRoute(id)}/availability` as const
}

/** Маршрут однієї книги в адмінці: /api/admin/books/42 */
export function adminBookRoute(id: number) {
  return `${API_ROUTES.ADMIN_BOOKS}/${id}` as const
}

/** Фото обкладинки книги в адмінці: PUT — завантажити або замінити, DELETE — прибрати */
export function adminBookCoverRoute(id: number) {
  return `${adminBookRoute(id)}/cover` as const
}

/** Публічні адреси фото обкладинок (файли з тому завантажень, див. server/routes/covers) */
export const COVERS_PATH = '/covers'

/** Адреса фото обкладинки за ім'ям файлу з books.cover_image */
export function coverImageUrl(fileName: string) {
  return `${COVERS_PATH}/${fileName}` as const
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
