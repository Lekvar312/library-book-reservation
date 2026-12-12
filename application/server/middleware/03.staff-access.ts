// Усі маршрути /api/librarian/** доступні бібліотекарю й адміністратору (NFR-05).
// Перевірка тут, а не в кожному обробнику, щоб новий endpoint не залишився без захисту.
export default defineEventHandler(async (event) => {
  const { pathname } = getRequestURL(event)
  if (isPathWithin(pathname, LIBRARIAN_API_PREFIX)) {
    event.context.user = await requireRole(event, ...STAFF_ROLES)
  }
})
