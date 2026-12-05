// Читання змінних оточення для скриптів поза Nuxt (drizzle-kit, seed).
// Сам сервер Nuxt отримує їх через runtimeConfig.

export const DATABASE_URL_ENV = 'NUXT_DATABASE_URL'

/** Локально змінні беремо з .env; у Docker файлу немає — змінні приходять з environment. */
export function loadEnvFileIfPresent(): void {
  try {
    process.loadEnvFile()
  }
  catch {
    // .env відсутній — це нормально
  }
}

export function requireEnv(name: string): string {
  const value = process.env[name]
  if (!value) {
    throw new Error(`${name} не задано (див. .env.example)`)
  }
  return value
}

export function loadDatabaseUrl(): string {
  loadEnvFileIfPresent()
  return requireEnv(DATABASE_URL_ENV)
}
