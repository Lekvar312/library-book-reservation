// Набори Tailwind-класів дизайн-системи «Необруталізм», спільні для кількох компонентів.
// Тримаємо їх у .ts, щоб Tailwind бачив класи повністю (сканує весь проєкт) і порядок правил не змінювався.

/** Товста темна рамка із заокругленням — основа кнопок, полів і повідомлень. */
export const BRUTAL_BORDER = 'rounded-xl border-3 border-dark'

/**
 * Кільце фокусу з клавіатури — однакове в усіх інтерактивних елементах.
 * focus-visible:outline-none, а не focus:: інакше власне обведення компонентів Nuxt UI (focus-visible:outline-*) лишилося б
 */
export const FOCUS_RING = 'focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus'

/** Фокус кнопок з тінню (BaseCta, BaseIconButton): тінь 6 і кільце фокусу. */
export const BRUTAL_FOCUS = `${FOCUS_RING} focus-visible:shadow-brutal-6`

/** Картка: товста рамка, заокруглення 20px. Тінь і фон задає місце використання — вони різняться. */
export const BRUTAL_CARD = 'rounded-card border-3 border-dark'

/** Текстова кнопка-посилання («Скинути», «Вийти»): підкреслення і кільце фокусу. */
export const TEXT_BUTTON = `rounded-sm font-semibold underline underline-offset-4 ${FOCUS_RING}`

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
export const BOOK_LINK_CARD = 'has-[a:focus-visible]:ring-3 has-[a:focus-visible]:ring-focus'

/** Акцентні кольори тла (обкладинки без фото, плитки жанрів на головній). Повні назви класів — щоб Tailwind їх побачив */
export const ACCENT_BACKGROUNDS = ['bg-yellow', 'bg-pink', 'bg-green', 'bg-lilac', 'bg-orange'] as const
