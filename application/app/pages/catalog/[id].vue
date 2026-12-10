<script setup lang="ts">
// Сторінка книги (FR-07): обкладинка, назва, автор, жанр, рік, ISBN, опис і наявність примірників.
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

const route = useRoute()
const id = computed(() => Number(route.params.id))

const { data: book, error } = await useApi(() => bookRoute(id.value))

if (getApiErrorStatus(error.value) === HTTP_STATUS.NOT_FOUND) {
  throw createError({ statusCode: HTTP_STATUS.NOT_FOUND, statusMessage: NOT_FOUND_MESSAGE, fatal: true })
}

const isAvailable = computed(() => (book.value?.availableCopies ?? 0) > 0)

/** Характеристики книги для списку «назва — значення». Невідоме значення — прочерк */
const details = computed(() => {
  if (!book.value) return []
  const { author, genre, year, isbn, totalCopies } = book.value
  return [
    { label: 'Автор', value: author },
    { label: 'Жанр', value: genre ?? EMPTY_VALUE },
    { label: 'Рік видання', value: year === null ? EMPTY_VALUE : String(year) },
    { label: 'ISBN', value: isbn ?? EMPTY_VALUE, mono: isbn !== null },
    { label: 'Примірників у бібліотеці', value: String(totalCopies) },
  ]
})

const metaDescription = computed(() => {
  const description = book.value?.description?.trim()
  if (!description) return undefined
  return description.length > META_DESCRIPTION_LENGTH
    ? `${description.slice(0, META_DESCRIPTION_LENGTH - 1).trimEnd()}…`
    : description
})

useHead({ title: () => book.value?.title ?? 'Книга' })
useSeoMeta({ description: metaDescription })

const reserve = useReserveBook()
</script>

<template>
  <div class="main-container py-10 md:py-14">
    <NuxtLink
      :to="PAGE_ROUTES.CATALOG"
      class="text-label-mono mb-8 inline-flex items-center gap-2 underline-offset-4 hover:underline md:mb-10"
    >
      <UIcon
        name="i-lucide-arrow-left"
        class="size-4"
      />
      До каталогу
    </NuxtLink>

    <BaseAlert
      v-if="error || !book"
      type="error"
    >
      Не вдалося завантажити книгу. {{ getApiErrorMessage(error, LOAD_ERROR_FALLBACK) }}
    </BaseAlert>

    <article
      v-else
      class="grid grid-cols-1 gap-8 md:grid-cols-[minmax(0,2fr)_3fr] md:gap-10 lg:gap-14"
    >
      <!-- Обкладинка липка на широкому екрані: лишається поруч, поки читаєш довгий опис -->
      <div class="mx-auto w-full max-w-md md:sticky md:top-6 md:max-w-none md:self-start">
        <BookCover
          :book="book"
          size="page"
          class="overflow-hidden rounded-[20px] border-3 border-dark shadow-brutal-6"
        />
      </div>

      <div class="min-w-0">
        <p
          v-if="book.genre"
          class="mb-4 inline-block bg-white"
          :class="MONO_PILL"
        >
          {{ book.genre }}
        </p>

        <h1 class="font-display text-3xl leading-[1.1] font-black break-words md:text-5xl">
          {{ book.title }}
        </h1>
        <p class="mt-3 text-xl text-muted">
          {{ book.author }}<template v-if="book.year">
            · {{ book.year }}
          </template>
        </p>

        <div class="mt-8 flex flex-col gap-5 sm:flex-row sm:items-center">
          <BookAvailability
            :book="book"
            show-total
            class="self-start sm:self-auto"
          />
          <BaseCta
            arrow
            class="w-full sm:w-auto"
            :disabled="!isAvailable"
            @click="reserve(book)"
          >
            Зарезервувати
          </BaseCta>
        </div>

        <dl class="mt-10 overflow-hidden rounded-[20px] border-3 border-dark bg-white">
          <div
            v-for="item in details"
            :key="item.label"
            class="flex flex-col gap-1 border-b-2 border-dark/15 px-5 py-4 last:border-b-0 sm:flex-row sm:gap-6"
          >
            <dt class="text-label-mono shrink-0 pt-0.5 text-muted sm:w-56">
              {{ item.label }}
            </dt>
            <dd
              class="min-w-0 break-words"
              :class="{ 'font-mono': item.mono }"
            >
              {{ item.value }}
            </dd>
          </div>
        </dl>

        <section
          class="mt-10"
          aria-labelledby="book-description"
        >
          <h2
            id="book-description"
            class="font-display text-2xl font-bold"
          >
            Опис
          </h2>
          <p
            v-if="book.description?.trim()"
            class="mt-4 max-w-prose text-lg leading-relaxed whitespace-pre-line"
          >
            {{ book.description.trim() }}
          </p>
          <p
            v-else
            class="mt-4 text-muted"
          >
            Опису поки немає
          </p>
        </section>
      </div>
    </article>
  </div>
</template>
