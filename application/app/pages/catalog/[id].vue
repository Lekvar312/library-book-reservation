<script setup lang="ts">
// Сторінка книги (FR-07): обкладинка, назва, автор, жанр, рік, ISBN, опис, анотація і наявність примірників.
// Ліворуч — обкладинка з плитками (рік, примірники, анотація), праворуч — назва, опис, «Про видання» і резервування.
// Анотація відкривається в модалці, оформленій як розгорнута книга (BookAnnotationModal).
// Дані вантажить useApi (рендериться на сервері). Книги немає — сторінка 404 (app/error.vue)

// Нечисловий id у адресі — одразу 404, без запиту до API
definePageMeta({
  validate: route => /^\d+$/.test(String(route.params.id)),
})

const LOAD_ERROR_FALLBACK = 'Спробуйте оновити сторінку'
/** Скільки символів опису йде в meta description: пошуковики показують приблизно стільки */
const META_DESCRIPTION_LENGTH = 160
const EMPTY_VALUE = '—'
const NOT_FOUND_MESSAGE = 'Книгу не знайдено'

/** Плитка під обкладинкою: біла рамка з великим значенням і підписом */
const TILE = 'flex min-w-0 flex-col gap-1 rounded-xl border-3 border-dark px-4 py-3'
/** Картка в правій колонці */
const CARD = 'rounded-[20px] border-3 border-dark px-5 py-6 shadow-brutal-6 sm:px-8'

const route = useRoute()
const id = computed(() => Number(route.params.id))

const { data: book, error } = await useApi(() => bookRoute(id.value))

if (getApiErrorStatus(error.value) === HTTP_STATUS.NOT_FOUND) {
  throw createError({ statusCode: HTTP_STATUS.NOT_FOUND, statusMessage: NOT_FOUND_MESSAGE, fatal: true })
}

const isAvailable = computed(() => (book.value?.availableCopies ?? 0) > 0)
const description = computed(() => book.value?.description?.trim() || null)
const annotation = computed(() => book.value?.annotation?.trim() || null)
const isAnnotationOpen = ref(false)

/** Жанр у навігаційній стежці веде до каталогу з цим жанром у фільтрі */
const genreRoute = computed(() => {
  const genre = book.value?.genre
  if (!genre) return null
  return { path: PAGE_ROUTES.CATALOG, query: catalogFiltersQuery({ ...EMPTY_CATALOG_FILTERS, genre: [genre] }) }
})

/** Рядки «Про видання». Невідоме значення — прочерк */
const details = computed(() => {
  if (!book.value) return []
  const { author, genre, year, isbn } = book.value
  return [
    { label: 'Автор', value: author },
    { label: 'Жанр', value: genre ?? EMPTY_VALUE },
    { label: 'Рік видання', value: year === null ? EMPTY_VALUE : String(year) },
    { label: 'ISBN', value: isbn ?? EMPTY_VALUE, mono: isbn !== null },
  ]
})

const reserveNote = computed(() =>
  isAvailable.value
    ? 'Після підтвердження бібліотекарем книга чекатиме на тебе на видачі. Візьми з собою документ.'
    : 'Зараз усі примірники на руках. Зазирни пізніше: книгу можуть повернути будь-якого дня.',
)

const metaDescription = computed(() => {
  if (!description.value) return undefined
  return description.value.length > META_DESCRIPTION_LENGTH
    ? `${description.value.slice(0, META_DESCRIPTION_LENGTH - 1).trimEnd()}…`
    : description.value
})

useHead({ title: () => book.value?.title ?? 'Книга' })
useSeoMeta({ description: metaDescription })

const reserve = useReserveBook()
</script>

<template>
  <div class="main-container py-8 md:py-10">
    <nav
      aria-label="Навігаційна стежка"
      class="text-label-mono mb-8 md:mb-10"
    >
      <ol class="flex flex-wrap items-center gap-x-2 gap-y-1">
        <li>
          <NuxtLink
            :to="PAGE_ROUTES.CATALOG"
            class="inline-flex items-center gap-1.5 underline-offset-4 hover:underline"
          >
            <UIcon
              name="i-lucide-arrow-left"
              class="size-3.5"
            />
            Каталог
          </NuxtLink>
        </li>
        <li
          v-if="book?.genre && genreRoute"
          class="flex items-center gap-2"
        >
          <span
            aria-hidden="true"
            class="text-muted"
          >/</span>
          <NuxtLink
            :to="genreRoute"
            class="text-muted underline-offset-4 hover:text-dark hover:underline"
          >
            {{ book.genre }}
          </NuxtLink>
        </li>
        <li
          v-if="book"
          class="flex min-w-0 items-center gap-2"
        >
          <span
            aria-hidden="true"
            class="text-muted"
          >/</span>
          <span
            aria-current="page"
            class="truncate text-muted"
          >{{ book.title }}</span>
        </li>
      </ol>
    </nav>

    <BaseAlert
      v-if="error || !book"
      type="error"
    >
      Не вдалося завантажити книгу. {{ getApiErrorMessage(error, LOAD_ERROR_FALLBACK) }}
    </BaseAlert>

    <article
      v-else
      class="grid grid-cols-1 gap-10 md:grid-cols-[minmax(0,2fr)_3fr] lg:grid-cols-[minmax(0,5fr)_8fr] lg:gap-16"
    >
      <!-- Обкладинка липка на широкому екрані: лишається поруч, поки читаєш праву колонку -->
      <div class="mx-auto w-full max-w-md md:sticky md:top-6 md:max-w-none md:self-start">
        <BookCover
          :book="book"
          size="page"
          class="overflow-hidden rounded-[20px] border-3 border-dark shadow-brutal-6"
        />

        <ul class="mt-6 grid grid-cols-3 gap-3">
          <li
            v-if="book.year"
            :class="[TILE, 'bg-white']"
          >
            <span class="font-display text-xl leading-tight font-black">{{ book.year }}</span>
            <span class="text-label-mono truncate text-[11px] text-muted">Рік</span>
          </li>
          <li :class="[TILE, 'bg-white']">
            <span class="font-display text-xl leading-tight font-black">{{ book.totalCopies }}</span>
            <span class="text-label-mono truncate text-[11px] text-muted">{{ pluralWord(book.totalCopies, COPY_FORMS) }}</span>
          </li>
          <li
            v-if="annotation"
            class="flex"
          >
            <button
              type="button"
              aria-haspopup="dialog"
              class="w-full bg-yellow text-left shadow-primary-shadow transition-[background-color,box-shadow] hover:bg-pink hover:shadow-brutal-6 active:shadow-none"
              :class="[TILE, BRUTAL_FOCUS]"
              @click="isAnnotationOpen = true"
            >
              <span class="flex items-center gap-1.5 font-display text-xl leading-tight font-black">
                <UIcon
                  name="i-lucide-book-open"
                  class="size-5 shrink-0"
                />
                <span class="truncate">Анотація</span>
              </span>
              <span class="text-label-mono truncate text-[11px]">Гортати →</span>
            </button>
          </li>
        </ul>
      </div>

      <div class="min-w-0">
        <div class="flex flex-wrap gap-2">
          <BookAvailability
            :book="book"
            show-total
          />
          <p
            v-if="book.genre"
            class="bg-white"
            :class="MONO_PILL"
          >
            {{ book.genre }}
          </p>
        </div>

        <h1 class="mt-6 font-display text-4xl leading-none font-black tracking-[-0.02em] break-words md:text-6xl lg:text-7xl">
          {{ book.title }}
        </h1>
        <p class="mt-5 text-xl text-muted">
          {{ book.author }}<template v-if="book.year">
            · {{ book.year }}
          </template>
        </p>

        <p
          v-if="description"
          class="mt-7 max-w-[68ch] text-lg leading-relaxed whitespace-pre-line"
        >
          {{ description }}
        </p>
        <p
          v-else
          class="mt-7 text-muted"
        >
          Опису поки немає
        </p>

        <section
          class="mt-9 bg-white"
          :class="CARD"
          aria-labelledby="book-details"
        >
          <div class="flex items-baseline justify-between gap-4 border-b-3 border-dark pb-4">
            <h2
              id="book-details"
              class="font-display text-2xl font-black"
            >
              Про видання
            </h2>
            <p class="text-label-mono shrink-0 text-[11px] text-muted">
              {{ formatBookNumber(book.id) }}
            </p>
          </div>

          <dl>
            <div
              v-for="item in details"
              :key="item.label"
              class="flex flex-col gap-1 border-b-2 border-dark py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
            >
              <dt class="shrink-0 font-bold">
                {{ item.label }}
              </dt>
              <dd
                class="min-w-0 break-words sm:text-right"
                :class="{ 'font-mono': item.mono }"
              >
                {{ item.value }}
              </dd>
            </div>

            <div class="flex items-center justify-between gap-4 pt-4">
              <dt>
                <span class="block font-bold">Примірники</span>
                <span class="text-sm text-muted">вільно / усього</span>
              </dt>
              <dd class="flex shrink-0 items-center gap-4">
                <span
                  class="hidden sm:inline-block"
                  :class="[MONO_PILL, isAvailable ? 'bg-green' : 'bg-pink']"
                >
                  {{ isAvailable ? 'Можна забрати' : 'Усі на руках' }}
                </span>
                <span class="font-display text-xl font-black tabular-nums">
                  {{ book.availableCopies }} / {{ book.totalCopies }}
                </span>
              </dd>
            </div>
          </dl>
        </section>

        <section
          class="mt-8 bg-yellow"
          :class="CARD"
          aria-labelledby="book-reserve"
        >
          <h2
            id="book-reserve"
            class="font-display text-2xl font-black sm:text-3xl"
          >
            Зарезервувати примірник
          </h2>
          <p class="mt-5 rounded-xl border-3 border-dark bg-white px-4 py-3 font-medium">
            {{ reserveNote }}
          </p>
          <div class="mt-6 flex flex-col gap-3 sm:flex-row">
            <BaseCta
              variant="dark"
              arrow
              :disabled="!isAvailable"
              class="w-full sm:w-auto"
              @click="reserve(book)"
            >
              Зарезервувати
            </BaseCta>
          </div>
        </section>
      </div>
    </article>

    <BookAnnotationModal
      v-if="book?.annotation"
      v-model:open="isAnnotationOpen"
      :book="book"
    />
  </div>
</template>
