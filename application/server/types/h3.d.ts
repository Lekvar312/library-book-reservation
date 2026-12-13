import type { User } from '../db/schema'

declare module 'h3' {
  interface H3EventContext {
    /**
     * Користувач, перевірений у server/middleware: адміністратор у /api/admin/** (02.admin-access.ts),
     * бібліотекар чи адміністратор у /api/librarian/** (03.staff-access.ts). В інших маршрутах відсутній
     */
    user?: User
  }
}

export {}
