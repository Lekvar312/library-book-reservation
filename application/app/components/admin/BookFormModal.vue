<script setup lang="ts">
import type { FormSubmitEvent } from '@nuxt/ui'
import type { BookData, EditableBook } from '#shared/utils/book-schemas'

// Додавання й редагування книги (FR-11, FR-12, FR-14). Без book — нова книга.
// Перевірка тією самою схемою, що й на сервері; помилки сервера з полем (зайнятий ISBN) — біля поля
const { book = null } = defineProps<{
  book?: EditableBook | null
}>()

const open = defineModel<boolean>('open', { default: false })

const emit = defineEmits<{
  saved: []
}>()

const { $api } = useNuxtApp()
const toast = useToast()

const DEFAULT_COPIES = 1
const SAVE_ERROR_FALLBACK = 'Не вдалося зберегти книгу. Спробуйте ще раз'
/** Рік без розділювача тисяч: 2019, а не «2 019» */
const PLAIN_NUMBER_FORMAT: Intl.NumberFormatOptions = { useGrouping: false }

interface BookFormState {
  title: string
  author: string
  genre: string
  year: number | null
  isbn: string
  description: string
  coverUrl: string
  totalCopies: number | null
}

function toFormState(source: EditableBook | null): BookFormState {
  return {
    title: source?.title ?? '',
    author: source?.author ?? '',
    genre: source?.genre ?? '',
    year: source?.year ?? null,
    isbn: source?.isbn ?? '',
    description: source?.description ?? '',
    coverUrl: source?.coverUrl ?? '',
    totalCopies: source?.totalCopies ?? DEFAULT_COPIES,
  }
}

const formId = useId()
const form = useTemplateRef('form')
const state = reactive(toFormState(book))
const formError = ref('')
const saving = ref(false)

const isEdit = computed(() => book !== null)
/** Зарезервовані й видані примірники: загальна кількість не може бути меншою (FR-14) */
const takenCopies = computed(() => (book ? book.totalCopies - book.availableCopies : 0))
const copiesHint = computed(() =>
  takenCopies.value > 0 ? `Зарезервовано або видано: ${takenCopies.value}` : undefined,
)

// Кожне відкриття починається з даних поточної книги (або порожньої форми) без старих помилок
watch(open, (isOpen) => {
  if (!isOpen) return
  Object.assign(state, toFormState(book))
  formError.value = ''
  form.value?.clear()
})

async function onSubmit(event: FormSubmitEvent<BookData>) {
  formError.value = ''
  saving.value = true
  try {
    if (book) {
      await $api(adminBookRoute(book.id), { method: 'PUT', body: event.data })
    }
    else {
      await $api(API_ROUTES.ADMIN_BOOKS, { method: 'POST', body: event.data })
    }
  }
  catch (error) {
    const message = getApiErrorMessage(error, SAVE_ERROR_FALLBACK)
    const field = getApiErrorField(error)
    if (field) form.value?.setErrors([{ name: field, message }], field)
    else formError.value = message
    return
  }
  finally {
    saving.value = false
  }

  toast.add({
    title: isEdit.value ? 'Зміни збережено' : 'Книгу додано',
    description: event.data.title,
    color: 'success',
    icon: 'i-lucide-check',
  })
  open.value = false
  emit('saved')
}
</script>

<template>
  <UModal
    v-model:open="open"
    :title="isEdit ? 'Редагування книги' : 'Нова книга'"
    description="Поля з * обов’язкові"
    :dismissible="!saving"
    :ui="{ content: 'sm:max-w-2xl' }"
  >
    <template #body>
      <UForm
        :id="formId"
        ref="form"
        :schema="bookSchema"
        :state="state"
        :disabled="saving"
        class="grid gap-4 sm:grid-cols-2"
        @submit="onSubmit"
      >
        <UAlert
          v-if="formError"
          class="sm:col-span-2"
          color="error"
          variant="subtle"
          icon="i-lucide-circle-alert"
          :title="formError"
        />

        <UFormField
          label="Назва"
          name="title"
          required
          class="sm:col-span-2"
        >
          <UInput
            v-model="state.title"
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="Автор"
          name="author"
          required
          class="sm:col-span-2"
        >
          <UInput
            v-model="state.author"
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="Жанр"
          name="genre"
        >
          <UInput
            v-model="state.genre"
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="Рік видання"
          name="year"
        >
          <UInputNumber
            v-model="state.year"
            :min="BOOK_LIMITS.yearMin"
            :format-options="PLAIN_NUMBER_FORMAT"
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="ISBN"
          name="isbn"
          help="10 або 13 цифр, дефіси можна"
        >
          <UInput
            v-model="state.isbn"
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="Кількість примірників"
          name="totalCopies"
          required
          :help="copiesHint"
        >
          <UInputNumber
            v-model="state.totalCopies"
            :min="takenCopies"
            :max="BOOK_LIMITS.copiesMax"
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="Посилання на обкладинку"
          name="coverUrl"
          class="sm:col-span-2"
        >
          <UInput
            v-model="state.coverUrl"
            type="url"
            placeholder="https://"
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="Опис"
          name="description"
          class="sm:col-span-2"
        >
          <UTextarea
            v-model="state.description"
            :rows="4"
            autoresize
            class="w-full"
          />
        </UFormField>
      </UForm>
    </template>

    <template #footer>
      <div class="flex w-full justify-end gap-2">
        <UButton
          color="neutral"
          variant="ghost"
          :disabled="saving"
          @click="open = false"
        >
          Скасувати
        </UButton>
        <UButton
          type="submit"
          :form="formId"
          :loading="saving"
        >
          {{ isEdit ? 'Зберегти' : 'Додати' }}
        </UButton>
      </div>
    </template>
  </UModal>
</template>
