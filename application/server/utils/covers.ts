import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { eq } from 'drizzle-orm'
import type { H3Event } from 'h3'
import { books } from '../db/schema'

// Фото обкладинок на диску. Каталог задає NUXT_UPLOADS_DIR; у Docker це том uploads (див. docker-compose.yml),
// тож файли переживають перезбірку й перезапуск контейнера. У БД (books.cover_image) — лише ім'я файлу.

const COVERS_SUBDIR = 'covers'

/** Запас поверх самого файлу на межі multipart і заголовки частини. */
const MULTIPART_OVERHEAD_BYTES = 64 * 1024
const MAX_UPLOAD_REQUEST_BYTES = COVER_MAX_BYTES + MULTIPART_OVERHEAD_BYTES

interface CoverFormat {
  mime: CoverMimeType
  extension: string
  /** Чи починається файл із сигнатури цього формату */
  matches: (data: Buffer) => boolean
}

const JPEG_SIGNATURE = Buffer.from([0xFF, 0xD8, 0xFF])
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A])

function startsWith(data: Buffer, signature: Buffer, offset = 0): boolean {
  return data.subarray(offset, offset + signature.length).equals(signature)
}

/** Формат визначаємо за першими байтами: розширенню й Content-Type від клієнта довіряти не можна. */
const COVER_FORMATS: readonly CoverFormat[] = [
  { mime: 'image/jpeg', extension: 'jpg', matches: data => startsWith(data, JPEG_SIGNATURE) },
  { mime: 'image/png', extension: 'png', matches: data => startsWith(data, PNG_SIGNATURE) },
  {
    mime: 'image/webp',
    extension: 'webp',
    // RIFF <розмір, 4 байти> WEBP
    matches: data => startsWith(data, Buffer.from('RIFF')) && startsWith(data, Buffer.from('WEBP'), 8),
  },
]

/** Ім'я, яке дає saveCoverFile: <uuid>.<розширення>. Інші імена (../, підкаталоги) не приймаються. */
const COVER_FILE_NAME = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}\.(?<extension>[a-z]+)$/

function findFormatByFileName(fileName: string): CoverFormat | undefined {
  const extension = COVER_FILE_NAME.exec(fileName)?.groups?.extension
  return COVER_FORMATS.find(format => format.extension === extension)
}

function coversDir(): string {
  return resolve(useRuntimeConfig().uploadsDir, COVERS_SUBDIR)
}

export interface CoverUpload {
  data: Buffer
  format: CoverFormat
}

/**
 * Читає фото з multipart-запиту (поле COVER_FORM_FIELD) і перевіряє розмір та формат.
 * Розмір перевіряється за Content-Length ще до читання тіла: тіло цілком потрапляє в пам'ять.
 */
export async function readCoverUpload(event: H3Event): Promise<CoverUpload> {
  // Без Content-Length (тіло частинами) розмір наперед невідомий; браузер для FormData його завжди надсилає.
  // Некоректне значення відхиляє ще HTTP-парсер Node, тож тут це завжди число
  const contentLength = getRequestHeader(event, 'content-length')
  if (contentLength === undefined) {
    throw httpError(HTTP_STATUS.LENGTH_REQUIRED, ERROR_MESSAGES.CONTENT_LENGTH_REQUIRED)
  }
  if (Number(contentLength) > MAX_UPLOAD_REQUEST_BYTES) {
    throw httpError(HTTP_STATUS.PAYLOAD_TOO_LARGE, COVER_ERRORS.TOO_LARGE)
  }

  const parts = await readMultipartFormData(event)
  const file = parts?.find(part => part.name === COVER_FORM_FIELD && part.filename !== undefined)
  if (!file || file.data.length === 0) {
    throw httpError(HTTP_STATUS.BAD_REQUEST, COVER_ERRORS.REQUIRED)
  }
  if (file.data.length > COVER_MAX_BYTES) {
    throw httpError(HTTP_STATUS.PAYLOAD_TOO_LARGE, COVER_ERRORS.TOO_LARGE)
  }

  const format = COVER_FORMATS.find(candidate => candidate.matches(file.data))
  if (!format) {
    throw httpError(HTTP_STATUS.UNSUPPORTED_MEDIA_TYPE, COVER_ERRORS.UNSUPPORTED_TYPE)
  }
  return { data: file.data, format }
}

/** Зберігає фото під новим унікальним іменем і повертає це ім'я. */
export async function saveCoverFile(upload: CoverUpload): Promise<string> {
  const dir = coversDir()
  await mkdir(dir, { recursive: true })
  const fileName = `${randomUUID()}.${upload.format.extension}`
  // wx: не перезаписувати наявний файл
  await writeFile(join(dir, fileName), upload.data, { flag: 'wx' })
  return fileName
}

/** Видаляє файл обкладинки. Помилку лише записує в лог: зайвий файл на диску не має зривати запит. */
export async function removeCoverFile(fileName: string): Promise<void> {
  if (!findFormatByFileName(fileName)) return
  try {
    await rm(join(coversDir(), fileName), { force: true })
  }
  catch (error) {
    console.warn(`Не вдалося видалити файл обкладинки ${fileName}`, error)
  }
}

export interface StoredCover {
  data: Buffer
  mime: CoverMimeType
}

/** Коди помилок fs, що означають «такого файлу немає» (видалено між запитами або це каталог). */
const MISSING_FILE_CODES = new Set(['ENOENT', 'EISDIR'])

function isMissingFileError(error: unknown): boolean {
  return error instanceof Error && 'code' in error && MISSING_FILE_CODES.has(String(error.code))
}

/**
 * Читає збережене фото цілком або повертає null, якщо такого файлу немає.
 * Не потік: фото не більше COVER_MAX_BYTES, а потік h3 не закриває, коли клієнт обриває запит,
 * і відкриті файли накопичувались би при кожному скасованому завантаженні картинки.
 */
export async function readStoredCover(fileName: string): Promise<StoredCover | null> {
  const format = findFormatByFileName(fileName)
  if (!format) return null

  try {
    return { data: await readFile(join(coversDir(), fileName)), mime: format.mime }
  }
  catch (error) {
    if (isMissingFileError(error)) return null
    throw error
  }
}

/**
 * Записує книзі нове фото обкладинки (null — прибрати) і повертає ім'я попереднього файлу, щоб його видалити.
 * Рядок книги заблоковано до кінця транзакції: при паралельній заміні жоден старий файл не залишиться на диску.
 */
export async function setBookCover(bookId: number, fileName: string | null): Promise<string | null> {
  return useDb().transaction(async (tx) => {
    const [book] = await tx
      .select({ coverImage: books.coverImage })
      .from(books)
      .where(eq(books.id, bookId))
      .for('update')
    if (!book) {
      throw httpError(HTTP_STATUS.NOT_FOUND, ERROR_MESSAGES.BOOK_NOT_FOUND)
    }

    await tx.update(books).set({ coverImage: fileName }).where(eq(books.id, bookId))
    return book.coverImage
  })
}
