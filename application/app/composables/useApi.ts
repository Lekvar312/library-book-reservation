/**
 * useFetch, що ходить через $api (app/plugins/api.ts): cookie під час SSR, обробка завершеної сесії.
 * Параметри й типи відповіді (виведені з серверних маршрутів) — ті самі, що в useFetch.
 * Функція викликається для кожного запиту, тож useNuxtApp() отримує контекст поточного застосунку.
 * @example const { data, error } = await useApi(API_ROUTES.ADMIN_STATS)
 */
export const useApi = createUseFetch(() => ({ $fetch: useNuxtApp().$api }))
