// Усі маршрути /api/admin/** доступні лише адміністратору (NFR-05).
// Перевірка тут, а не в кожному обробнику, щоб новий endpoint не залишився без захисту.
export default defineEventHandler(async (event) => {
  const { pathname } = getRequestURL(event)
  if (isPathWithin(pathname, ADMIN_API_PREFIX)) {
    event.context.user = await requireRole(event, ROLE.ADMIN)
  }
})
