<script setup lang="ts">
import type { NuxtError } from '#app'

const { error } = defineProps<{ error: NuxtError }>()

const ERROR_TITLES: Partial<Record<number, string>> = {
  [HTTP_STATUS.UNAUTHORIZED]: 'Потрібно увійти',
  [HTTP_STATUS.FORBIDDEN]: 'Доступ заборонено',
  [HTTP_STATUS.NOT_FOUND]: 'Сторінку не знайдено',
}
const DEFAULT_ERROR_TITLE = 'Щось пішло не так'

const title = computed(() => {
  const knownTitle = error.statusCode === undefined ? undefined : ERROR_TITLES[error.statusCode]
  return knownTitle ?? DEFAULT_ERROR_TITLE
})
const isForbidden = computed(() => error.statusCode === HTTP_STATUS.FORBIDDEN)

useHead({ title })
</script>

<template>
  <div class="flex min-h-screen flex-col items-center justify-center gap-6 bg-primary-background p-6 text-center text-dark">
    <p class="font-display text-7xl font-black">
      {{ error.statusCode }}
    </p>
    <h1 class="font-display text-2xl font-black uppercase">
      {{ title }}
    </h1>
    <p
      v-if="isForbidden"
      class="max-w-md text-muted"
    >
      У вас немає прав для перегляду цієї сторінки.
    </p>
    <BaseCta @click="clearError({ redirect: PAGE_ROUTES.HOME })">
      На головну
    </BaseCta>
  </div>
</template>
