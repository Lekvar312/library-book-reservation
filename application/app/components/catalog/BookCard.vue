<script setup lang="ts">
// Картка книги в каталозі (Figma: Компоненти → Book Card).
// Верх — обкладинка (BookCover), низ — назва, автор, наявність і кнопка резервування.
// Назва — посилання на сторінку книги, розтягнуте на всю картку; кнопка резервування лежить над ним
const { book } = defineProps<{
  book: CatalogBook
}>()

const emit = defineEmits<{
  (e: 'reserve', book: CatalogBook): void
}>()

const isAvailable = computed(() => book.availableCopies > 0)
</script>

<template>
  <article
    class="relative flex h-full flex-col overflow-hidden rounded-[20px] border-3 border-dark bg-white shadow-brutal-6"
    :class="BOOK_LINK_CARD"
  >
    <BookCover
      :book="book"
      class="border-b-3 border-dark"
    />

    <div class="flex flex-1 flex-col p-6">
      <h2 class="line-clamp-2 font-display text-xl leading-[1.25] font-bold">
        <NuxtLink
          :to="bookPageRoute(book.id)"
          :class="STRETCHED_LINK"
        >
          {{ book.title }}
        </NuxtLink>
      </h2>
      <p class="mt-2 line-clamp-1 text-lg text-muted">
        {{ book.author }}<template v-if="book.year">
          · {{ book.year }}
        </template>
      </p>

      <!-- mt-auto притискає наявність і кнопку до низу: картки в ряду вирівняні незалежно від довжини назви -->
      <div class="mt-auto flex flex-col gap-5 pt-4">
        <BookAvailability
          :book="book"
          class="self-start"
        />

        <BaseCta
          class="relative z-10 w-full"
          :disabled="!isAvailable"
          :aria-label="`Зарезервувати «${book.title}»`"
          @click="emit('reserve', book)"
        >
          Зарезервувати
        </BaseCta>
      </div>
    </div>
  </article>
</template>
