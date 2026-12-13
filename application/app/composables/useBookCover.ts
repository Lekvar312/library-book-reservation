// Обкладинка книги в каталозі — спільна для картки (BookCard) і рядка списку (BookRow).
// Без фото — кольорове тло за id, з фото — зображення; якщо файл не завантажився, повертаємося до кольору

/** № 042: номер книги завжди з трьох цифр, як у макеті */
const NUMBER_DIGITS = 3

/**
 * Номер книги, як на обкладинці.
 * @example formatBookNumber(42) // '№ 042'
 */
export function formatBookNumber(id: number): string {
  return `№ ${String(id).padStart(NUMBER_DIGITS, '0')}`
}

/**
 * Стан обкладинки й номер книги.
 * @example const { coverBackground, coverSrc, showPhoto, onCoverError } = useBookCover(() => book)
 */
export function useBookCover(book: MaybeRefOrGetter<CatalogBook>) {
  // Колір за id: та сама книга завжди має той самий колір, сусідні — різні
  const coverBackground = computed(() => ACCENT_BACKGROUNDS[toValue(book).id % ACCENT_BACKGROUNDS.length])
  const bookNumber = computed(() => formatBookNumber(toValue(book).id))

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
