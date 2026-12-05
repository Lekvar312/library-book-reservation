export type AuthModalMode = 'login' | 'register'

/** Приймаємо лише внутрішні шляхи, щоб ?redirect= не вів на сторонній сайт. */
export function safeRedirect(path: unknown): string | null {
  return typeof path === 'string' && path.startsWith('/') && !path.startsWith('//') ? path : null
}

/** Глобальний стан модального вікна входу / реєстрації. */
export function useAuthModal() {
  const isOpen = useState('auth-modal:open', () => false)
  const mode = useState<AuthModalMode>('auth-modal:mode', () => 'login')
  const redirectTo = useState<string | null>('auth-modal:redirect', () => null)

  function open(nextMode: AuthModalMode = 'login', redirect?: unknown) {
    mode.value = nextMode
    redirectTo.value = safeRedirect(redirect)
    isOpen.value = true
  }

  function close() {
    isOpen.value = false
  }

  return { isOpen, mode, redirectTo, open, close }
}
