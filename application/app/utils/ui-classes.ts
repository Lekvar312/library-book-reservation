// Набори Tailwind-класів дизайн-системи «Необруталізм», спільні для кількох компонентів.
// Тримаємо їх у .ts, щоб Tailwind бачив класи повністю (сканує весь проєкт) і порядок правил не змінювався.

/** Товста темна рамка із заокругленням — основа кнопок, полів і повідомлень. */
export const BRUTAL_BORDER = 'rounded-xl border-3 border-dark'

/** Фокус з клавіатури: тінь 6 і напівпрозоре кільце. */
export const BRUTAL_FOCUS = 'focus:outline-none focus-visible:shadow-brutal-6 focus-visible:ring-3 focus-visible:ring-dark/30'

/** Розміри полів (BaseInput, BaseDropdown): lg — у формах, md — у панелях фільтрів над списками. */
export type ControlSize = 'md' | 'lg'

/** Відступи й шрифт поля за розміром. Висота: md — 50px, lg — 67px (з рамкою). */
export const CONTROL_SIZE_CLASSES: Record<ControlSize, string> = {
  md: 'px-4 py-2.5 text-base leading-[1.5]',
  lg: 'px-[18px] py-4 text-xl leading-[1.45]',
}

/** Неактивний стан: пунктирна рамка, приглушені кольори. */
export const BRUTAL_DISABLED
  = 'disabled:cursor-not-allowed disabled:border-dashed disabled:border-muted disabled:bg-primary-background disabled:text-muted'

/** Пілюля-мітка (жанр, наявність книги): моноширинний текст у заокругленій рамці. */
export const MONO_PILL = 'text-label-mono rounded-full border-2 border-dark px-3.5 py-2'

/**
 * Посилання, розтягнуте на весь найближчий relative-контейнер (картку): клікабельна вся картка,
 * а читач екрана чує одне посилання з назвою. Кнопки всередині картки — relative z-10, щоб лежали над ним.
 * Наведення на будь-яку точку картки підкреслює назву. Кільце фокусу — на картці (BOOK_LINK_CARD).
 */
export const STRETCHED_LINK
  = 'underline-offset-4 decoration-3 hover:underline after:absolute after:inset-0 after:content-[\'\'] focus:outline-none'

/** Картка з розтягнутим посиланням: кільце фокусу з клавіатури, як у кнопок. */
export const BOOK_LINK_CARD = 'has-[a:focus-visible]:ring-3 has-[a:focus-visible]:ring-dark/30'

/** Акцентні кольори тла (обкладинки без фото, плитки жанрів на головній). Повні назви класів — щоб Tailwind їх побачив */
export const ACCENT_BACKGROUNDS = ['bg-yellow', 'bg-pink', 'bg-green', 'bg-lilac', 'bg-orange'] as const
