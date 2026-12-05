// Клієнтський захист сторінок адмінки. Сервер окремо перевіряє права в server/middleware/admin.ts
export default defineNuxtRouteMiddleware((to) => {
  const { loggedIn, user } = useUserSession()

  if (!loggedIn.value) {
    return navigateTo({ path: '/', query: { auth: 'login', redirect: to.fullPath } })
  }

  if (user.value?.role !== 'admin') {
    return abortNavigation(createError({ statusCode: 403, statusMessage: 'Доступ заборонено' }))
  }
})
