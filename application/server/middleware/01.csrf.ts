// Захист від CSRF: запит, що змінює дані, має прийти зі сторінки цього ж сайту.
// Доповнює SameSite=lax у cookie сесії. Файли middleware виконуються за алфавітом, тому префікс 01.

const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

export default defineEventHandler((event) => {
  if (!STATE_CHANGING_METHODS.has(event.method)) return

  const { pathname } = getRequestURL(event)
  if (!isPathWithin(pathname, API_PREFIX)) return

  const sourceOrigin = getRequestSourceOrigin(getHeader(event, 'origin'), getHeader(event, 'referer'))
  // Браузер завжди додає Origin до таких запитів, тож без обох заголовків це не браузер (curl, інший сервер),
  // а CSRF можливий лише через браузер жертви
  if (!sourceOrigin) return

  if (sourceOrigin !== getServerOrigin(event)) {
    throw httpError(HTTP_STATUS.FORBIDDEN, ERROR_MESSAGES.CROSS_SITE_REQUEST)
  }
})
