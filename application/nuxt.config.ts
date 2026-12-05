import tailwindcss from "@tailwindcss/vite"
// https://nuxt.com/docs/api/configuration/nuxt-config

export default defineNuxtConfig({
  modules: ['@nuxt/eslint'],
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  css: ['~/assets/theme.css'],
  components: [{
    path: '~/components',
    pathPrefix: false
  }],

  runtimeConfig: {
    // Перевизначається змінною NUXT_DATABASE_URL під час запуску (у т.ч. в Docker)
    databaseUrl: '',
  },

  vite: {
    plugins: [tailwindcss()]
  }
})
