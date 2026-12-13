import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

// Тести бізнес-логіки поза Nuxt (NFR-19). Тести резервувань працюють зі справжнім PostgreSQL
// в окремій базі *_test (див. tests/helpers/db.ts), бо перевіряють транзакції й блокування.

export default defineConfig({
  resolve: {
    alias: {
      '#shared': fileURLToPath(new URL('./shared', import.meta.url)),
    },
  },
  test: {
    include: ['tests/**/*.test.ts'],
    globalSetup: ['tests/global-setup.ts'],
    // Тести з БД очищають спільні таблиці, тож файли виконуються по черзі
    fileParallelism: false,
  },
})
