// https://nuxt.com/docs/api/configuration/nuxt-config

const SECONDS_PER_HOUR = 60 * 60
/** NFR-08: сесія діє 24 години */
const SESSION_MAX_AGE_SECONDS = 24 * SECONDS_PER_HOUR

/**
 * Базові заголовки безпеки для всіх відповідей.
 * CSP поки не задаємо: Nuxt вставляє інлайн-скрипти, для яких потрібні nonce — окрема задача.
 */
const SECURITY_HEADERS = {
  // Сайт не можна вбудувати в чужий iframe (захист від clickjacking)
  'X-Frame-Options': 'DENY',
  // Браузер не вгадує тип файлу, а довіряє Content-Type
  'X-Content-Type-Options': 'nosniff',
  // На сторонні сайти передається лише домен, без шляху й query
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  // Застосунку не потрібні камера, мікрофон і геолокація
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
}

export default defineNuxtConfig({
  // Nuxt UI сам підключає Tailwind CSS v4, окремий vite-плагін не потрібен
  modules: ['@nuxt/eslint', '@nuxt/ui', 'nuxt-auth-utils', '@pinia/nuxt'],

  components: [{
    path: '~/components',
    pathPrefix: false,
  }],
  devtools: { enabled: true },
  css: ['~/assets/theme.css'],

  ui: {
    // Шрифти локальні (theme.css), тож @nuxt/fonts не потрібен
    fonts: false,
    // Публічний сайт має одну світлу тему
    colorMode: false,
  },

  runtimeConfig: {
    // Перевизначається змінною NUXT_DATABASE_URL під час запуску (у т.ч. в Docker)
    databaseUrl: '',
    // Каталог для завантажених файлів (фото обкладинок). NUXT_UPLOADS_DIR; у Docker — том uploads
    uploadsDir: '.data/uploads',
    // NUXT_TRUST_PROXY=true — лише якщо сервер стоїть за власним reverse proxy,
    // інакше заголовки X-Forwarded-* може підробити будь-хто (див. server/utils/request.ts)
    trustProxy: false,
    session: {
      maxAge: SESSION_MAX_AGE_SECONDS,
    },
  },

  routeRules: {
    '/**': { headers: SECURITY_HEADERS },
  },
  compatibilityDate: '2025-07-15',

  nitro: {
    // WebSocket-канал сповіщень (server/routes/_ws.ts)
    experimental: { websocket: true },
  },

  eslint: {
    // Єдиний стиль коду для app/, server/ і shared/: одинарні лапки, без крапки з комою, відступ 2
    config: { stylistic: true },
  },
})
