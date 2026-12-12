/**
 * FR-16 – FR-19, FR-33: резервування книги поточним користувачем на період (дні з календаря).
 * Після коміту зміна йде через WebSocket: усі бачать новий лічильник примірників, персонал — нове резервування.
 * Відповідь містить і новий лічильник — для клієнта, у якого зараз немає WebSocket-з'єднання.
 */
export default defineEventHandler(async (event) => {
  const user = await requireRole(event)
  const input = await readValidatedBodyOrThrow(event, createReservationSchema)

  const change = await withReservationErrors(() => createReservation(useDb(), { userId: user.id, ...input }))
  publishReservationChange(change, user.id)

  setResponseStatus(event, HTTP_STATUS.CREATED)
  return { reservation: change.reservation, availableCopies: change.availableCopies } satisfies CreatedReservation
})
