<script setup lang="ts" generic="TSchema extends ZodType">
import type { output, ZodType } from 'zod'
import type { FormContext, FormErrors } from '~/composables/useFormContext'

// Базова форма: валідація zod-схемою, помилки полів (FormInput/PasswordInput беруть їх за name),
// стан відправки й загальна помилка запиту
const {
  schema,
  state,
  onSubmit,
  fallbackError = 'Не вдалося виконати запит. Спробуй ще раз',
} = defineProps<{
  schema: TSchema
  /** Реактивний об’єкт зі значеннями полів */
  state: Record<string, unknown>
  /**
   * Обробник валідних даних. Оголошений пропом, а не подією, щоб форма могла дочекатися його
   * й показати pending. Батько все одно пише `@submit="..."`
   */
  onSubmit?: (data: output<TSchema>, form: FormContext) => unknown
  /** Текст загальної помилки, якщо обробник кинув виняток без повідомлення */
  fallbackError?: string
}>()

const errors = ref<FormErrors>({})
const formError = ref('')
const pending = ref(false)

function setErrors(next: FormErrors) {
  errors.value = { ...errors.value, ...next }
}

function clearErrors() {
  errors.value = {}
  formError.value = ''
}

const context: FormContext = {
  errors: readonly(errors),
  pending: readonly(pending),
  setErrors,
  clearErrors,
}
provide(FORM_CONTEXT_KEY, context)

// Помилка поля зникає, щойно користувач почав його виправляти
watch(
  () => ({ ...state }),
  (next, prev) => {
    const editedFieldsWithError = new Set(
      Object.keys(next).filter(key => next[key] !== prev[key] && errors.value[key]),
    )
    if (!editedFieldsWithError.size) return
    errors.value = Object.fromEntries(
      Object.entries(errors.value).filter(([key]) => !editedFieldsWithError.has(key)),
    )
  },
)

async function handleSubmit() {
  if (pending.value) return
  clearErrors()

  const parsed = schema.safeParse(state)
  if (!parsed.success) {
    const next: FormErrors = {}
    for (const issue of parsed.error.issues) {
      // Показуємо лише першу помилку кожного поля верхнього рівня
      const [field] = issue.path
      if (typeof field === 'string' && !next[field]) next[field] = issue.message
    }
    errors.value = next
    return
  }

  if (!onSubmit) return
  pending.value = true
  try {
    await onSubmit(parsed.data, context)
  }
  catch (error) {
    formError.value = getApiErrorMessage(error, fallbackError)
  }
  finally {
    pending.value = false
  }
}

defineExpose({ setErrors, clearErrors, submit: handleSubmit })
</script>

<template>
  <form
    class="flex flex-col gap-5"
    novalidate
    :aria-busy="pending"
    @submit.prevent="handleSubmit"
  >
    <BaseAlert
      v-if="formError"
      type="error"
    >
      {{ formError }}
    </BaseAlert>

    <slot
      :errors="errors"
      :pending="pending"
    />

    <slot
      name="actions"
      :pending="pending"
    />
  </form>
</template>
