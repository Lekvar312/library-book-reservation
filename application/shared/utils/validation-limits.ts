// Межі довжини полів. Спільні для схем валідації, підказок у формах і перевірки паролів у seed.

export const NAME_LENGTH = { min: 2, max: 100 } as const

/** Верхня межа захищає сервер: argon2 не повинен хешувати мегабайтні рядки. */
export const PASSWORD_LENGTH = { min: 8, max: 128 } as const

/** Максимальна довжина адреси за RFC 5321. */
export const EMAIL_MAX_LENGTH = 254
