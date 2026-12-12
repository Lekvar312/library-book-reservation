/**
 * FR-20: резервування поточного користувача, нові першими.
 * Перед читанням прострочує не забрані вчасно (FR-23), щоб список не показував застарілий статус.
 */
export default defineEventHandler(async (event) => {
  const user = await requireRole(event)
  const { status } = await getValidatedQueryOrThrow(event, myReservationsQuerySchema)

  await expireOverdueAndPublish()
  return listUserReservations(useDb(), user.id, status)
})
