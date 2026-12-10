<script setup lang="ts">
// Секція акордеону (шаблон WAI-ARIA «Accordion»): заголовок-кнопка і вміст під нею.
// Усередині BaseAccordion відкритість тримає акордеон; без нього секція працює сама по собі.
// Висота анімується через <Transition>: CSS не вміє плавно переходити до height: auto,
// тож на час анімації ставимо висоту вмісту в пікселях, а після — прибираємо
const { title, badge, defaultOpen = true } = defineProps<{
  title: string
  /** Позначка біля заголовка, напр. кількість вибраних пунктів: видно, що всередині, навіть у згорнутій секції */
  badge?: number
  defaultOpen?: boolean
}>()

const id = useId()
const buttonId = `${id}-button`
const panelId = `${id}-panel`

const accordion = inject(ACCORDION_KEY, null)
const localOpen = ref(defaultOpen)

if (accordion) {
  accordion.register(id, defaultOpen)
  onScopeDispose(() => accordion.unregister(id))
}

const isOpen = computed(() => (accordion ? accordion.isOpen(id) : localOpen.value))

function toggle() {
  if (accordion) accordion.toggle(id)
  else localOpen.value = !localOpen.value
}

const TRANSITION_CLASS = 'overflow-hidden transition-[height] duration-200 ease-out motion-reduce:transition-none'

function setHeight(el: Element, height: string) {
  (el as HTMLElement).style.height = height
}

/** Читання розміру змушує браузер застосувати поточну висоту: інакше перехід почнеться не з неї */
function forceLayout(el: Element) {
  void (el as HTMLElement).offsetHeight
}

function onEnter(el: Element) {
  setHeight(el, '0')
  forceLayout(el)
  setHeight(el, `${el.scrollHeight}px`)
}

function onLeave(el: Element) {
  setHeight(el, `${el.scrollHeight}px`)
  forceLayout(el)
  setHeight(el, '0')
}

function clearHeight(el: Element) {
  setHeight(el, '')
}
</script>

<template>
  <div class="border-t-2 border-dark pt-4">
    <h3>
      <button
        :id="buttonId"
        type="button"
        class="flex w-full items-center justify-between gap-3 rounded-lg py-1 text-left focus:outline-none focus-visible:ring-3 focus-visible:ring-dark/40"
        :aria-expanded="isOpen"
        :aria-controls="panelId"
        @click="toggle"
      >
        <span class="text-label-mono flex items-center gap-2">
          {{ title }}
          <span
            v-if="badge"
            class="flex size-6 items-center justify-center rounded-full border-2 border-dark bg-yellow"
          >
            <span class="sr-only">вибрано:</span>
            {{ badge }}
          </span>
        </span>
        <UIcon
          name="i-lucide-chevron-down"
          class="size-5 shrink-0 transition-transform duration-200 motion-reduce:transition-none"
          :class="{ 'rotate-180': isOpen }"
          aria-hidden="true"
        />
      </button>
    </h3>

    <Transition
      :enter-active-class="TRANSITION_CLASS"
      :leave-active-class="TRANSITION_CLASS"
      @enter="onEnter"
      @after-enter="clearHeight"
      @leave="onLeave"
      @after-leave="clearHeight"
    >
      <div
        v-show="isOpen"
        :id="panelId"
        role="group"
        :aria-labelledby="buttonId"
      >
        <!-- Відступ усередині, а не на анімованому елементі: інакше згорнута секція лишається висотою з відступ -->
        <div class="pt-3">
          <slot />
        </div>
      </div>
    </Transition>
  </div>
</template>
