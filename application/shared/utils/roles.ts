// Ролі користувачів. Кортеж USER_ROLES — єдине джерело: з нього будується enum у БД,
// тип сесії та підписи в інтерфейсі.

export const USER_ROLES = ['user', 'librarian', 'admin'] as const

export type UserRole = (typeof USER_ROLES)[number]

/** Іменовані ролі для порівнянь у коді (замість рядків на кшталт 'admin'). */
export const ROLE = {
  USER: 'user',
  LIBRARIAN: 'librarian',
  ADMIN: 'admin',
} as const satisfies Record<string, UserRole>

/** Українські назви ролей для інтерфейсу (NFR-14). */
export const ROLE_LABELS: Record<UserRole, string> = {
  user: 'Читач',
  librarian: 'Бібліотекар',
  admin: 'Адміністратор',
}

/** Персонал бібліотеки: обробляє резервування (FR-25 – FR-28). Адміністратор має всі права бібліотекаря. */
export const STAFF_ROLES = [ROLE.LIBRARIAN, ROLE.ADMIN] as const satisfies readonly UserRole[]

export function isStaffRole(role: UserRole | undefined): boolean {
  return role !== undefined && (STAFF_ROLES as readonly UserRole[]).includes(role)
}
