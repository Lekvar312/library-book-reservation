// Резервування книги на період (FR-16 – FR-19). Одне місце для всіх сторінок.
// Період читач обирає в календарі на сторінці книги (ReservationCalendar), тож кнопка «Зарезервувати»
// в картках каталогу веде туди. Гостя календар відправляє на вхід з поверненням на цю ж сторінку.
// Новий лічильник примірників приходить подією WebSocket; без з'єднання беремо його з відповіді.
import type { IsoDate } from '#shared/utils/reservation-dates'

const RESERVE_ERROR_FALLBACK = 'Не вдалося зарезервувати книгу. Спробуйте ще раз'
/** Ключ спільного стану: книги, для яких запит резервування вже надіслано */
const PENDING_STATE_KEY = 'reserve-book:pending'
/** Якір секції резервування на сторінці книги */
export const RESERVE_SECTION_ID = 'book-reserve'

export interface ReservationPeriod {
  startDate: IsoDate
  endDate: IsoDate
}

/**
 * @example
 * const { reserve, openReservation } = useReserveBook()
 * await reserve(book, { startDate: '2026-12-15', endDate: '2026-12-20' })
 */
export function useReserveBook() {
  const route = useRoute()
  const { loggedIn } = useUserSession()
  const authModal = useAuthModal()
  const toast = useToast()
  const { $api } = useNuxtApp()
  const realtime = useRealtimeStore()
  const pendingBookIds = useState<number[]>(PENDING_STATE_KEY, () => [])

  function isPending(bookId: number): boolean {
    return pendingBookIds.value.includes(bookId)
  }

  /** Кнопка в картці каталогу: до календаря на сторінці книги */
  function openReservation(book: Pick<CatalogBook, 'id'>) {
    return navigateTo({ path: bookPageRoute(book.id), hash: `#${RESERVE_SECTION_ID}` })
  }

  /** Резервує книгу на період. true — успішно (календар скидає вибір). */
  async function reserve(book: Pick<CatalogBook, 'id' | 'title'>, period: ReservationPeriod): Promise<boolean> {
    if (!loggedIn.value) {
      authModal.open('login', route.fullPath)
      return false
    }
    // Подвійний клік не створює другий запит
    if (isPending(book.id)) return false

    pendingBookIds.value = [...pendingBookIds.value, book.id]
    try {
      const created = await $api(API_ROUTES.RESERVATIONS, {
        method: 'POST',
        body: { bookId: book.id, ...period },
      })
      // Із з'єднанням подія могла вже прийти, а за нею — резервування інших читачів; відповідь була б застарілою
      if (!realtime.isConnected) realtime.setAvailability(book.id, created.availableCopies)
      toast.add({
        title: 'Книгу зарезервовано',
        description: `«${book.title}», ${formatPeriod(period.startDate, period.endDate)}. Чекає на підтвердження бібліотекарем`,
        color: 'success',
        icon: 'i-lucide-check',
        actions: [{ label: 'Мої резервування', to: PAGE_ROUTES.MY_RESERVATIONS }],
      })
      return true
    }
    catch (error) {
      toast.add({
        title: 'Не вдалося зарезервувати',
        description: getApiErrorMessage(error, RESERVE_ERROR_FALLBACK),
        color: 'error',
        icon: 'i-lucide-circle-alert',
      })
      return false
    }
    finally {
      pendingBookIds.value = pendingBookIds.value.filter(id => id !== book.id)
    }
  }

  return { reserve, openReservation, isPending }
}
