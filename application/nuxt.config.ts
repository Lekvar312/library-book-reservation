// https://nuxt.com/docs/api/configuration/nuxt-config

export default defineNuxtConfig({
  // Nuxt UI сам підключає Tailwind CSS v4, окремий vite-плагін не потрібен
  modules: ['@nuxt/eslint', '@nuxt/ui', 'nuxt-auth-utils', '@pinia/nuxt'],
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  css: ['~/assets/theme.css'],
  components: [{
    path: '~/components',
    pathPrefix: false
  }],

  ui: {
    // Шрифти локальні (theme.css), тож @nuxt/fonts не потрібен
    fonts: false,
    // Публічний сайт має одну світлу тему
    colorMode: false,
  },

  runtimeConfig: {
    // Перевизначається змінною NUXT_DATABASE_URL під час запуску (у т.ч. в Docker)
    databaseUrl: '',
    session: {
      // NFR-08: сесія діє 24 години
      maxAge: 60 * 60 * 24,
    },
  },
})
