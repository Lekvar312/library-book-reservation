// FR-23: автоматичне прострочення резервувань і щоденне оновлення «вільних сьогодні».

import { libraryToday, type IsoDate } from '../../shared/utils/reservation-dates'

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

/** День, за який уже розіслано зміни календарів через прострочені видачі (null — ще не було запуску) */
let lastProcessedDay: IsoDate | null = null

/**
 * Перераховує вільні сьогодні примірники всіх книг: з настанням нового дня починаються одні періоди
 * й закінчуються інші, хоча жодне резервування не змінювалося.
 * У перший запуск нового дня також повідомляє про книги, видача яких стала простроченою: вільні сьогодні
 * в них не змінюються, але всі майбутні дні в календарі стають зайнятими.
 * Після перезапуску сервера клієнти й так перепідключаються та перечитують дані, тож перший запуск
 * лише запам'ятовує день.
 */
export async function refreshAvailabilityAndPublish(now: Date = new Date()): Promise<void> {
  const db = useDb()
  const changed = await refreshAvailableCopies(db, now)
  for (const { bookId, availableCopies } of changed) {
    publishBookAvailability(bookId, availableCopies)
  }

  const today = libraryToday(now)
  if (lastProcessedDay === today) return
  const isNewDay = lastProcessedDay !== null
  lastProcessedDay = today
  if (!isNewDay) return

  const published = new Set(changed.map(book => book.bookId))
  for (const { bookId, availableCopies } of await listBooksWithLoansOverdueFrom(db, today)) {
    if (!published.has(bookId)) publishBookAvailability(bookId, availableCopies)
  }
}
