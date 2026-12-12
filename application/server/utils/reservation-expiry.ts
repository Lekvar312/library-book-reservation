// FR-23: автоматичне прострочення резервувань і щоденне оновлення «вільних сьогодні».

/**
 * Прострочує резервування, які не забрали вчасно, й розсилає зміни через WebSocket.
 * Викликається періодично (server/plugins/reservation-expiry.ts) і перед читанням списків,
 * щоб між запусками таймера читач і бібліотекар не бачили застарілий статус.
 */
export async function expireOverdueAndPublish(): Promise<void> {
  const changes = await expireOverdueReservations(useDb())
  for (const change of changes) {
    publishReservationChange(change, null)
  }
}

/**
 * Перераховує вільні сьогодні примірники всіх книг: з настанням нового дня починаються одні періоди
 * й закінчуються інші, хоча жодне резервування не змінювалося.
 */
export async function refreshAvailabilityAndPublish(): Promise<void> {
  const changed = await refreshAvailableCopies(useDb())
  for (const { bookId, availableCopies } of changed) {
    publishBookAvailability(bookId, availableCopies)
  }
}
