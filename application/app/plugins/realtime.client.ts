// WebSocket-канал сповіщень (FR-29), протокол — shared/utils/realtime.ts.
// Одне з'єднання на вкладку: відкривається після завантаження сторінки, перепідключається після розриву
// (затримка росте від 1 до 30 с) і заново — після входу, виходу чи зміни ролі,
// бо сервер визначає підписки за сесією під час підключення.
// Події, що загубилися за час розриву, не відновлюються: після повторного підключення дані сторінки
// перезавантажуються (refreshNuxtData).

import type { ServerMessage } from '#shared/utils/realtime'

const RECONNECT_DELAY_MIN_MS = 1_000
const RECONNECT_DELAY_MAX_MS = 30_000
/** Нормальне закриття з'єднання (RFC 6455) */
const NORMAL_CLOSE_CODE = 1000

function realtimeUrl(): string {
  const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
  return `${protocol}//${location.host}${REALTIME_PATH}`
}

function parseMessage(data: unknown): ServerMessage | null {
  if (typeof data !== 'string') return null
  try {
    return JSON.parse(data) as ServerMessage
  }
  catch {
    return null
  }
}

export default defineNuxtPlugin((nuxtApp) => {
  const store = useRealtimeStore()
  const toast = useToast()
  const { user, fetch: refreshSession } = useUserSession()

  let socket: WebSocket | null = null
  let reconnectTimer: ReturnType<typeof setTimeout> | undefined
  let pingTimer: ReturnType<typeof setInterval> | undefined
  let reconnectDelay = RECONNECT_DELAY_MIN_MS
  let hasConnectedBefore = false
  let isStarted = false

  /** FR-29: читач бачить, що бібліотекар чи система змінили статус його резервування. */
  function notifyOwner(message: Extract<ServerMessage, { type: 'reservation:changed' }>) {
    const { reservation, previousStatus, actorId } = message
    const isOwn = reservation.user.id === user.value?.id
    if (!isOwn || actorId === user.value?.id || previousStatus === null) return

    toast.add({
      title: `Резервування: ${RESERVATION_STATUS_LABELS[reservation.status]}`,
      description: `«${reservation.book.title}»`,
      icon: 'i-lucide-bell',
      color: reservation.status === 'cancelled' || reservation.status === 'expired' ? 'error' : 'success',
      actions: [{ label: 'Мої резервування', to: PAGE_ROUTES.MY_RESERVATIONS }],
    })
  }

  function handleMessage(message: ServerMessage) {
    switch (message.type) {
      case 'book:availability':
        store.setAvailability(message.bookId, message.availableCopies)
        break
      case 'reservation:changed':
        store.applyReservationChange(message)
        notifyOwner(message)
        break
      case 'pong':
        break
    }
  }

  function stopPing() {
    clearInterval(pingTimer)
    pingTimer = undefined
  }

  function scheduleReconnect(delay: number) {
    clearTimeout(reconnectTimer)
    reconnectTimer = setTimeout(connect, delay)
  }

  /** Відкриває з'єднання; попереднє, якщо є, закривається — у вкладці завжди одне з'єднання. */
  function connect() {
    isStarted = true
    clearTimeout(reconnectTimer)
    stopPing()
    const previous = socket
    socket = null
    previous?.close(NORMAL_CLOSE_CODE)

    const current = new WebSocket(realtimeUrl())
    socket = current

    current.addEventListener('open', () => {
      reconnectDelay = RECONNECT_DELAY_MIN_MS
      store.isConnected = true
      pingTimer = setInterval(() => current.send(JSON.stringify({ type: 'ping' })), REALTIME_PING_INTERVAL_MS)

      if (hasConnectedBefore) {
        store.resetAvailability()
        void nuxtApp.runWithContext(() => refreshNuxtData())
      }
      hasConnectedBefore = true
    })

    current.addEventListener('message', (event) => {
      const message = parseMessage(event.data)
      if (message) handleMessage(message)
    })

    current.addEventListener('close', async (event) => {
      // Закрите нами з'єднання (перепідключення після входу чи виходу) вже замінене новим
      if (socket !== current) return
      socket = null
      store.isConnected = false
      stopPing()

      if (event.code === REALTIME_REAUTH_CLOSE_CODE) {
        // Змінилися роль чи блокування: перечитуємо сесію (сервер бере роль з БД, server/plugins/session-user.ts),
        // далі підключаємося з новими правами
        await refreshSession()
        // Якщо зміна сесії вже перепідключила (watch нижче), друге з'єднання не потрібне
        if (!socket) scheduleReconnect(0)
        return
      }
      scheduleReconnect(reconnectDelay)
      reconnectDelay = Math.min(reconnectDelay * 2, RECONNECT_DELAY_MAX_MS)
    })
  }

  // Вхід чи вихід змінюють підписки: перепідключаємося, і сервер прочитає оновлену сесію
  watch(() => user.value?.id, () => {
    if (isStarted) connect()
  })

  nuxtApp.hook('app:mounted', connect)
})
