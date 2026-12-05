import type { H3Event } from 'h3'
import type { output, ZodType } from 'zod'

/**
 * Читає тіло запиту і перевіряє його схемою. Невалідні дані — 400 з першим повідомленням схеми.
 * @example const { email, password } = await readValidatedBodyOrThrow(event, loginSchema)
 */
export async function readValidatedBodyOrThrow<TSchema extends ZodType>(
  event: H3Event,
  schema: TSchema,
): Promise<output<TSchema>> {
  const parsed = await readValidatedBody(event, body => schema.safeParse(body))
  if (!parsed.success) {
    throw httpError(HTTP_STATUS.BAD_REQUEST, firstIssueMessage(parsed.error))
  }
  return parsed.data
}
