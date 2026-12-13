// Сторінки лише для залогінених (наприклад, «Мої резервування»). Гостя ведемо на вхід
// з поверненням на цю сторінку. Справжню перевірку робить сервер (requireRole в API).
export default defineNuxtRouteMiddleware((to) => {
  const { loggedIn } = useUserSession()

  if (!loggedIn.value) {
    return navigateTo(getLoginRoute(to.fullPath))
  }
})
