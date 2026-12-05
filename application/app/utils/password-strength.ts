import { PASSWORD_LENGTH } from '#shared/utils/validation-limits'

// Оцінка надійності пароля для підказки під полем (Figma: Form kit → Password Field).
// Лише підказка для користувача: обов'язкові вимоги перевіряє схема валідації.

/** Довжина, яка сама по собі заміняє вимогу про спецсимвол. */
const LONG_PASSWORD_LENGTH = 12

/** Кожен виконаний критерій додає один бал. */
const STRENGTH_CRITERIA: readonly ((password: string) => boolean)[] = [
  password => password.length >= PASSWORD_LENGTH.min,
  password => /\p{Ll}/u.test(password) && /\p{Lu}/u.test(password),
  password => /\d/.test(password),
  password => /[^\p{L}\d\s]/u.test(password) || password.length >= LONG_PASSWORD_LENGTH,
]

/** Рівні від 1 до 4 балів. Непорожній пароль завжди має щонайменше перший рівень. */
const STRENGTH_LEVELS = [
  { label: 'Слабкий пароль', color: 'bg-pink' },
  { label: 'Середній пароль', color: 'bg-orange' },
  { label: 'Добрий пароль', color: 'bg-green' },
  { label: 'Надійний пароль', color: 'bg-green' },
] as const

export const MAX_PASSWORD_STRENGTH_SCORE = STRENGTH_LEVELS.length

export interface PasswordStrength {
  /** Від 1 до MAX_PASSWORD_STRENGTH_SCORE */
  score: number
  label: string
  /** Клас кольору заповнених сегментів шкали */
  color: string
}

/** null для порожнього пароля — шкалу тоді не показуємо. */
export function getPasswordStrength(password: string): PasswordStrength | null {
  if (!password) return null

  const metCriteria = STRENGTH_CRITERIA.filter(isMet => isMet(password)).length
  const levelIndex = Math.max(0, metCriteria - 1)
  const level = STRENGTH_LEVELS[levelIndex] ?? STRENGTH_LEVELS[0]

  return { score: levelIndex + 1, ...level }
}
