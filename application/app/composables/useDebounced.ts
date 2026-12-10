import type { ComputedRef, Ref } from 'vue'

/**
 * Копія значення, яка оновлюється лише після паузи у змінах: пошук не шле запит на кожну літеру.
 * @example const debouncedSearch = useDebounced(search, 300)
 */
export function useDebounced<T>(source: Ref<T>, delayMs: number): ComputedRef<T> {
  const debounced = shallowRef(source.value)
  let timer: ReturnType<typeof setTimeout> | undefined

  watch(source, (value) => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      debounced.value = value
    }, delayMs)
  })

  onScopeDispose(() => clearTimeout(timer))
  return computed(() => debounced.value)
}
