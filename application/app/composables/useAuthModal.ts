export type AuthModalMode = 'login' | 'register'

const DEFAULT_MODE: AuthModalMode = 'login'

/** Ключі глобального стану (useState), спільні для всіх компонентів. */
const STATE_KEYS = {
  OPEN: 'auth-modal:open',
  MODE: 'auth-modal:mode',
  REDIRECT: 'auth-modal:redirect',
} as const

/** Чи є значення (наприклад, з ?auth=) відомим режимом модалки. */
export function isAuthModalMode(value: unknown): value is AuthModalMode {
  return value === 'login' || value === 'register'
}

/**
 * Маршрут, що відкриває модалку входу, а після входу повертає на redirectTo.
 * @example navigateTo(getLoginRoute('/admin')) // /?auth=login&redirect=/admin
 */
export function getLoginRoute(redirectTo: string) {
  return {
    path: PAGE_ROUTES.HOME,
    query: { [AUTH_QUERY.MODE]: 'login' satisfies AuthModalMode, [AUTH_QUERY.REDIRECT]: redirectTo },
  }
}

/** Глобальний стан модального вікна входу / реєстрації. */
export function useAuthModal() {
  const isOpen = useState(STATE_KEYS.OPEN, () => false)
  const mode = useState<AuthModalMode>(STATE_KEYS.MODE, () => DEFAULT_MODE)
  const redirectTo = useState<string | null>(STATE_KEYS.REDIRECT, () => null)

  /** redirect — куди перейти після входу; приймаються лише внутрішні шляхи (safeRedirect). */
  function open(nextMode: AuthModalMode = DEFAULT_MODE, redirect?: unknown) {
    mode.value = nextMode
    redirectTo.value = safeRedirect(redirect)
    isOpen.value = true
  }

  function close() {
    isOpen.value = false
  }

  return { isOpen, mode, redirectTo, open, close }
}
