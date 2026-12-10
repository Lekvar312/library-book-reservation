/** Тривалість кешу фото: ім'я файлу нове при кожному завантаженні, тож вміст за адресою ніколи не змінюється. */
const COVER_CACHE_CONTROL = 'public, max-age=31536000, immutable'

/** Фото обкладинки з тому завантажень (публічне, як і каталог). */
export default defineEventHandler(async (event) => {
  const cover = await openCoverFile(getRouterParam(event, 'file') ?? '')
  if (!cover) {
    throw httpError(HTTP_STATUS.NOT_FOUND, ERROR_MESSAGES.COVER_NOT_FOUND)
  }

  setResponseHeaders(event, {
    'Content-Type': cover.mime,
    'Content-Length': String(cover.size),
    'Cache-Control': COVER_CACHE_CONTROL,
  })
  return sendStream(event, cover.stream)
})
