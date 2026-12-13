<script setup lang="ts">
// Календар резервування на сторінці книги: читач обирає період «з … по …» (цілі дні) і резервує.
// Основа — UCalendar з Nuxt UI, стилізований під «Необруталізм»: товсті темні рамки, жорсткі тіні,
// жовта смуга вибраного періоду з темними першим і останнім днями. Дні, на які зайняті всі примірники,
// заштриховані рожевим, і діапазон не може їх перетинати; помаранчева крапка — вільний лише частина примірників.
// Правила (найдовший період, як далеко наперед) приходять із сервера разом із доступністю.
// Коли книгу резервують чи повертають інші читачі, сервер повідомляє через WebSocket, і календар перечитується.
import { parseDate, type DateValue } from '@internationalized/date'
import type { DateRange } from 'reka-ui'

const { book } = defineProps<{
  book: Pick<BookDetails, 'id' | 'title'>
}>()

const LOAD_ERROR_FALLBACK = 'Спробуйте оновити сторінку'

/** Кнопки «попередній / наступний місяць» — як BaseIconButton, лише менші */
const MONTH_BUTTON = {
  color: 'neutral',
  variant: 'outline',
  class: [
    'size-10 justify-center rounded-xl border-3 border-dark bg-white text-dark ring-0',
    'shadow-primary-shadow transition-shadow hover:bg-yellow hover:shadow-brutal-6 active:shadow-none',
    'disabled:border-dashed disabled:border-muted disabled:bg-primary-background disabled:text-muted disabled:shadow-none',
    FOCUS_RING,
    // UButton сам малює обведення фокусу (focus-visible:outline-*), focus:outline-none його не перебиває
    'focus-visible:outline-none',
  ].join(' '),
} as const

/**
 * Вигляд частин UCalendar. Повні назви класів — щоб Tailwind їх побачив.
 * Стани дня ставить reka-ui атрибутами data-*: selected (у діапазоні), selection-start/-end (краї),
 * highlighted (попередній перегляд діапазону під курсором), today, unavailable, disabled, outside-view.
 * Краї діапазону — подвійний варіант (data-selection-start:data-selected:), щоб мати вищу специфічність
 * за загальний data-selected:
 */
const CALENDAR_UI = {
  root: 'w-full',
  header: 'gap-3',
  headingLabel: 'p-0 font-display text-lg font-black uppercase sm:text-xl',
  body: 'pt-5',
  grid: 'space-y-1.5',
  gridWeekDaysRow: 'mb-2',
  headCell: 'text-label-mono text-muted',
  gridRow: 'place-items-stretch',
  cell: 'text-base',
  cellTrigger: [
    'm-0 h-11 w-full rounded-lg font-semibold text-dark transition-colors sm:h-12',
    'focus-visible:z-10 focus-visible:outline-3 focus-visible:outline-dark/40',
    'hover:not-data-selected:bg-primary-background',
    // Сьогодні — рамка
    'data-today:not-data-selected:text-dark data-today:not-data-selected:ring-2 data-today:not-data-selected:ring-inset data-today:not-data-selected:ring-dark',
    // Дні всередині періоду — суцільна жовта смуга
    'data-selected:rounded-none data-selected:bg-yellow data-selected:text-dark',
    'data-highlighted:rounded-none data-highlighted:bg-yellow/60',
    'data-highlighted-start:rounded-l-lg data-highlighted-end:rounded-r-lg',
    // Перший і останній день — темні, як кнопка «Зарезервувати»
    'data-selection-start:data-selected:rounded-l-lg data-selection-start:data-selected:bg-dark data-selection-start:data-selected:text-yellow',
    'data-selection-end:data-selected:rounded-r-lg data-selection-end:data-selected:bg-dark data-selection-end:data-selected:text-yellow',
    // Усі примірники зайняті — рожева штриховка
    'data-unavailable:text-dark/50 data-unavailable:bg-[repeating-linear-gradient(135deg,var(--color-pink)_0_2px,transparent_2px_7px)]',
    'data-disabled:pointer-events-none data-disabled:text-muted/40 data-outside-view:text-muted/40',
  ].join(' '),
}

const realtime = useRealtimeStore()
const { reserve, isPending } = useReserveBook()

const { data: calendar, error, refresh } = await useApi(() => bookAvailabilityRoute(book.id))

// Інший читач зарезервував чи скасував — зайнятість днів змінилася
watch(() => realtime.bookRevisions[book.id], () => refresh())

const freeByDate = computed(() => new Map((calendar.value?.days ?? []).map(day => [day.date, day.free])))
const today = computed(() => (calendar.value ? parseDate(calendar.value.today) : undefined))
const lastDay = computed(() => {
  const days = calendar.value?.days
  return days?.length ? parseDate(days[days.length - 1]!.date) : undefined
})
const latestStart = computed(() =>
  calendar.value ? parseDate(latestStartDate(calendar.value)) : undefined,
)

// shallowRef: дати — екземпляри класів @internationalized/date, глибока реактивність їм не потрібна
const range = shallowRef<DateRange | null>(null)
/** Перший клік уже зроблено, кінець ще не обрано */
const startValue = shallowRef<DateValue | undefined>()

function freeOn(date: DateValue): number {
  return freeByDate.value.get(date.toString()) ?? 0
}

function isDateUnavailable(date: DateValue): boolean {
  return freeOn(date) === 0
}

/** Вільна лише частина примірників — показуємо крапку, щоб читач бачив, що книгу розбирають */
function isLimited(date: DateValue): boolean {
  const free = freeOn(date)
  return free > 0 && free < (calendar.value?.totalCopies ?? 0)
}

/** Почати період можна не пізніше latestStart; закінчити — пізніше, у межах найдовшого періоду */
function isDateDisabled(date: DateValue): boolean {
  if (startValue.value || !latestStart.value) return false
  return date.compare(latestStart.value) > 0
}

const selected = computed(() => {
  const { start, end } = range.value ?? {}
  if (!start || !end) return null
  return { startDate: start.toString(), endDate: end.toString() }
})

const selectedPeriod = computed(() =>
  selected.value ? formatPeriod(selected.value.startDate, selected.value.endDate) : null,
)
const selectedLength = computed(() =>
  selected.value ? pluralize(periodLength(selected.value.startDate, selected.value.endDate), DAY_FORMS) : null,
)

/** Запит резервування виконується: вибір періоду не змінюється, щоб після успіху не скинути новий */
const isSubmitting = computed(() => isPending(book.id))

const isFullyBooked = computed(() => calendar.value?.days.every(day => day.free === 0) ?? false)

function resetSelection() {
  range.value = null
  startValue.value = undefined
}

async function submit() {
  if (!selected.value) return
  const ok = await reserve(book, selected.value)
  if (ok) resetSelection()
  // Невдача (дні щойно зайняли) — показуємо свіжу доступність
  else await refresh()
}
</script>

<template>
  <div>
    <BaseAlert
      v-if="error"
      type="error"
    >
      Не вдалося завантажити календар. {{ getApiErrorMessage(error, LOAD_ERROR_FALLBACK) }}
    </BaseAlert>

    <template v-else-if="calendar">
      <div
        class="bg-white p-4 shadow-primary-shadow sm:p-6"
        :class="BRUTAL_CARD"
      >
        <UCalendar
          v-model="range"
          range
          color="neutral"
          size="lg"
          :ui="CALENDAR_UI"
          :prev-month="MONTH_BUTTON"
          :next-month="MONTH_BUTTON"
          prev-month-icon="i-lucide-arrow-left"
          next-month-icon="i-lucide-arrow-right"
          :min-value="today"
          :max-value="lastDay"
          :maximum-days="calendar.maxDays"
          :is-date-unavailable="isDateUnavailable"
          :is-date-disabled="isDateDisabled"
          :week-starts-on="1"
          :year-controls="false"
          :view-control="false"
          :readonly="isSubmitting"
          fixed-weeks
          @update:start-value="startValue = $event"
        >
          <template #day="{ day }">
            <span class="relative">
              {{ day.day }}
              <span
                v-if="isLimited(day)"
                aria-hidden="true"
                class="absolute -bottom-1.5 left-1/2 size-1.5 -translate-x-1/2 rounded-full bg-orange"
              />
            </span>
          </template>
        </UCalendar>

        <ul
          class="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t-2 border-dashed border-dark/30 pt-4 text-sm font-medium"
          aria-label="Позначення в календарі"
        >
          <li class="flex items-center gap-2">
            <span
              aria-hidden="true"
              class="flex h-4 w-8 overflow-hidden rounded border-2 border-dark"
            >
              <span class="w-1/3 bg-dark" />
              <span class="flex-1 bg-yellow" />
            </span>
            Вибраний період
          </li>
          <li class="flex items-center gap-2">
            <span
              aria-hidden="true"
              class="size-4 rounded border-2 border-dark bg-white"
            />
            Сьогодні
          </li>
          <li class="flex items-center gap-2">
            <span
              aria-hidden="true"
              class="flex size-4 items-center justify-center"
            >
              <span class="size-1.5 rounded-full bg-orange" />
            </span>
            Залишилось мало
          </li>
          <li class="flex items-center gap-2">
            <span
              aria-hidden="true"
              class="size-4 rounded border-2 border-dark bg-[repeating-linear-gradient(135deg,var(--color-pink)_0_2px,transparent_2px_5px)]"
            />
            Усі зайняті
          </li>
        </ul>
      </div>

      <p class="mt-3 text-sm text-muted">
        Щонайбільше {{ pluralize(calendar.maxDays, DAY_FORMS) }}, початок — не пізніше ніж за
        {{ pluralize(calendar.maxAdvanceDays, DAY_FORMS) }} від сьогодні.
      </p>

      <p
        v-if="isFullyBooked"
        class="mt-5 rounded-xl border-3 border-dark bg-pink px-4 py-3 font-medium"
      >
        На найближчі дні всі примірники зарезервовані. Зазирни пізніше: резервування скасовують.
      </p>

      <div class="mt-6 flex flex-col gap-4 rounded-xl border-3 border-dark bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div
          class="min-w-0"
          aria-live="polite"
        >
          <p class="text-label-mono text-muted">
            Вибраний період
          </p>
          <p
            v-if="selectedPeriod"
            class="mt-1 font-display text-lg leading-tight font-black"
          >
            {{ selectedPeriod }}
            <span class="text-muted">· {{ selectedLength }}</span>
          </p>
          <p
            v-else
            class="mt-1 font-medium"
          >
            Натисни перший і останній день у календарі
          </p>
        </div>

        <div class="flex shrink-0 items-center gap-4">
          <button
            v-if="selected && !isSubmitting"
            type="button"
            :class="TEXT_BUTTON"
            @click="resetSelection"
          >
            Скинути
          </button>
          <BaseCta
            variant="dark"
            arrow
            :disabled="!selected"
            :loading="isSubmitting"
            class="w-full sm:w-auto"
            @click="submit"
          >
            Зарезервувати
          </BaseCta>
        </div>
      </div>
    </template>
  </div>
</template>
