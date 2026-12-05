// Усі маршрути /api/admin/** доступні лише адміністратору (NFR-05).
// Перевірка тут, а не в кожному обробнику, щоб новий endpoint не залишився без захисту.
export default defineEventHandler(async (event) => {
  if (event.path.startsWith('/api/admin')) {
    event.context.user = await requireRole(event, 'admin')
  }
})
