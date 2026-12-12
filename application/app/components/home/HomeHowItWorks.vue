<script setup lang="ts">
// «Як це працює»: три кроки від пошуку до книги в руках і заклик почати.
// Гостю пропонуємо створити акаунт (без нього резервувати не можна), користувачу — перейти в каталог
const { loggedIn } = useUserSession()
const authModal = useAuthModal()

const titleId = useId()

/** Кроки. Повні назви класів кольорів — щоб Tailwind їх побачив */
const STEPS = [
  {
    title: 'Знайдіть книгу',
    text: 'Шукайте за назвою чи автором, фільтруйте за жанром, роком і наявністю.',
    accent: 'bg-yellow',
  },
  {
    title: 'Зарезервуйте онлайн',
    text: 'Увійдіть в акаунт і натисніть «Зарезервувати» — примірник відкладуть для вас.',
    accent: 'bg-pink',
  },
  {
    title: 'Заберіть у бібліотеці',
    text: 'Коли бібліотекар підтвердить резервування, у вас буде 3 дні, щоб забрати книгу.',
    accent: 'bg-green',
  },
] as const
</script>

<template>
  <section
    class="main-container py-12 md:py-16"
    :aria-labelledby="titleId"
  >
    <p class="text-label-mono text-muted">
      Три кроки
    </p>
    <h2
      :id="titleId"
      class="mt-2 mb-8 font-display text-3xl font-black uppercase md:mb-10 md:text-4xl"
    >
      Як це працює
    </h2>

    <ol class="grid gap-6 md:grid-cols-3">
      <li
        v-for="(step, index) in STEPS"
        :key="step.title"
        class="flex flex-col gap-5 rounded-[20px] border-3 border-dark bg-white p-6 shadow-brutal-6 md:p-8"
      >
        <span
          aria-hidden="true"
          class="flex size-14 items-center justify-center rounded-xl border-3 border-dark font-display text-2xl font-black"
          :class="step.accent"
        >
          {{ index + 1 }}
        </span>
        <h3 class="font-display text-xl leading-[1.25] font-bold">
          {{ step.title }}
        </h3>
        <p class="text-lg text-muted">
          {{ step.text }}
        </p>
      </li>
    </ol>

    <div class="mt-12 flex flex-col items-start gap-6 rounded-[20px] border-3 border-dark bg-dark p-8 text-primary-background md:mt-16 md:flex-row md:items-center md:justify-between md:p-10">
      <div>
        <p class="font-display text-2xl leading-[1.15] font-black uppercase md:text-3xl">
          {{ loggedIn ? 'Час обрати наступну книгу' : 'Готові почати читати?' }}
        </p>
        <p class="mt-2 text-lg opacity-80">
          {{ loggedIn ? 'Увесь каталог з пошуком і фільтрами — в один клік.' : 'Акаунт потрібен, щоб резервувати книги. Це займе хвилину.' }}
        </p>
      </div>
      <BaseCta
        v-if="loggedIn"
        :to="PAGE_ROUTES.CATALOG"
        arrow
        class="shrink-0"
      >
        До каталогу
      </BaseCta>
      <BaseCta
        v-else
        arrow
        class="shrink-0"
        @click="authModal.open('register')"
      >
        Створити акаунт
      </BaseCta>
    </div>
  </section>
</template>
