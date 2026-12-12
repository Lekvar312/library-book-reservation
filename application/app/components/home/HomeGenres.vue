<script setup lang="ts">
// Найбільші жанри каталогу плитками: клік веде в каталог з уже вибраним фільтром жанру (?genre=…)
const { genres } = defineProps<{
  genres: CatalogGenreOption[]
}>()

/** Скільки жанрів показуємо: два повні ряди на широкому екрані */
const GENRES_LIMIT = 8

const titleId = useId()

/** Жанри з найбільшою кількістю книг; за рівної кількості — порядок з API (за абеткою) */
const topGenres = computed(() => [...genres].sort((a, b) => b.count - a.count).slice(0, GENRES_LIMIT))

function genreLink(genre: string) {
  return { path: PAGE_ROUTES.CATALOG, query: { genre } }
}
</script>

<template>
  <section
    class="main-container py-12 md:py-16"
    :aria-labelledby="titleId"
  >
    <div class="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between md:mb-10">
      <div>
        <p class="text-label-mono text-muted">
          Що почитати
        </p>
        <h2
          :id="titleId"
          class="mt-2 font-display text-3xl font-black uppercase md:text-4xl"
        >
          Жанри
        </h2>
      </div>
      <BaseCta
        :to="PAGE_ROUTES.CATALOG"
        variant="secondary"
        arrow
        class="self-start sm:self-auto"
      >
        Увесь каталог
      </BaseCta>
    </div>

    <ul class="grid grid-cols-2 gap-4 md:gap-6 lg:grid-cols-4">
      <li
        v-for="(genre, index) in topGenres"
        :key="genre.value"
      >
        <NuxtLink
          :to="genreLink(genre.value)"
          class="flex h-full min-h-32 flex-col justify-between gap-4 rounded-[20px] border-3 border-dark p-5 shadow-primary-shadow transition-[box-shadow,translate] hover:-translate-y-0.5 hover:shadow-brutal-6 active:translate-y-0 active:shadow-none md:min-h-40 md:p-6"
          :class="[ACCENT_BACKGROUNDS[index % ACCENT_BACKGROUNDS.length], BRUTAL_FOCUS]"
        >
          <span class="font-display text-lg leading-[1.15] font-black break-words uppercase md:text-2xl">
            {{ genre.value }}
          </span>
          <span class="text-label-mono">{{ pluralize(genre.count, BOOK_FORMS) }}</span>
        </NuxtLink>
      </li>
    </ul>
  </section>
</template>
