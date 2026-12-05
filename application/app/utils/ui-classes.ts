// Набори Tailwind-класів дизайн-системи «Необруталізм», спільні для кількох компонентів.
// Тримаємо їх у .ts, щоб Tailwind бачив класи повністю (сканує весь проєкт) і порядок правил не змінювався.

/** Товста темна рамка із заокругленням — основа кнопок, полів і повідомлень. */
export const BRUTAL_BORDER = 'rounded-xl border-3 border-dark'

/** Фокус з клавіатури: тінь 6 і напівпрозоре кільце. */
export const BRUTAL_FOCUS = 'focus:outline-none focus-visible:shadow-brutal-6 focus-visible:ring-3 focus-visible:ring-dark/30'

/** Неактивний стан: пунктирна рамка, приглушені кольори. */
export const BRUTAL_DISABLED
  = 'disabled:cursor-not-allowed disabled:border-dashed disabled:border-muted disabled:bg-primary-background disabled:text-muted'
