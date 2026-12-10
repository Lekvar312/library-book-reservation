<script setup lang="ts">
// Картка книги в каталозі (Figma: Компоненти → Book Card).
// Верх — «обкладинка»: жанр, номер, назва й автор на кольоровому тлі (або завантажене фото, якщо є coverImage).
// Низ — назва, автор, наявність і кнопка резервування
const { book } = defineProps<{
  book: CatalogBook
}>()

const emit = defineEmits<{
  (e: 'reserve', book: CatalogBook): void
}>()

/** Кольори обкладинки без фото. Повні назви класів — щоб Tailwind їх побачив */
const COVER_BACKGROUNDS = ['bg-yellow', 'bg-pink', 'bg-green', 'bg-lilac', 'bg-orange'] as const
/** № 042: номер книги завжди з трьох цифр, як у макеті */
const NUMBER_DIGITS = 3

// Колір за id: та сама книга завжди має той самий колір, сусідні — різні
const coverBackground = computed(() => COVER_BACKGROUNDS[book.id % COVER_BACKGROUNDS.length])
const bookNumber = computed(() => `№ ${String(book.id).padStart(NUMBER_DIGITS, '0')}`)

const coverSrc = computed(() => (book.coverImage ? coverImageUrl(book.coverImage) : null))

// Фото не завантажилось (файл зник із тому) — показуємо кольорову обкладинку замість значка зламаного зображення
const coverFailed = ref(false)
watch(coverSrc, () => {
  coverFailed.value = false
})
const showPhoto = computed(() => coverSrc.value !== null && !coverFailed.value)

const isAvailable = computed(() => book.availableCopies > 0)

/** Пілюлі «жанр» і «наявність»: моноширинний текст у заокругленій рамці */
const PILL = 'text-label-mono rounded-full border-2 border-dark px-3.5 py-2'
</script>

<template>
  <article class="flex h-full flex-col overflow-hidden rounded-[20px] border-3 border-dark bg-white shadow-brutal-6">
    <div
      class="relative flex aspect-square flex-col border-b-3 border-dark p-6"
      :class="showPhoto ? 'bg-dark' : coverBackground"
    >
      <img
        v-if="showPhoto"
        :src="coverSrc ?? undefined"
        :alt="`Обкладинка книги «${book.title}»`"
        loading="lazy"
        decoding="async"
        class="absolute inset-0 size-full object-cover"
        @error="coverFailed = true"
      >

      <!-- relative — щоб верхній рядок був над фото -->
      <div class="relative flex items-start justify-between gap-3">
        <span
          v-if="book.genre"
          class="min-w-0 truncate bg-white"
          :class="PILL"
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

      <!-- Назва й автор на обкладинці дублюють текст нижче, тож читачам екрана їх не зачитуємо -->
      <template v-if="!showPhoto">
        <p
          aria-hidden="true"
          class="my-auto line-clamp-4 py-4 font-display text-[28px] leading-[1.05] font-black break-words"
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

    <div class="flex flex-1 flex-col p-6">
      <h2 class="line-clamp-2 font-display text-xl leading-[1.25] font-bold">
        {{ book.title }}
      </h2>
      <p class="mt-2 line-clamp-1 text-lg text-muted">
        {{ book.author }}<template v-if="book.year">
          · {{ book.year }}
        </template>
      </p>

      <!-- mt-auto притискає наявність і кнопку до низу: картки в ряду вирівняні незалежно від довжини назви -->
      <div class="mt-auto flex flex-col gap-5 pt-4">
        <p
          class="self-start"
          :class="[PILL, isAvailable ? 'bg-green' : 'bg-pink']"
        >
          <template v-if="isAvailable">
            Доступно · {{ book.availableCopies }}
          </template>
          <template v-else>
            Немає в наявності
          </template>
        </p>

        <BaseCta
          class="w-full"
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
