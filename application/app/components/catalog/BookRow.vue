<script setup lang="ts">
// Книга в каталозі у вигляді рядка списку — компактна альтернатива BookCard.
// Ліворуч мала обкладинка, далі жанр, назва, автор; праворуч наявність і кнопка резервування.
// На вузькому екрані наявність і кнопка переходять під назву.
// Назва — посилання на сторінку книги, розтягнуте на весь рядок; кнопка резервування лежить над ним
const { book } = defineProps<{
  book: CatalogBook
}>()

// reserve — кнопка «Зарезервувати»: веде до календаря на сторінці книги (період можна обрати й тоді,
// коли сьогодні вільних немає)
const emit = defineEmits<{
  (e: 'reserve', book: CatalogBook): void
}>()

const { coverBackground, bookNumber, coverSrc, showPhoto, onCoverError } = useBookCover(() => book)
</script>

<template>
  <article
    class="relative flex h-full overflow-hidden rounded-[20px] border-3 border-dark bg-white shadow-brutal-6"
    :class="BOOK_LINK_CARD"
  >
    <!-- Обкладинка тягнеться на всю висоту рядка; мінімальна висота — щоб не сплющилась при короткій назві -->
    <div
      class="relative min-h-32 w-24 shrink-0 border-r-3 border-dark sm:min-h-36 sm:w-32"
      :class="showPhoto ? 'bg-dark' : coverBackground"
    >
      <img
        v-if="showPhoto"
        :src="coverSrc ?? undefined"
        :alt="`Обкладинка книги «${book.title}»`"
        loading="lazy"
        decoding="async"
        class="absolute inset-0 size-full object-cover"
        @error="onCoverError"
      >
      <span
        v-else
        class="text-label-mono absolute top-3 left-3"
      >
        {{ bookNumber }}
      </span>
    </div>

    <div class="flex min-w-0 flex-1 flex-col gap-4 p-4 sm:p-6 md:flex-row md:items-center md:gap-6">
      <div class="min-w-0 flex-1">
        <p
          v-if="book.genre"
          class="text-label-mono mb-2 truncate text-muted"
        >
          {{ book.genre }}
        </p>
        <h2 class="line-clamp-2 font-display text-xl leading-[1.25] font-bold py-0.5">
          <NuxtLink
            :to="bookPageRoute(book.id)"
            :class="STRETCHED_LINK"
          >
            {{ book.title }}
          </NuxtLink>
        </h2>
        <p class="mt-1 line-clamp-1 text-lg text-muted">
          {{ book.author }}<template v-if="book.year">
            · {{ book.year }}
          </template>
        </p>
      </div>

      <div class="flex flex-col gap-3 sm:flex-row sm:items-center md:shrink-0">
        <BookAvailability
          :book="book"
          class="self-start whitespace-nowrap sm:self-auto"
        />

        <BaseCta
          size="sm"
          class="relative z-10 w-full sm:w-auto"
          :aria-label="`Зарезервувати «${book.title}»`"
          @click="emit('reserve', book)"
        >
          Зарезервувати
        </BaseCta>
      </div>
    </div>
  </article>
</template>
