<script setup lang="ts">
// Анотація книги в модалці, оформленій як розгорнута книга.
// Під час відкриття обкладинка відгортається, далі сторінки перегортаються кнопками, стрілками клавіатури або свайпом.
// Широкий екран — розворот із двох сторінок, вузький — одна сторінка.
// Сторінки суто візуальні (aria-hidden), читачам екрана модалка дає повний текст одним блоком
const { book } = defineProps<{
  book: BookDetails
}>()

const open = defineModel<boolean>('open', { default: false })

/** Ширина, з якої книга розгорнута на дві сторінки. Збігається з брейкпоінтом md у класах шаблону */
const SPREAD_MEDIA = '(min-width: 48rem)'
const REDUCED_MOTION_MEDIA = '(prefers-reduced-motion: reduce)'
/** Перша сторінка з текстом: сторінка 0 — вихідні відомості */
const FIRST_TEXT_PAGE = 1
const FLIP_DURATION_MS = 700
const COVER_DURATION_MS = 1000
/** Обкладинка починає відгортатися, коли модалка вже з'явилась */
const COVER_DELAY_MS = 200
/** Найкоротший свайп, який перегортає сторінку */
const SWIPE_MIN_PX = 50
/** Найбільше затемнення аркуша, коли він стоїть ребром */
const SHADE_OPACITY = 0.3

type FlipDirection = 'next' | 'prev' | 'cover'
interface FlipState {
  direction: FlipDirection
  /** Сторінка, на яку перегортаємо (перша видима після анімації) */
  target: number
}

const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const leaf = useTemplateRef<HTMLElement>('leaf')
const bookEl = useTemplateRef<HTMLElement>('bookEl')
const measurer = useTemplateRef<{ countTextPages: () => number }>('measurer')

useBodyScrollLock(open)

const titleId = useId()

/** Абзаци анотації: кожен рядок — окремий абзац */
const paragraphs = computed(() =>
  (book.annotation ?? '').split('\n').map(line => line.trim()).filter(Boolean),
)

const isSpread = ref(false)
const textPages = ref(1)
const pageCount = computed(() => FIRST_TEXT_PAGE + textPages.value)
/** Сторінка, яку читаємо. На розвороті видно пару, що її містить */
const page = ref(FIRST_TEXT_PAGE)
const flip = ref<FlipState | null>(null)

const step = computed(() => (isSpread.value ? 2 : 1))
/** Перша видима сторінка: на розвороті — ліва (парна) */
const first = computed(() => (isSpread.value ? page.value - (page.value % 2) : page.value))
const canPrev = computed(() => first.value > 0)
const canNext = computed(() => first.value + step.value < pageCount.value)

const pageLabel = computed(() => {
  const last = Math.min(first.value + step.value, pageCount.value)
  const range = last - first.value > 1 ? `${first.value + 1}–${last}` : String(first.value + 1)
  return `${range} / ${pageCount.value}`
})

// Що лежить під аркушем, який перегортається: на розвороті одна половина вже показує нову сторінку
const underLeft = computed(() => (flip.value?.direction === 'prev' ? flip.value.target : first.value))
const underRight = computed(() => (flip.value?.direction === 'next' ? flip.value.target + 1 : first.value + 1))
/** На вузькому екрані під аркушем — нова сторінка, крім «назад»: там аркуш повертається на поточну */
const underSingle = computed(() => {
  if (!flip.value) return first.value
  return flip.value.direction === 'prev' ? first.value : flip.value.target
})

/** Аркуш, що перегортається: лицьовий і зворотний бік. null — обкладинка */
const leafPages = computed(() => {
  const state = flip.value
  if (!state) return null
  // На вузькому екрані обкладинка йде ребром і зворотом не повертається
  if (state.direction === 'cover') return { front: null, back: isSpread.value ? 0 : null }
  if (isSpread.value) {
    return state.direction === 'next'
      ? { front: first.value + 1, back: state.target }
      : { front: first.value, back: state.target + 1 }
  }
  return { front: state.direction === 'next' ? first.value : state.target, back: null }
})

/** На розвороті аркуш «назад» лежить на лівій половині й обертається навколо правого краю (корінця) */
const leafOnLeft = computed(() => isSpread.value && flip.value?.direction === 'prev')

function prefersReducedMotion() {
  return window.matchMedia(REDUCED_MOTION_MEDIA).matches
}

function leafKeyframes(direction: FlipDirection): Keyframe[] {
  if (isSpread.value) {
    const end = direction === 'prev' ? 180 : -180
    return [{ transform: 'rotateY(0deg)' }, { transform: `rotateY(${end}deg)` }]
  }
  // Одна сторінка: аркуш іде ребром за корінець, а «назад» — повертається з-за нього
  return direction === 'prev'
    ? [{ transform: 'rotateY(-90deg)' }, { transform: 'rotateY(0deg)' }]
    : [{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(-90deg)' }]
}

/** Тінь на аркуші: лице темніє до ребра, зворот світлішає після нього */
function shadeKeyframes(face: 'front' | 'back', direction: FlipDirection): Keyframe[] {
  if (!isSpread.value) {
    const values = direction === 'prev' ? [SHADE_OPACITY, 0] : [0, SHADE_OPACITY]
    return values.map(opacity => ({ opacity }))
  }
  return face === 'front'
    ? [{ opacity: 0 }, { opacity: SHADE_OPACITY, offset: 0.5 }, { opacity: SHADE_OPACITY }]
    : [{ opacity: SHADE_OPACITY }, { opacity: SHADE_OPACITY, offset: 0.5 }, { opacity: 0 }]
}

/** Кожне відкриття модалки — нове покоління: анімація з попереднього відкриття вже нічого не змінить */
let generation = 0

async function animateFlip(state: FlipState) {
  const current = generation
  flip.value = state
  await nextTick()

  const el = leaf.value
  if (el && !prefersReducedMotion()) {
    const isCover = state.direction === 'cover'
    const timing: KeyframeAnimationOptions = {
      duration: isCover ? COVER_DURATION_MS : FLIP_DURATION_MS,
      delay: isCover ? COVER_DELAY_MS : 0,
      easing: 'cubic-bezier(0.45, 0, 0.25, 1)',
      fill: 'both',
    }
    const animations = [el.animate(leafKeyframes(state.direction), timing)]
    el.querySelectorAll<HTMLElement>('[data-shade]').forEach((shade) => {
      const face = shade.dataset.shade === 'back' ? 'back' : 'front'
      animations.push(shade.animate(shadeKeyframes(face, state.direction), timing))
    })
    // Анімацію скасовано (модалку закрили) — це не помилка
    await Promise.all(animations.map(animation => animation.finished)).catch(() => {})
  }

  if (current !== generation) return
  page.value = state.target
  flip.value = null
}

function goNext() {
  if (flip.value || !canNext.value) return
  animateFlip({ direction: 'next', target: first.value + step.value })
}

function goPrev() {
  if (flip.value || !canPrev.value) return
  animateFlip({ direction: 'prev', target: Math.max(0, first.value - step.value) })
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'ArrowRight') goNext()
  else if (event.key === 'ArrowLeft') goPrev()
  else return
  event.preventDefault()
}

let swipeStartX: number | null = null

function onPointerDown(event: PointerEvent) {
  swipeStartX = event.clientX
}

function onPointerUp(event: PointerEvent) {
  if (swipeStartX === null) return
  const distance = event.clientX - swipeStartX
  swipeStartX = null
  if (Math.abs(distance) < SWIPE_MIN_PX) return
  if (distance < 0) goNext()
  else goPrev()
}

/** Перераховує сторінки за поточним розміром книги; якщо стало менше — лишаємось на останній */
function measure() {
  textPages.value = measurer.value?.countTextPages() ?? 1
  if (page.value >= pageCount.value) page.value = pageCount.value - 1
}

async function onOpen() {
  const current = ++generation
  page.value = FIRST_TEXT_PAGE
  // Книга з'являється закритою: обкладинка вже на місці, ще до вимірювання сторінок
  const cover: FlipState = { direction: 'cover', target: FIRST_TEXT_PAGE }
  flip.value = cover
  if (dialog.value && !dialog.value.open) dialog.value.showModal()
  // Розбивка на сторінки залежить від шрифту: чекаємо, поки він завантажиться
  await nextTick()
  await document.fonts.ready
  // Поки чекали, модалку встигли закрити
  if (current !== generation) return
  measure()
  animateFlip(cover)
}

function onClose() {
  generation++
  flip.value = null
  if (dialog.value?.open) dialog.value.close()
}

watch(open, isOpen => (isOpen ? onOpen() : onClose()))

function onBackdropClick(event: MouseEvent) {
  if (event.target === dialog.value) open.value = false
}

let spreadQuery: MediaQueryList | null = null
let resizeObserver: ResizeObserver | null = null

function onSpreadChange() {
  isSpread.value = spreadQuery?.matches ?? false
}

onMounted(() => {
  spreadQuery = window.matchMedia(SPREAD_MEDIA)
  onSpreadChange()
  spreadQuery.addEventListener('change', onSpreadChange)
  // Розмір книги залежить від вікна: перераховуємо сторінки, коли він змінюється
  resizeObserver = new ResizeObserver(() => {
    if (open.value) measure()
  })
  if (bookEl.value) resizeObserver.observe(bookEl.value)
  if (open.value) onOpen()
})

onBeforeUnmount(() => {
  spreadQuery?.removeEventListener('change', onSpreadChange)
  resizeObserver?.disconnect()
})
</script>

<template>
  <dialog
    ref="dialog"
    lang="uk"
    :aria-labelledby="titleId"
    class="m-auto max-h-none max-w-none overflow-visible bg-transparent p-0 text-dark backdrop:bg-dark/70"
    @close="open = false"
    @click="onBackdropClick"
    @keydown="onKeydown"
  >
    <div class="flex flex-col items-center gap-5 py-4">
      <div class="flex w-full items-center justify-between gap-4">
        <p
          :id="titleId"
          class="min-w-0 truncate bg-white"
          :class="MONO_PILL"
        >
          Анотація<span class="sr-only"> до книги «{{ book.title }}»</span>
        </p>
        <BaseIconButton
          label="Закрити"
          @click="open = false"
        >
          <UIcon
            name="i-lucide-x"
            class="size-[22px]"
          />
        </BaseIconButton>
      </div>

      <!-- Повний текст для читачів екрана: сторінки нижче лише візуальні -->
      <div class="sr-only">
        <p
          v-for="(paragraph, paragraphIndex) in paragraphs"
          :key="paragraphIndex"
        >
          {{ paragraph }}
        </p>
      </div>

      <!-- Книга: 3:4 на сторінку. Розмір — найбільший, що вміщається у вікно разом із панелями зверху й знизу -->
      <div
        ref="bookEl"
        class="relative isolate aspect-[3/4] w-[min(100vw-2rem,calc((100dvh-11rem)*0.75))] touch-pan-y perspective-[2400px] select-none md:aspect-[3/2] md:w-[min(100vw-4rem,960px,calc((100dvh-11rem)*1.5))]"
        @pointerdown="onPointerDown"
        @pointerup="onPointerUp"
        @pointercancel="swipeStartX = null"
      >
        <!-- Вимірювач: невидима сторінка з початком тексту, за нею рахуємо кількість сторінок -->
        <BookAnnotationPage
          ref="measurer"
          :book="book"
          :index="FIRST_TEXT_PAGE"
          :side="isSpread ? 'right' : 'single'"
          :paragraphs="paragraphs"
          :page-count="pageCount"
          class="pointer-events-none invisible absolute inset-y-0 left-0 w-full md:w-1/2"
        />

        <template v-if="isSpread">
          <!-- Ліва половина ховається, поки книга закрита й обкладинка відгортається -->
          <div
            class="absolute inset-y-0 left-0 w-1/2"
            :class="{ invisible: flip?.direction === 'cover' }"
          >
            <div class="absolute inset-0 -z-10 -translate-x-2.5 translate-y-2.5 rounded-l-[14px] border-3 border-dark bg-white" />
            <div class="absolute inset-0 -z-10 -translate-x-1.25 translate-y-1.25 rounded-l-[14px] border-3 border-dark bg-white" />
            <BookAnnotationPage
              :book="book"
              :index="underLeft"
              side="left"
              :paragraphs="paragraphs"
              :page-count="pageCount"
            />
          </div>
          <div class="absolute inset-y-0 right-0 w-1/2">
            <div class="absolute inset-0 -z-10 translate-x-2.5 translate-y-2.5 rounded-r-[14px] border-3 border-dark bg-white" />
            <div class="absolute inset-0 -z-10 translate-x-1.25 translate-y-1.25 rounded-r-[14px] border-3 border-dark bg-white" />
            <BookAnnotationPage
              :book="book"
              :index="underRight"
              side="right"
              :paragraphs="paragraphs"
              :page-count="pageCount"
            />
          </div>
          <!-- Корінець -->
          <div
            v-if="flip?.direction !== 'cover'"
            class="absolute inset-y-0 left-1/2 z-10 w-[3px] -translate-x-1/2 bg-dark"
          />
        </template>

        <div
          v-else
          class="absolute inset-0"
        >
          <div class="absolute inset-0 -z-10 translate-x-2.5 translate-y-2.5 rounded-l-md rounded-r-[14px] border-3 border-dark bg-white" />
          <div class="absolute inset-0 -z-10 translate-x-1.25 translate-y-1.25 rounded-l-md rounded-r-[14px] border-3 border-dark bg-white" />
          <BookAnnotationPage
            :book="book"
            :index="underSingle"
            side="single"
            :paragraphs="paragraphs"
            :page-count="pageCount"
          />
        </div>

        <!-- Аркуш, що перегортається: обертається навколо корінця, лице й зворот — різні сторінки -->
        <div
          v-if="flip && leafPages"
          ref="leaf"
          class="absolute inset-y-0 z-20 transform-3d"
          :class="[
            isSpread ? 'w-1/2' : 'w-full',
            leafOnLeft ? 'left-0 origin-right' : 'right-0 origin-left',
          ]"
        >
          <div class="absolute inset-0 backface-hidden">
            <BookCover
              v-if="leafPages.front === null"
              :book="book"
              size="page"
              aria-hidden="true"
              class="size-full overflow-hidden rounded-l-md rounded-r-[14px] border-3 border-dark"
            />
            <BookAnnotationPage
              v-else
              :book="book"
              :index="leafPages.front"
              :side="isSpread ? (leafOnLeft ? 'left' : 'right') : 'single'"
              :paragraphs="paragraphs"
              :page-count="pageCount"
            />
            <div
              data-shade="front"
              class="pointer-events-none absolute inset-0 rounded-[14px] bg-dark opacity-0"
            />
          </div>
          <div
            v-if="leafPages.back !== null"
            class="absolute inset-0 rotate-y-180 backface-hidden"
          >
            <BookAnnotationPage
              :book="book"
              :index="leafPages.back"
              :side="leafOnLeft ? 'right' : 'left'"
              :paragraphs="paragraphs"
              :page-count="pageCount"
            />
            <div
              data-shade="back"
              class="pointer-events-none absolute inset-0 rounded-[14px] bg-dark opacity-0"
            />
          </div>
        </div>
      </div>

      <div class="mt-3 flex items-center gap-4">
        <BaseIconButton
          label="Попередня сторінка"
          :disabled="!canPrev"
          @click="goPrev"
        >
          <UIcon
            name="i-lucide-chevron-left"
            class="size-6"
          />
        </BaseIconButton>
        <p
          class="min-w-28 bg-white text-center tabular-nums"
          :class="MONO_PILL"
        >
          {{ pageLabel }}
        </p>
        <BaseIconButton
          label="Наступна сторінка"
          :disabled="!canNext"
          @click="goNext"
        >
          <UIcon
            name="i-lucide-chevron-right"
            class="size-6"
          />
        </BaseIconButton>
      </div>
    </div>
  </dialog>
</template>
