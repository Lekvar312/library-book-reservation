import { DATABASE_URL_ENV, loadEnvFileIfPresent } from '../../server/db/env'

const TEST_DATABASE_URL_ENV = 'TEST_DATABASE_URL'
const TEST_DATABASE_SUFFIX = '_test'

/**
 * Адреса тестової бази: TEST_DATABASE_URL або NUXT_DATABASE_URL з іменем бази + «_test».
 * Тести очищають таблиці, тож базу без суфікса _test використовувати відмовляємося.
 */
export function getTestDatabaseUrl(): string {
  loadEnvFileIfPresent()
  const explicit = process.env[TEST_DATABASE_URL_ENV]
  const base = explicit ?? process.env[DATABASE_URL_ENV]
  if (!base) {
    throw new Error(`Задайте ${TEST_DATABASE_URL_ENV} або ${DATABASE_URL_ENV} (див. .env.example)`)
  }

  const url = new URL(base)
  if (!explicit) url.pathname = `${url.pathname}${TEST_DATABASE_SUFFIX}`
  if (!url.pathname.endsWith(TEST_DATABASE_SUFFIX)) {
    throw new Error(`Тестова база має закінчуватися на «${TEST_DATABASE_SUFFIX}», бо тести видаляють з неї дані`)
  }
  return url.toString()
}

/** Ім'я бази з адреси: postgres://.../library_test → library_test */
export function databaseName(url: string): string {
  return decodeURIComponent(new URL(url).pathname.slice(1))
}
