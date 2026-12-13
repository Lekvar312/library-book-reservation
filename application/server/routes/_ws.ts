// WebSocket-канал сповіщень (FR-29): сервер повідомляє про зміни наявності книг і статусів резервувань.
// Канал лише для отримання подій — створення й зміни резервувань ідуть через HTTP API з CSRF-захистом.
// Від клієнта приймається тільки ping. Протокол — shared/utils/realtime.ts.
//
// Підписки визначаються один раз під час підключення:
//   - усі, зокрема гості, — наявність книг;
//   - залогінений користувач — свої резервування;
//   - бібліотекар і адміністратор — усі резервування.
// Після входу, виходу чи зміни ролі клієнт підключається заново (див. closeUserConnections).

import { defineWebSocketHandler } from 'h3'

const PING_MESSAGE = JSON.stringify({ type: 'ping' } satisfies ClientMessage)

export default defineWebSocketHandler({
  upgrade(request) {
    if (!isSameSiteUpgrade(request.headers)) {
      return new Response(null, { status: HTTP_STATUS.FORBIDDEN })
    }
  },

  async open(peer) {
    subscribePeer(peer, CATALOG_TOPIC)

    const session = await getUserSession(peer)
    if (!session.user) return

    const user = await loadActiveUser(session.user.id)
    if (!user) return

    subscribePeer(peer, userTopic(user.id))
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
    unsubscribePeer(peer)
  },

  error(peer) {
    unsubscribePeer(peer)
  },
})
