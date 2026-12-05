// Клієнтський захист сторінок адмінки (лише для зручності: показати вхід або сторінку 403).
// Справжню перевірку прав робить сервер у server/middleware/02.admin-access.ts
export default defineNuxtRouteMiddleware((to) => {
  const { loggedIn, user } = useUserSession()

  if (!loggedIn.value) {
    return navigateTo(getLoginRoute(to.fullPath))
  }

  if (user.value?.role !== ROLE.ADMIN) {
    return abortNavigation(createError({ statusCode: HTTP_STATUS.FORBIDDEN, statusMessage: 'Доступ заборонено' }))
  }
})
