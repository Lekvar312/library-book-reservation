// Фото обкладинки книги, яке адміністратор завантажує у формі книги.
// Спільне для форми (перевірка до відправки) і сервера (server/utils/covers.ts).

const BYTES_PER_MEGABYTE = 1024 * 1024

/** Найбільший розмір фото обкладинки, МБ. */
export const COVER_MAX_MEGABYTES = 5
export const COVER_MAX_BYTES = COVER_MAX_MEGABYTES * BYTES_PER_MEGABYTE

/** Формати, які показують усі браузери. Сервер перевіряє сам вміст файлу, а не заявлений тип. */
export const COVER_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const
export type CoverMimeType = (typeof COVER_MIME_TYPES)[number]

/** Розширення тих самих форматів: за ними поле вибору пропускає файл, якому браузер не визначив тип. */
const COVER_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'] as const

/** Значення accept для поля вибору файлу: MIME-типи і розширення. */
export const COVER_ACCEPT = [...COVER_MIME_TYPES, ...COVER_EXTENSIONS].join(',')

/** Ім'я поля multipart-форми, у якому надходить файл. */
export const COVER_FORM_FIELD = 'cover'

export const COVER_ERRORS = {
  REQUIRED: 'Оберіть фото обкладинки',
  TOO_LARGE: `Фото завелике: не більше ${COVER_MAX_MEGABYTES} МБ`,
  UNSUPPORTED_TYPE: 'Підтримуються лише фото JPG, PNG або WebP',
} as const

function isCoverMimeType(type: string): type is CoverMimeType {
  return (COVER_MIME_TYPES as readonly string[]).includes(type)
}

/**
 * Перевірка обраного файлу до відправки: текст помилки або null.
 * Порожній file.type означає, що браузер не знає тип (буває з .webp), а не що файл поганий:
 * тоді формат перевірить сервер за вмістом файлу.
 */
export function validateCoverFile(file: { size: number, type: string }): string | null {
  if (file.type && !isCoverMimeType(file.type)) return COVER_ERRORS.UNSUPPORTED_TYPE
  if (file.size > COVER_MAX_BYTES) return COVER_ERRORS.TOO_LARGE
  return null
}
