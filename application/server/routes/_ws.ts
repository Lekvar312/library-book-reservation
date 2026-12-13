// WebSocket-канал сповіщень (FR-29): сервер повідомляє про зміни наявності книг і статусів резервувань.
// Канал лише для отримання подій — створення й зміни резервувань ідуть через HTTP API з CSRF-захистом.
// Від клієнта приймається тільки ping. Протокол — shared/utils/realtime.ts.
//
// Підписки визначаються один раз під час підключення:
//   - усі, зокрема гості, — наявність книг;
//   - залогінений користувач — свої резервування;
//   - бібліотекар і адміністратор — усі резервування.
// Після входу, виходу чи зміни ролі клієнт підключається заново (див. closeUserConnections).

import type { Peer } from 'crossws'
import { defineWebSocketHandler } from 'h3'

const PING_MESSAGE = JSON.stringify({ type: 'ping' } satisfies ClientMessage)
/** Внутрішня помилка сервера (RFC 6455) */
const INTERNAL_ERROR_CLOSE_CODE = 1011

/**
 * З'єднання, які вже закрилися. open() асинхронний: якщо з'єднання закриється під час його await,
 * close() прибере підписки раніше, ніж open() їх додасть, тож open() має перевірити, що з'єднання ще живе.
 */
const closedPeers = new WeakSet<Peer>()

function releasePeer(peer: Peer): void {
  closedPeers.add(peer)
  unsubscribePeer(peer)
}

export default defineWebSocketHandler({
  upgrade(request) {
    if (!isSameSiteUpgrade(request.headers)) {
      return new Response(null, { status: HTTP_STATUS.FORBIDDEN })
    }
  },

  async open(peer) {
    subscribePeer(peer, CATALOG_TOPIC)

    const session = await getUserSession(peer)
    if (!session.user || closedPeers.has(peer)) return

    // Канал користувача — до читання ролі: якщо адміністратор змінить роль, поки триває запит до БД,
    // closeUserConnections уже знайде це з'єднання й закриє його разом з усіма підписками
    const topic = userTopic(session.user.id)
    subscribePeer(peer, topic)

    let user: Awaited<ReturnType<typeof loadActiveUser>>
    try {
      user = await loadActiveUser(session.user.id)
    }
    catch (error) {
      // Блокування не перевірено — канал користувача не лишаємо. Клієнт перепідключиться з затримкою.
      unsubscribePeerFrom(peer, topic)
      console.error('WebSocket: не вдалося перевірити користувача', error)
      peer.close(INTERNAL_ERROR_CLOSE_CODE)
      return
    }
    if (closedPeers.has(peer)) return
    if (!user) {
      unsubscribePeerFrom(peer, topic)
      return
    }

    if (isStaffRole(user.role)) subscribePeer(peer, STAFF_TOPIC)
  },

  message(peer, message) {
    const text = message.text()
    if (text.length > REALTIME_MAX_CLIENT_MESSAGE_LENGTH) {
      peer.close()
      return
    }
    if (text === PING_MESSAGE) sendMessage(peer, { type: 'pong' })
  },

  close(peer) {
    releasePeer(peer)
  },

  error(peer) {
    releasePeer(peer)
  },
})
