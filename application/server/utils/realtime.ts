import type { Peer } from 'crossws'
import { REALTIME_REAUTH_CLOSE_CODE, type ServerMessage } from '#shared/utils/realtime'
import type { ReservationChange } from './reservations'

// Розсилка подій через WebSocket (server/routes/_ws.ts). Підписки зберігаються в пам'яті процесу:
// застосунок працює одним Node-процесом (Dockerfile). Якщо колись буде кілька екземплярів,
// publish треба буде пускати через PostgreSQL LISTEN/NOTIFY — виклики publishReservationChange не зміняться.

/** Усі з'єднання, зокрема гості: зміни наявності книг. */
export const CATALOG_TOPIC = 'catalog'
/** Персонал бібліотеки: усі нові резервування та зміни статусів. */
export const STAFF_TOPIC = 'staff'

/** Особистий канал користувача: зміни його резервувань (FR-29). */
export function userTopic(userId: number): string {
  return `user:${userId}`
}

const subscribers = new Map<string, Set<Peer>>()

export function subscribePeer(peer: Peer, topic: string): void {
  let peers = subscribers.get(topic)
  if (!peers) {
    peers = new Set()
    subscribers.set(topic, peers)
  }
  peers.add(peer)
}

export function unsubscribePeerFrom(peer: Peer, topic: string): void {
  const peers = subscribers.get(topic)
  if (!peers) return
  peers.delete(peer)
  if (peers.size === 0) subscribers.delete(topic)
}

export function unsubscribePeer(peer: Peer): void {
  for (const [topic, peers] of subscribers) {
    peers.delete(peer)
    if (peers.size === 0) subscribers.delete(topic)
  }
}

export function sendMessage(peer: Peer, message: ServerMessage): void {
  try {
    peer.send(JSON.stringify(message))
  }
  catch {
    // З'єднання вже закрите: close-хук прибере підписки
  }
}

/** Надсилає повідомлення підписникам кількох топіків; з'єднання з кількома з них отримає його один раз. */
export function publish(topics: string[], message: ServerMessage): void {
  const peers = new Set(topics.flatMap(topic => [...(subscribers.get(topic) ?? [])]))
  if (peers.size === 0) return
  const data = JSON.stringify(message)
  for (const peer of peers) {
    try {
      peer.send(data)
    }
    catch {
      // Те саме, що в sendMessage
    }
  }
}

/** Змінилася доступність книги: вільні сьогодні або зайнятість у календарі. */
export function publishBookAvailability(bookId: number, availableCopies: number): void {
  publish([CATALOG_TOPIC], { type: 'book:availability', bookId, availableCopies })
}

/**
 * Повідомляє про зміну резервування. Викликати лише після коміту транзакції, щоб клієнти
 * не побачили зміну, яку потім відкотили.
 * @param actorId хто зробив зміну (null — система): власник не отримує сповіщення про власні дії
 */
export function publishReservationChange(change: ReservationChange, actorId: number | null): void {
  const { reservation, previousStatus, availableCopies } = change

  // Навіть якщо сьогоднішня кількість не змінилася, змінився календар книги: клієнти перечитають його
  publishBookAvailability(reservation.book.id, availableCopies)

  const message: ServerMessage = { type: 'reservation:changed', reservation, previousStatus, actorId }
  publish([userTopic(reservation.user.id), STAFF_TOPIC], message)
}

/**
 * Закриває з'єднання користувача після зміни ролі чи блокування: підписки (зокрема на канал персоналу)
 * визначаються під час підключення, тож клієнт має підключитися заново.
 */
export function closeUserConnections(userId: number): void {
  // Копія: close-хук прибирає peer з цієї ж множини
  for (const peer of [...(subscribers.get(userTopic(userId)) ?? [])]) {
    peer.close(REALTIME_REAUTH_CLOSE_CODE, 'reauth')
  }
}
