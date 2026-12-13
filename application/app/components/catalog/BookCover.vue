<script setup lang="ts">
// Обкладинка книги: жанр, номер, назва й автор на кольоровому тлі (або завантажене фото, якщо є coverImage).
// card — верх картки в каталозі (BookCard), page — велика обкладинка на сторінці книги
const { book, size = 'card' } = defineProps<{
  book: CatalogBook
  size?: 'card' | 'page'
}>()

const { coverBackground, bookNumber, coverSrc, showPhoto, onCoverError } = useBookCover(() => book)

/** Класи для кожного розміру. Повні назви — щоб Tailwind їх побачив */
const SIZES = {
  card: { root: 'aspect-square p-6', title: 'text-[28px] line-clamp-4' },
  page: { root: 'aspect-[3/4] p-6 md:p-8', title: 'text-4xl md:text-5xl line-clamp-6' },
} as const
</script>

<template>
  <div
    class="relative flex flex-col"
    :class="[SIZES[size].root, showPhoto ? 'bg-dark' : coverBackground]"
  >
    <!-- На сторінці книги обкладинка — головне зображення, тож вантажимо його одразу -->
    <img
      v-if="showPhoto"
      :src="coverSrc ?? undefined"
      :alt="`Обкладинка книги «${book.title}»`"
      :loading="size === 'card' ? 'lazy' : undefined"
      :fetchpriority="size === 'page' ? 'high' : undefined"
      decoding="async"
      class="absolute inset-0 size-full object-cover"
      @error="onCoverError"
    >

    <!-- relative — щоб верхній рядок був над фото -->
    <div class="relative flex items-start justify-between gap-3">
      <span
        v-if="book.genre"
        class="min-w-0 truncate bg-white"
        :class="MONO_PILL"
      >
        {{ book.genre }}
      </span>
      <span
        class="text-label-mono ml-auto shrink-0 pt-2"
        :class="{ 'rounded-full bg-white px-2 py-1': showPhoto }"
      >
        {{ bookNumber }}
      </span>
    </div>

    <!-- Назва й автор на обкладинці дублюють текст поруч, тож читачам екрана їх не зачитуємо -->
    <template v-if="!showPhoto">
      <p
        aria-hidden="true"
        class="my-auto py-4 font-display leading-[1.05] font-black break-words"
        :class="SIZES[size].title"
      >
        {{ book.title }}
      </p>
      <p
        aria-hidden="true"
        class="text-label-mono truncate"
      >
        {{ book.author }}
      </p>
    </template>
  </div>
</template>
