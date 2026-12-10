import type { User } from '../db/schema'

declare module 'h3' {
  interface H3EventContext {
    /** Адміністратор, перевірений у server/middleware/02.admin-access.ts (є лише в /api/admin/**) */
    user?: User
  }
}

export {}
