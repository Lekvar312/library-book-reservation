<script setup lang="ts">
// Пілюля наявності книги: зелена «Доступно · N» або рожева «Немає в наявності».
// showTotal — показати й загальну кількість: «Доступно · 2 з 5» (на сторінці книги)
const { book, showTotal = false } = defineProps<{
  book: Pick<CatalogBook, 'availableCopies' | 'totalCopies'>
  showTotal?: boolean
}>()

const isAvailable = computed(() => book.availableCopies > 0)
</script>

<template>
  <p :class="[MONO_PILL, isAvailable ? 'bg-green' : 'bg-pink']">
    <template v-if="isAvailable">
      Доступно · {{ book.availableCopies }}<template v-if="showTotal">
        з {{ book.totalCopies }}
      </template>
    </template>
    <template v-else>
      Немає в наявності
    </template>
  </p>
</template>
