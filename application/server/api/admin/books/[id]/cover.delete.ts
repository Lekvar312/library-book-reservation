/** Прибирає фото обкладинки: книга знову показується з кольоровою обкладинкою. */
export default defineEventHandler(async (event) => {
  const { id } = await getValidatedParamsOrThrow(event, idParamsSchema)

  const previous = await setBookCover(id, null)
  if (previous) await removeCoverFile(previous)

  setResponseStatus(event, HTTP_STATUS.NO_CONTENT)
  return null
})
