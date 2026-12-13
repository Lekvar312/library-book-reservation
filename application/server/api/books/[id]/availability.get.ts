/**
 * Календар доступності книги: скільки примірників вільно в кожен день, який можна зарезервувати,
 * і правила вибору періоду. Доступний і гостям — показує лише кількість, без даних про читачів.
 */
export default defineEventHandler(async (event) => {
  const { id } = await getValidatedParamsOrThrow(event, idParamsSchema)
  const calendar: BookCalendar = await withReservationErrors(() => getBookCalendar(useDb(), id))
  return calendar
})
