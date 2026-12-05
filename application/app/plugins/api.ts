/*
 * $api — $fetch для запитів до власного API. Через нього (або через useApi) ходять усі запити застосунку,
 * щоб не повторювати в кожному компоненті:
 *   - прокидання cookie сесії під час SSR (власний $fetch у useFetch Nuxt сам цього не робить,
 *     і сервер вважав би користувача гостем);
 *   - реакцію на завершену сесію: 401 від захищеного маршруту → оновлюємо стан сесії
 *     і ведемо на вхід з поверненням на поточну сторінку.
 * Content-Type і Accept для JSON ставить сам ofetch.
 * Тексти помилок для показу користувачу — getApiErrorMessage (app/utils/api-error.ts).
 */

/** Заголовки запиту браузера, які під час SSR передаємо далі в API. */
const FORWARDED_SSR_HEADERS = ['cookie'] as const

/** Маршрути, де 401 — звичайна відповідь (невірний пароль), а не ознака завершеної сесії. */
const ROUTES_WITH_EXPECTED_401: readonly string[] = [API_ROUTES.LOGIN, API_ROUTES.REGISTER]

function getRequestPath(request: RequestInfo): string {
  const url = typeof request === 'string' ? request : request.url
  return url.split('?')[0] ?? url
}

export default defineNuxtPlugin((nuxtApp) => {
  // На сервері плагін створюється для кожного запиту сторінки, тож заголовки належать саме цьому користувачу
  const forwardedHeaders = import.meta.server ? useRequestHeaders([...FORWARDED_SSR_HEADERS]) : {}

  async function handleSessionExpired() {
    const { fetch: refreshSession } = useUserSession()
    const route = useRoute()
    await refreshSession()
    await navigateTo(getLoginRoute(route.fullPath))
  }

  const api = $fetch.create({
    onRequest({ options }) {
      for (const [name, value] of Object.entries(forwardedHeaders)) {
        if (value && !options.headers.has(name)) options.headers.set(name, value)
      }
    },

    async onResponseError({ request, response }) {
      const isSessionExpired = response.status === HTTP_STATUS.UNAUTHORIZED
        && !ROUTES_WITH_EXPECTED_401.includes(getRequestPath(request))

      // Лише в браузері: під час SSR помилку покаже сама сторінка
      if (import.meta.client && isSessionExpired) {
        await nuxtApp.runWithContext(handleSessionExpired)
      }
    },
  })

  return { provide: { api } }
})
