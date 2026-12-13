// Клієнтський захист сторінок персоналу (лише для зручності: показати вхід або сторінку 403).
// Справжню перевірку прав робить сервер у server/middleware/03.staff-access.ts
export default defineNuxtRouteMiddleware((to) => {
  const { loggedIn, user } = useUserSession()

  if (!loggedIn.value) {
    return navigateTo(getLoginRoute(to.fullPath))
  }

  if (!isStaffRole(user.value?.role)) {
    return abortNavigation(createError({ statusCode: HTTP_STATUS.FORBIDDEN, statusMessage: 'Доступ заборонено' }))
  }
})
