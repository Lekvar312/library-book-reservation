<script setup lang="ts">
import type { NuxtError } from "#app";

const { error } = defineProps<{ error: NuxtError }>();

const title = computed(() => {
  switch (error.statusCode) {
    case 401:
      return "Потрібно увійти";
    case 403:
      return "Доступ заборонено";
    case 404:
      return "Сторінку не знайдено";
    default:
      return "Щось пішло не так";
  }
});

useHead({ title: title.value });
</script>
<template>
  <div class="flex min-h-screen flex-col items-center justify-center gap-6 bg-primary-background p-6 text-center text-dark">
    <p class="font-display text-7xl font-black">{{ error.statusCode }}</p>
    <h1 class="font-display text-2xl font-black uppercase">{{ title }}</h1>
    <p v-if="error.statusCode === 403" class="max-w-md text-muted">У вас немає прав для перегляду цієї сторінки.</p>
    <BaseCta @click="clearError({ redirect: '/' })">На головну</BaseCta>
  </div>
</template>
