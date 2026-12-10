// Обкладинка книги в каталозі — спільна для картки (BookCard) і рядка списку (BookRow).
// Без фото — кольорове тло за id, з фото — зображення; якщо файл не завантажився, повертаємося до кольору

/** Кольори обкладинки без фото. Повні назви класів — щоб Tailwind їх побачив */
const COVER_BACKGROUNDS = ['bg-yellow', 'bg-pink', 'bg-green', 'bg-lilac', 'bg-orange'] as const
/** № 042: номер книги завжди з трьох цифр, як у макеті */
const NUMBER_DIGITS = 3

/**
 * Стан обкладинки й номер книги.
 * @example const { coverBackground, coverSrc, showPhoto, onCoverError } = useBookCover(() => book)
 */
export function useBookCover(book: MaybeRefOrGetter<CatalogBook>) {
  // Колір за id: та сама книга завжди має той самий колір, сусідні — різні
  const coverBackground = computed(() => COVER_BACKGROUNDS[toValue(book).id % COVER_BACKGROUNDS.length])
  const bookNumber = computed(() => `№ ${String(toValue(book).id).padStart(NUMBER_DIGITS, '0')}`)

  const coverSrc = computed(() => {
    const { coverImage } = toValue(book)
    return coverImage ? coverImageUrl(coverImage) : null
  })

  // Фото не завантажилось (файл зник із тому) — показуємо кольорову обкладинку замість значка зламаного зображення
  const coverFailed = ref(false)
  watch(coverSrc, () => {
    coverFailed.value = false
  })
  const showPhoto = computed(() => coverSrc.value !== null && !coverFailed.value)

  function onCoverError() {
    coverFailed.value = true
  }

  return { coverBackground, bookNumber, coverSrc, showPhoto, onCoverError }
}
