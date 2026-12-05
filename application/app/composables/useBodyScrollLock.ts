import type { MaybeRefOrGetter } from 'vue'

/*
 * Блокування прокрутки сторінки (body), поки відкрите модальне вікно.
 *
 * Лічильник блокувань спільний для всього застосунку: якщо відкрито кілька модалок,
 * прокрутка повернеться лише після закриття останньої.
 */

let lockCount = 0
let savedStyles: { overflow: string, paddingRight: string } | null = null

function lock() {
  lockCount++
  if (lockCount > 1) return

  const { body, documentElement } = document
  // Ширина смуги прокрутки: без компенсації вміст «стрибне» вправо, коли вона зникне
  const scrollbarWidth = window.innerWidth - documentElement.clientWidth

  savedStyles = { overflow: body.style.overflow, paddingRight: body.style.paddingRight }
  body.style.overflow = 'hidden'
  if (scrollbarWidth > 0) {
    const currentPadding = Number.parseFloat(getComputedStyle(body).paddingRight) || 0
    body.style.paddingRight = `${currentPadding + scrollbarWidth}px`
  }
}

function unlock() {
  if (lockCount === 0) return
  lockCount--
  if (lockCount > 0 || !savedStyles) return

  document.body.style.overflow = savedStyles.overflow
  document.body.style.paddingRight = savedStyles.paddingRight
  savedStyles = null
}

/**
 * @param locked коли `true` — прокрутку сторінки заблоковано
 * @example useBodyScrollLock(isOpen)
 */
export function useBodyScrollLock(locked: MaybeRefOrGetter<boolean>) {
  // На сервері document немає, а блокування має сенс лише в браузері
  if (import.meta.server) return

  let isLocked = false

  function set(value: boolean) {
    if (value === isLocked) return
    isLocked = value
    if (value) lock()
    else unlock()
  }

  watch(() => toValue(locked), set, { immediate: true })

  // Компонент зник з відкритою модалкою (наприклад, перехід на іншу сторінку) — знімаємо блокування
  onScopeDispose(() => set(false))
}
