import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres'
import pg from 'pg'
import { DATABASE_URL_ENV } from '../db/env'
import * as schema from '../db/schema'

let instance: NodePgDatabase<typeof schema> | undefined

/** Єдиний екземпляр Drizzle на весь сервер (пул з'єднань створюється при першому зверненні). */
export function useDb() {
  if (!instance) {
    const { databaseUrl } = useRuntimeConfig()
    if (!databaseUrl) {
      throw new Error(`${DATABASE_URL_ENV} не задано`)
    }
    const pool = new pg.Pool({ connectionString: databaseUrl })
    instance = drizzle(pool, { schema })
  }
  return instance
}

export { schema }
