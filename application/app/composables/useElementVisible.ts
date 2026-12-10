import type { Ref } from 'vue'

/**
 * Чи видно елемент у вікні (IntersectionObserver). Для нескінченного скролу: маркер під списком.
 * rootMargin розширює вікно, щоб наступна порція почала вантажитися ще до того, як користувач дійде до кінця.
 * На сервері й до монтування — false.
 * @example const isEndVisible = useElementVisible(useTemplateRef('sentinel'), '600px')
 */
export function useElementVisible(target: Readonly<Ref<HTMLElement | null>>, rootMargin = '0px'): Readonly<Ref<boolean>> {
  const isVisible = ref(false)
  let observer: IntersectionObserver | undefined

  onMounted(() => {
    observer = new IntersectionObserver(
      (entries) => {
        isVisible.value = entries.some(entry => entry.isIntersecting)
      },
      { rootMargin },
    )
    // Елемент може з'явитися пізніше (v-if), тож стежимо за посиланням на нього
    watch(target, (element, previous) => {
      if (previous) observer?.unobserve(previous)
      if (element) observer?.observe(element)
      else isVisible.value = false
    }, { immediate: true })
  })

  onBeforeUnmount(() => observer?.disconnect())
  return readonly(isVisible)
}
