/**
 * FR-21, FR-24: читач скасовує власне резервування, поки книгу не видано. Примірник повертається у вільні.
 */
export default defineEventHandler(async (event) => {
  const user = await requireRole(event)
  const { id } = await getValidatedParamsOrThrow(event, idParamsSchema)

  const change = await withReservationErrors(() =>
    changeReservationStatus(useDb(), id, 'cancelled', { id: user.id, scope: 'owner' }),
  )
  publishReservationChange(change, user.id)
  return change.reservation
})
