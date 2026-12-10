// Резервування книги з каталогу й сторінки книги (FR-16+).
// API резервувань ще немає: гість іде на вхід, решті — повідомлення.
// Коли API з'явиться, тут буде запит на створення резервування — в одному місці для всіх сторінок

/**
 * Дія кнопки «Зарезервувати».
 * @example const reserve = useReserveBook(); reserve(book)
 */
export function useReserveBook() {
  const route = useRoute()
  const { loggedIn } = useUserSession()
  const authModal = useAuthModal()
  const toast = useToast()

  return function reserve(book: CatalogBook) {
    if (!loggedIn.value) {
      authModal.open('login', route.fullPath)
      return
    }
    toast.add({
      title: 'Резервування скоро з’явиться',
      description: `Книгу «${book.title}» поки не можна зарезервувати онлайн`,
      icon: 'i-lucide-clock',
    })
  }
}
