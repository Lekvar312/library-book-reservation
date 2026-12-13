<script setup lang="ts">
// Головна: пошук, нові надходження, жанри і «Як це працює».
// Обидва запити йдуть паралельно й рендеряться на сервері. Якщо котрийсь не вдався, його секцію просто ховаємо:
// головна лишається робочою, а пошук і каталог доступні
useHead({ title: APP_NAME })

/** Скільки нових книг показуємо: один ряд карток на широкому екрані */
const NEW_BOOKS_COUNT = 4

const [{ data: newBooks }, { data: filterOptions }] = await Promise.all([
  useApi(API_ROUTES.BOOKS, { query: { pageSize: NEW_BOOKS_COUNT, sort: 'added' satisfies CatalogSort } }),
  useApi(API_ROUTES.BOOK_FILTERS),
])

const genres = computed(() => filterOptions.value?.genres ?? [])
</script>

<template>
  <div class="pb-12 md:pb-20">
    <HomeHero
      :total-books="newBooks?.total"
      :genres-count="genres.length"
    />

    <HomeNewArrivals
      v-if="newBooks?.items.length"
      :books="newBooks.items"
    />

    <HomeGenres
      v-if="genres.length"
      :genres="genres"
    />

    <HomeHowItWorks />
  </div>
</template>
