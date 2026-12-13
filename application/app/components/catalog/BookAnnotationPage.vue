<script setup lang="ts">
// Одна сторінка розгорнутої книги в модалці анотації (BookAnnotationModal).
// Сторінка 0 — вихідні відомості (зворот титулу), далі — текст анотації.
// Текст не ділиться вручну: він ллється в CSS-колонки висотою зі сторінку, і кожна сторінка показує свою колонку.
// Так розбивка завжди точна для будь-якого шрифту й розміру екрана.
// Сторінку рендерять кілька разів (розворот, аркуш, що перегортається, вимірювач), тож для читачів екрана вона прихована:
// повний текст для них модалка дає окремо

const { book, index, side, paragraphs, pageCount } = defineProps<{
  book: BookDetails
  /** Номер сторінки з 0. Сторінки за межами книги — порожній папір */
  index: number
  /** left / right — половина розвороту, single — одна сторінка на вузькому екрані */
  side: 'left' | 'right' | 'single'
  paragraphs: string[]
  /** Усього сторінок разом зі сторінкою вихідних відомостей */
  pageCount: number
}>()

/** Відступ між колонками тексту. Той самий у CSS і в розрахунку зсуву */
const FLOW_GAP = '4rem'

/** Корінець книги — з боку, де сторінка зшита: тінь на папері й без рамки (лінію корінця малює модалка) */
const SIDE_CLASSES = {
  left: 'rounded-l-[14px] border-r-0 bg-linear-to-l from-dark/15 to-transparent to-12%',
  right: 'rounded-r-[14px] border-l-0 bg-linear-to-r from-dark/15 to-transparent to-12%',
  single: 'rounded-l-md rounded-r-[14px] bg-linear-to-r from-dark/10 to-transparent to-6%',
} as const

const { bookNumber } = useBookCover(() => book)

const isImprint = computed(() => index === 0)
const isBlank = computed(() => index < 0 || index >= pageCount)
/** Колонтитул, як у друкованих книгах: зліва автор, справа назва */
const runningHead = computed(() => (side === 'left' ? book.author : book.title))

const flowStyle = computed(() => ({
  columnGap: FLOW_GAP,
  // Колонка тексту має ширину сторінки, тож зсув на (index - 1) колонок показує потрібний шматок
  transform: `translateX(calc(${1 - index} * (100% + ${FLOW_GAP})))`,
}))

const imprint = computed(() => [
  { label: 'Жанр', value: book.genre },
  { label: 'Рік видання', value: book.year === null ? null : String(book.year) },
  { label: 'ISBN', value: book.isbn },
].filter(item => item.value))

const flow = useTemplateRef<HTMLElement>('flow')

/** Скільки сторінок займає текст анотації за поточного розміру сторінки */
function countTextPages(): number {
  const el = flow.value
  if (!el) return 1
  const gap = Number.parseFloat(getComputedStyle(el).columnGap) || 0
  return Math.max(1, Math.round((el.scrollWidth + gap) / (el.clientWidth + gap)))
}

defineExpose({ countTextPages })
</script>

<template>
  <div
    aria-hidden="true"
    class="relative flex size-full flex-col overflow-hidden border-3 border-dark bg-primary-background px-6 pt-5 pb-4 sm:px-9 sm:pt-7 sm:pb-5"
    :class="SIDE_CLASSES[side]"
  >
    <template v-if="!isBlank">
      <p
        class="text-label-mono flex min-h-4 text-[11px] text-muted"
        :class="side === 'left' ? 'justify-start' : 'justify-end'"
      >
        <span
          v-if="!isImprint"
          class="truncate"
        >{{ runningHead }}</span>
      </p>

      <div class="relative mt-4 min-h-0 flex-1 overflow-hidden">
        <!-- Зворот титулу: що це за видання -->
        <div
          v-if="isImprint"
          class="flex h-full flex-col"
        >
          <p class="text-label-mono text-muted">
            {{ bookNumber }}
          </p>
          <div class="my-auto py-6">
            <p class="font-display text-2xl leading-[1.1] font-black break-words sm:text-3xl">
              {{ book.title }}
            </p>
            <p class="mt-3 text-lg text-muted">
              {{ book.author }}
            </p>
          </div>
          <dl
            v-if="imprint.length"
            class="flex flex-col gap-1.5 border-t-2 border-dark pt-4"
          >
            <div
              v-for="item in imprint"
              :key="item.label"
              class="flex gap-3 text-sm"
            >
              <dt class="text-label-mono w-28 shrink-0 pt-px text-[11px] text-muted">
                {{ item.label }}
              </dt>
              <dd class="min-w-0 break-words">
                {{ item.value }}
              </dd>
            </div>
          </dl>
        </div>

        <!-- Текст анотації: колонки висотою зі сторінку, зайві обрізає overflow-hidden -->
        <div
          v-else
          ref="flow"
          class="absolute inset-0 columns-1 text-[15px] leading-[1.65] [column-fill:auto] sm:text-base"
          :style="flowStyle"
        >
          <p class="text-label-mono mb-5 break-after-avoid text-muted">
            Анотація
          </p>
          <p
            v-for="(paragraph, paragraphIndex) in paragraphs"
            :key="paragraphIndex"
            class="text-justify hyphens-auto"
            :class="paragraphIndex === 0
              ? 'first-letter:float-left first-letter:mt-1 first-letter:mr-2 first-letter:font-display first-letter:text-[3.4em] first-letter:leading-[0.8] first-letter:font-black'
              : 'indent-6'"
          >
            {{ paragraph }}
          </p>
          <p class="mt-6 text-center font-display text-lg text-muted">
            * * *
          </p>
        </div>
      </div>

      <p
        class="text-label-mono mt-3 flex min-h-4 text-[11px]"
        :class="side === 'left' ? 'justify-start' : 'justify-end'"
      >
        <span v-if="!isImprint">{{ index + 1 }}</span>
      </p>
    </template>
  </div>
</template>
