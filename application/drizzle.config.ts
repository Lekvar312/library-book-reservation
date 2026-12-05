import { defineConfig } from 'drizzle-kit'

// Локально змінні беремо з .env; у Docker вони приходять через environment.
try {
  process.loadEnvFile()
}
catch {
  // .env відсутній — це нормально
}

const url = process.env.NUXT_DATABASE_URL
if (!url) {
  throw new Error('NUXT_DATABASE_URL не задано (див. .env.example)')
}

export default defineConfig({
  dialect: 'postgresql',
  schema: './server/db/schema.ts',
  out: './server/db/migrations',
  dbCredentials: { url },
  strict: true,
  verbose: true,
})
