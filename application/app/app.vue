<script setup lang="ts">
import { uk } from '@nuxt/ui/locale'

// Українська локаль для компонентів Nuxt UI (NFR-14): назви місяців і днів у календарі, тексти таблиць тощо
</script>

<template>
  <UApp :locale="uk">
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
