<script setup lang="ts">
// Перший екран головної: заголовок, пошук (веде в каталог з ?q=…) і коротка статистика каталогу.
// Форма — звичайний GET на /catalog, тож пошук працює й до завантаження JS; з JS переходимо без перезавантаження
const { totalBooks, genresCount } = defineProps<{
  totalBooks?: number
  genresCount?: number
}>()

const searchId = useId()
const search = ref('')

function onSubmit() {
  const q = search.value.trim()
  navigateTo({ path: PAGE_ROUTES.CATALOG, query: { q: q || undefined } })
}

/** Декоративні «обкладинки» праворуч. Повні назви класів — щоб Tailwind їх побачив */
const DECOR_COVERS = [
  { word: 'Роман', number: '№ 014', classes: 'bg-lilac -rotate-6 left-0 top-10' },
  { word: 'Поезія', number: '№ 027', classes: 'bg-green rotate-3 left-1/4 top-0' },
  { word: 'Фентезі', number: '№ 042', classes: 'bg-yellow rotate-[9deg] right-0 top-16' },
] as const
</script>

<template>
  <section class="main-container grid items-center gap-12 py-12 md:py-20 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
    <div>
      <span
        class="inline-block bg-green"
        :class="MONO_PILL"
      >
        Бібліотека онлайн
      </span>

      <h1 class="mt-6 font-display text-4xl leading-[1.05] font-black uppercase sm:text-5xl xl:text-6xl">
        Знайди книгу.
        <span class="mt-2 inline-block rounded-xl border-3 border-dark bg-yellow px-3 py-1 shadow-primary-shadow">Зарезервуй.</span>
        <br>
        Забери в бібліотеці.
      </h1>

      <p class="mt-6 max-w-xl text-lg text-muted md:text-xl">
        Шукайте серед книг бібліотеки, дивіться, які є в наявності, і бронюйте примірник онлайн — без черг і дзвінків.
      </p>

      <form
        role="search"
        :action="PAGE_ROUTES.CATALOG"
        method="get"
        class="mt-8 max-w-2xl"
        @submit.prevent="onSubmit"
      >
        <label
          :for="searchId"
          class="text-label-mono mb-3 block"
        >
          Пошук книги
        </label>
        <div class="flex flex-col gap-3 sm:flex-row">
          <BaseInput
            :id="searchId"
            v-model="search"
            name="q"
            type="search"
            placeholder="Назва або автор"
            :maxlength="SEARCH_QUERY_MAX_LENGTH"
            class="min-w-0 flex-1"
          />
          <BaseCta
            type="submit"
            arrow
          >
            Знайти
          </BaseCta>
        </div>
      </form>

      <ul
        v-if="totalBooks || genresCount"
        class="mt-6 flex flex-wrap gap-3"
        aria-label="Каталог у цифрах"
      >
        <li
          v-if="totalBooks"
          class="bg-white"
          :class="MONO_PILL"
        >
          {{ pluralize(totalBooks, BOOK_FORMS) }} у каталозі
        </li>
        <li
          v-if="genresCount"
          class="bg-white"
          :class="MONO_PILL"
        >
          {{ pluralize(genresCount, GENRE_FORMS) }}
        </li>
      </ul>
    </div>

    <!-- Стопка «обкладинок» — лише оздоба, читачам екрана її не зачитуємо -->
    <div
      aria-hidden="true"
      class="relative mx-auto hidden h-[440px] w-full max-w-[480px] lg:block"
    >
      <div
        v-for="cover in DECOR_COVERS"
        :key="cover.word"
        class="absolute flex aspect-[3/4] w-[58%] flex-col justify-between rounded-[20px] border-3 border-dark p-6 shadow-brutal-6"
        :class="cover.classes"
      >
        <span class="text-label-mono self-end">{{ cover.number }}</span>
        <span class="font-display text-3xl leading-[1.05] font-black uppercase">{{ cover.word }}</span>
        <span class="text-label-mono">{{ APP_NAME }}</span>
      </div>
    </div>
  </section>
</template>
