/** Завантаження або заміна фото обкладинки (multipart, поле COVER_FORM_FIELD). Попередній файл видаляється. */
export default defineEventHandler(async (event) => {
  const { id } = await getValidatedParamsOrThrow(event, idParamsSchema)
  const upload = await readCoverUpload(event)
  const fileName = await saveCoverFile(upload)

  let previous: string | null
  try {
    previous = await setBookCover(id, fileName)
  }
  catch (error) {
    // Книгу не знайдено або БД недоступна — новий файл нікому не належить
    await removeCoverFile(fileName)
    throw error
  }

  if (previous) await removeCoverFile(previous)
  return { coverImage: fileName }
})
