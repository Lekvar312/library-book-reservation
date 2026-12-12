import type { ReservationChangedMessage } from '#shared/utils/realtime'

// Стан, який оновлює WebSocket-канал (app/plugins/realtime.client.ts).
// availability — наживо оновлені лічильники вільних сьогодні примірників: вони перекривають значення,
// завантажені разом зі сторінкою (useLiveAvailability). lastReservationChange — остання зміна
// резервування: сторінки «Мої резервування» і панель бібліотекаря стежать за ним і оновлюють рядки.

export const useRealtimeStore = defineStore('realtime', () => {
  const availability = ref<Record<number, number>>({})
  /** Лічильник змін доступності книги: відкритий календар книги перечитується, коли він зростає */
  const bookRevisions = ref<Record<number, number>>({})
  const lastReservationChange = shallowRef<ReservationChangedMessage | null>(null)
  const isConnected = ref(false)

  function setAvailability(bookId: number, availableCopies: number) {
    availability.value[bookId] = availableCopies
    bookRevisions.value[bookId] = (bookRevisions.value[bookId] ?? 0) + 1
  }

  /** Після розриву з'єднання події могли загубитися: повертаємося до даних, завантажених заново. */
  function resetAvailability() {
    availability.value = {}
  }

  function applyReservationChange(message: ReservationChangedMessage) {
    lastReservationChange.value = message
  }

  return { availability, bookRevisions, lastReservationChange, isConnected, setAvailability, resetAvailability, applyReservationChange }
})
