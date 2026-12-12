// Межі довжини полів. Спільні для схем валідації, підказок у формах і перевірки паролів у seed.

export const NAME_LENGTH = { min: 2, max: 100 } as const

/** Верхня межа захищає сервер: argon2 не повинен хешувати мегабайтні рядки. */
export const PASSWORD_LENGTH = { min: 8, max: 128 } as const

/** Максимальна довжина адреси за RFC 5321. */
export const EMAIL_MAX_LENGTH = 254

/** Межі полів книги (FR-15). */
export const BOOK_LIMITS = {
  titleMax: 300,
  authorMax: 200,
  genreMax: 100,
  descriptionMax: 5000,
  /** Анотація — коротший текст із самої книги (зворот титулу чи обкладинка) */
  annotationMax: 3000,
  /** Друкарство Гутенберга: старіших друкованих видань у бібліотеці не буде. */
  yearMin: 1450,
  copiesMax: 1000,
} as const

/** Межі пошукового запиту в списках. */
export const SEARCH_QUERY_MAX_LENGTH = 200
