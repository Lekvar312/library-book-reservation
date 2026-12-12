/**
 * FR-25, FR-28: усі резервування для бібліотекаря з фільтрами, пошуком і пагінацією. Нові першими.
 * Доступ — server/middleware/03.staff-access.ts.
 */
export default defineEventHandler(async (event) => {
  const query = await getValidatedQueryOrThrow(event, staffReservationListQuerySchema)

  await expireOverdueAndPublish()
  const page: StaffReservationPage = await listStaffReservations(useDb(), query)
  return page
})
