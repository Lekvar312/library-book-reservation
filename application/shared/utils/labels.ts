// Українські назви ролей і статусів для інтерфейсу (NFR-14)

export const ROLE_LABELS = {
  user: 'Читач',
  librarian: 'Бібліотекар',
  admin: 'Адміністратор',
} as const

export const RESERVATION_STATUS_LABELS = {
  pending: 'Очікує',
  confirmed: 'Підтверджено',
  issued: 'Видано',
  returned: 'Повернено',
  cancelled: 'Скасовано',
  expired: 'Прострочено',
} as const
