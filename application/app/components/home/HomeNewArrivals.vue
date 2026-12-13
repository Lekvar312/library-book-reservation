<script setup lang="ts">
// Нещодавно додані книги на головній: кілька карток і перехід у каталог, відсортований так само
const { books } = defineProps<{
  books: CatalogBook[]
}>()

const titleId = useId()
const catalogLink = { path: PAGE_ROUTES.CATALOG, query: { sort: 'added' satisfies CatalogSort } }
const { openReservation: onReserve } = useReserveBook()
</script>

<template>
  <section
    class="main-container py-12 md:py-16"
    :aria-labelledby="titleId"
  >
    <div class="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between md:mb-10">
      <div>
        <p class="text-label-mono text-muted">
          Щойно на полицях
        </p>
        <h2
          :id="titleId"
          class="mt-2 font-display text-3xl font-black uppercase md:text-4xl"
        >
          Нові надходження
        </h2>
      </div>
      <BaseCta
        :to="catalogLink"
        variant="secondary"
        arrow
        class="self-start sm:self-auto"
      >
        Усі новинки
      </BaseCta>
    </div>

    <ul class="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
      <li
        v-for="book in books"
        :key="book.id"
      >
        <BookCard
          :book="book"
          heading-tag="h3"
          @reserve="onReserve"
        />
      </li>
    </ul>
  </section>
</template>
