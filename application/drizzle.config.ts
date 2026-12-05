import { defineConfig } from 'drizzle-kit'
import { loadDatabaseUrl } from './server/db/env'

export default defineConfig({
  dialect: 'postgresql',
  schema: './server/db/schema.ts',
  out: './server/db/migrations',
  dbCredentials: { url: loadDatabaseUrl() },
  strict: true,
  verbose: true,
})
