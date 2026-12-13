import type { MaybeRefOrGetter } from 'vue'

/**
 * Кількість вільних примірників книги з урахуванням подій WebSocket: значення зі сторінки,
 * доки сервер не повідомив про зміну, а далі — нове.
 * @example const availableCopies = useLiveAvailability(() => book)
 */
export function useLiveAvailability(book: MaybeRefOrGetter<Pick<CatalogBook, 'id' | 'availableCopies'>>) {
  const store = useRealtimeStore()
  return computed(() => {
    const { id, availableCopies } = toValue(book)
    return store.availability[id] ?? availableCopies
  })
}
