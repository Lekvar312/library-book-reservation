import type { H3Event } from 'h3'
import { z, type output, type ZodType } from 'zod'

const INVALID_ID_MESSAGE = 'Невірний ідентифікатор'

/** Найбільше значення типу integer у PostgreSQL (serial): більше число БД відхилить помилкою, а не порожнім результатом */
const PG_INT_MAX = 2_147_483_647

/** Ідентифікатор запису в шляху: /api/admin/books/:id */
export const idParamsSchema = z.object({
  id: z.coerce
    .number({ error: INVALID_ID_MESSAGE })
    .int({ error: INVALID_ID_MESSAGE })
    .positive({ error: INVALID_ID_MESSAGE })
    .max(PG_INT_MAX, { error: INVALID_ID_MESSAGE }),
})

type SafeParseResult<T> = { success: true, data: T } | { success: false, error: z.ZodError }

/** Дані з успішної перевірки або 400 з першим повідомленням схеми. */
function unwrapOrThrow<T>(parsed: SafeParseResult<T>): T {
  if (!parsed.success) {
    throw httpError(HTTP_STATUS.BAD_REQUEST, firstIssueMessage(parsed.error))
  }
  return parsed.data
}

/**
 * Читає тіло запиту і перевіряє його схемою. Невалідні дані — 400 з першим повідомленням схеми.
 * @example const { email, password } = await readValidatedBodyOrThrow(event, loginSchema)
 */
export async function readValidatedBodyOrThrow<TSchema extends ZodType>(
  event: H3Event,
  schema: TSchema,
): Promise<output<TSchema>> {
  return unwrapOrThrow(await readValidatedBody(event, body => schema.safeParse(body)))
}

/**
 * Перевіряє query-параметри схемою. Невалідні — 400.
 * @example const { page, pageSize, q } = await getValidatedQueryOrThrow(event, listQuerySchema)
 */
export async function getValidatedQueryOrThrow<TSchema extends ZodType>(
  event: H3Event,
  schema: TSchema,
): Promise<output<TSchema>> {
  return unwrapOrThrow(await getValidatedQuery(event, query => schema.safeParse(query)))
}

/**
 * Перевіряє параметри шляху схемою. Невалідні — 400.
 * @example const { id } = await getValidatedParamsOrThrow(event, idParamsSchema)
 */
export async function getValidatedParamsOrThrow<TSchema extends ZodType>(
  event: H3Event,
  schema: TSchema,
): Promise<output<TSchema>> {
  return unwrapOrThrow(await getValidatedRouterParams(event, params => schema.safeParse(params)))
}
