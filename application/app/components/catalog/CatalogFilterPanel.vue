<script setup lang="ts">
// Вертикальний блок пошуку й фільтрів каталогу (FR-08, FR-09): пошук за назвою та автором, а під ним
// акордеон із секціями: наявність, жанри (кілька одразу), діапазон років видання.
// Жанри й межі років приходять з API (options); поки їх немає, секція жанрів не показується
const { options } = defineProps<{
  options: CatalogFilterOptions | null | undefined
}>()

const filters = defineModel<CatalogFilters>({ required: true })
/** Текст пошуку як є, без затримки: затримку перед запитом робить сторінка */
const search = defineModel<string>('search', { required: true })

/** Скільки жанрів видно до «Показати всі» */
const GENRES_COLLAPSED = 8
/** Рік застосовується після паузи у введенні: «2» чи «20» — ще не рік */
const YEAR_DEBOUNCE_MS = 500
const YEAR_MAX_LENGTH = 4

const titleId = useId()
const searchId = useId()
const yearFromId = useId()
const yearToId = useId()
const yearHintId = useId()

function update(patch: Partial<CatalogFilters>) {
  filters.value = { ...filters.value, ...patch }
}

const activeCount = computed(() => countCatalogFilters(filters.value))
const canReset = computed(() => activeCount.value > 0 || search.value.trim() !== '')

/** «Скинути» очищає весь блок: і фільтри, і пошук */
function resetAll() {
  search.value = ''
  filters.value = EMPTY_CATALOG_FILTERS
}

// Жанри

const showAllGenres = ref(false)

const genreOptions = computed<CatalogGenreOption[]>(() => {
  const known = options?.genres ?? []
  // Жанр з адреси, якого вже немає в каталозі (старе посилання), теж показуємо — щоб його можна було зняти
  const knownValues = new Set(known.map(option => option.value))
  const missing = filters.value.genre.filter(genre => !knownValues.has(genre)).map(value => ({ value, count: 0 }))
  return [...known, ...missing]
})

// Вибраний жанр видно й у згорнутому списку
const visibleGenres = computed(() => showAllGenres.value
  ? genreOptions.value
  : genreOptions.value.filter((option, index) => index < GENRES_COLLAPSED || filters.value.genre.includes(option.value)),
)
const canToggleGenres = computed(() => genreOptions.value.length > GENRES_COLLAPSED)
const isGenreLimitReached = computed(() => filters.value.genre.length >= CATALOG_GENRES_MAX)

function isGenreSelected(genre: string): boolean {
  return filters.value.genre.includes(genre)
}

function setGenre(genre: string, selected: boolean) {
  const others = filters.value.genre.filter(value => value !== genre)
  update({ genre: selected ? [...others, genre] : others })
}

// Роки. Поля — текст, у фільтр потрапляє лише коректний рік або порожнє значення

const fromYearText = ref(formatYear(filters.value.yearFrom))
const toYearText = ref(formatYear(filters.value.yearTo))
// Затримка спільна для обох полів: якщо поля очищено разом (скидання), фільтр отримає обидва значення одночасно.
// З окремими затримками перше поле оновилося б раніше, і старе значення другого знову потрапило б у фільтр
const yearTexts = computed(() => ({ from: fromYearText.value, to: toYearText.value }))
const debouncedYearTexts = useDebounced(yearTexts, YEAR_DEBOUNCE_MS)

function formatYear(year: number | undefined): string {
  return year === undefined ? '' : String(year)
}

/** Рік із поля: undefined — поле порожнє, null — введено не рік */
function parseYearInput(text: string): number | undefined | null {
  const value = text.trim()
  if (!value) return undefined
  if (!/^\d+$/.test(value)) return null
  const year = Number(value)
  return year >= BOOK_LIMITS.yearMin ? year : null
}

const yearFromInput = computed(() => parseYearInput(debouncedYearTexts.value.from))
const yearToInput = computed(() => parseYearInput(debouncedYearTexts.value.to))

const yearError = computed(() => {
  const from = yearFromInput.value
  const to = yearToInput.value
  if (from === null || to === null) return `Рік — число, не менше за ${BOOK_LIMITS.yearMin}`
  if (from !== undefined && to !== undefined && from > to) return 'Початковий рік більший за кінцевий'
  return null
})

/** Діапазон років — один фільтр, тож у позначці секції 1 або нічого */
const yearsBadge = computed(() => Number(filters.value.yearFrom !== undefined || filters.value.yearTo !== undefined))

const yearHint = computed(() => {
  if (yearError.value) return yearError.value
  const years = options?.years
  return years ? `У каталозі видання ${years.min}–${years.max} років` : ''
})

watch([yearFromInput, yearToInput], ([from, to]) => {
  if (yearError.value || from === null || to === null) return
  if (from === filters.value.yearFrom && to === filters.value.yearTo) return
  update({ yearFrom: from, yearTo: to })
})

// Роки змінилися ззовні (скидання, пілюля над списком) — оновлюємо поля
watch(() => filters.value.yearFrom, (year) => {
  if (parseYearInput(fromYearText.value) !== year) fromYearText.value = formatYear(year)
})
watch(() => filters.value.yearTo, (year) => {
  if (parseYearInput(toYearText.value) !== year) toYearText.value = formatYear(year)
})
</script>

<template>
  <section
    :aria-labelledby="titleId"
    class="flex flex-col gap-5 rounded-[20px] border-3 border-dark bg-white p-5 shadow-brutal-6"
  >
    <div class="flex min-h-7 items-center justify-between gap-3">
      <h2
        :id="titleId"
        class="flex items-center gap-2.5 font-display text-xl font-black uppercase"
      >
        Фільтри
        <span
          v-if="activeCount > 0"
          class="text-label-mono flex size-7 items-center justify-center rounded-full border-2 border-dark bg-yellow"
        >
          <span class="sr-only">активних:</span>
          {{ activeCount }}
        </span>
      </h2>
      <button
        v-if="canReset"
        type="button"
        class="font-semibold underline underline-offset-4"
        @click="resetAll"
      >
        Скинути
      </button>
    </div>

    <div role="search">
      <label
        :for="searchId"
        class="sr-only"
      >
        Пошук за назвою або автором
      </label>
      <BaseInput
        :id="searchId"
        v-model="search"
        type="search"
        size="md"
        placeholder="Назва або автор"
      />
    </div>

    <BaseAccordion>
      <BaseAccordionItem
        title="Наявність"
        :badge="Number(filters.available)"
      >
        <div class="-mx-2">
          <BaseCheckbox
            :model-value="filters.available"
            @update:model-value="update({ available: $event })"
          >
            Лише доступні
          </BaseCheckbox>
        </div>
      </BaseAccordionItem>

      <BaseAccordionItem
        v-if="genreOptions.length > 0"
        title="Жанр"
        :badge="filters.genre.length"
      >
        <div class="-mx-2 flex flex-col gap-0.5">
          <BaseCheckbox
            v-for="option in visibleGenres"
            :key="option.value"
            :model-value="isGenreSelected(option.value)"
            :disabled="isGenreLimitReached && !isGenreSelected(option.value)"
            @update:model-value="setGenre(option.value, $event)"
          >
            <span class="flex items-center justify-between gap-3">
              <span
                class="min-w-0 break-words"
                :class="{ 'font-bold': isGenreSelected(option.value) }"
              >
                {{ option.value }}
              </span>
              <span class="text-label-mono shrink-0 text-muted">
                <span class="sr-only">книг:</span>
                {{ option.count }}
              </span>
            </span>
          </BaseCheckbox>
        </div>
        <button
          v-if="canToggleGenres"
          type="button"
          class="mt-3 font-semibold underline underline-offset-4"
          :aria-expanded="showAllGenres"
          @click="showAllGenres = !showAllGenres"
        >
          {{ showAllGenres ? 'Згорнути' : `Показати всі (${genreOptions.length})` }}
        </button>
      </BaseAccordionItem>

      <BaseAccordionItem
        title="Рік видання"
        :badge="yearsBadge"
      >
        <div class="flex items-center gap-2">
          <label
            :for="yearFromId"
            class="sr-only"
          >
            Рік видання від
          </label>
          <BaseInput
            :id="yearFromId"
            v-model="fromYearText"
            size="md"
            inputmode="numeric"
            autocomplete="off"
            :maxlength="YEAR_MAX_LENGTH"
            :placeholder="options?.years ? `з ${options.years.min}` : 'з'"
            :invalid="Boolean(yearError)"
            :aria-describedby="yearHint ? yearHintId : undefined"
            class="min-w-0 flex-1"
          />
          <span
            aria-hidden="true"
            class="font-bold"
          >–</span>
          <label
            :for="yearToId"
            class="sr-only"
          >
            Рік видання до
          </label>
          <BaseInput
            :id="yearToId"
            v-model="toYearText"
            size="md"
            inputmode="numeric"
            autocomplete="off"
            :maxlength="YEAR_MAX_LENGTH"
            :placeholder="options?.years ? `по ${options.years.max}` : 'по'"
            :invalid="Boolean(yearError)"
            :aria-describedby="yearHint ? yearHintId : undefined"
            class="min-w-0 flex-1"
          />
        </div>
        <p
          v-if="yearHint"
          :id="yearHintId"
          class="mt-2 text-sm"
          :class="yearError ? 'font-semibold text-dark' : 'text-muted'"
          :aria-live="yearError ? 'polite' : undefined"
        >
          {{ yearHint }}
        </p>
      </BaseAccordionItem>
    </BaseAccordion>
  </section>
</template>
