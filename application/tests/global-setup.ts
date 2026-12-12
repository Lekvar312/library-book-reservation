import { drizzle } from 'drizzle-orm/node-postgres'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import pg from 'pg'
import { databaseName, getTestDatabaseUrl } from './helpers/test-database-url'

/** Бази, до якої можна підключитися, щоб створити тестову: службова база PostgreSQL. */
const MAINTENANCE_DATABASE = 'postgres'

/** Створює тестову базу, якщо її немає, і застосовує до неї міграції. */
export async function setup() {
  const testUrl = getTestDatabaseUrl()
  const name = databaseName(testUrl)

  const maintenanceUrl = new URL(testUrl)
  maintenanceUrl.pathname = `/${MAINTENANCE_DATABASE}`
  const admin = new pg.Client({ connectionString: maintenanceUrl.toString() })
  await admin.connect()
  try {
    const { rowCount } = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [name])
    if (!rowCount) {
      await admin.query(`CREATE DATABASE ${pg.escapeIdentifier(name)}`)
    }
  }
  finally {
    await admin.end()
  }

  const pool = new pg.Pool({ connectionString: testUrl })
  try {
    await migrate(drizzle(pool), { migrationsFolder: 'server/db/migrations' })
  }
  finally {
    await pool.end()
  }
}
