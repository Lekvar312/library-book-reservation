/**
 * FR-26, FR-27: бібліотекар підтверджує, видає, приймає повернення або скасовує резервування.
 * Дозволені переходи — RESERVATION_TRANSITIONS; власник отримує сповіщення через WebSocket (FR-29).
 * Доступ — server/middleware/03.staff-access.ts.
 */
export default defineEventHandler(async (event) => {
  const { id } = await getValidatedParamsOrThrow(event, idParamsSchema)
  const { status } = await readValidatedBodyOrThrow(event, staffStatusUpdateSchema)
  const staffId = event.context.user!.id

  const change = await withReservationErrors(() =>
    changeReservationStatus(useDb(), id, status, { id: staffId, scope: 'staff' }),
  )
  publishReservationChange(change, staffId)
  return change.reservation
})
