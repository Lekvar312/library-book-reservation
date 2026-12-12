<script setup lang="ts">
import type { FormSubmitEvent } from '@nuxt/ui'
import type { BookData, EditableBook } from '#shared/utils/book-schemas'

// Додавання й редагування книги (FR-11, FR-12, FR-14). Без book — нова книга.
// Перевірка тією самою схемою, що й на сервері; помилки сервера з полем (зайнятий ISBN) — біля поля.
// Фото обкладинки надсилається окремим запитом після збереження книги: йому потрібен id нової книги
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
const COVER_ERROR_FALLBACK = 'Не вдалося оновити обкладинку. Спробуйте ще раз'
/** Рік без розділювача тисяч: 2019, а не «2 019» */
const PLAIN_NUMBER_FORMAT: Intl.NumberFormatOptions = { useGrouping: false }

interface BookFormState {
  title: string
  author: string
  genre: string
  year: number | null
  isbn: string
  description: string
  annotation: string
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
    annotation: source?.annotation ?? '',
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

// Обкладинка. Для книги з фото адміністратор явно обирає, що з ним зробити, і може передумати до збереження
/** keep — залишити поточне фото, replace — завантажити інше, remove — прибрати */
type CoverAction = 'keep' | 'replace' | 'remove'

const coverAction = ref<CoverAction>('keep')
const coverFile = ref<File | null | undefined>(null)
/** Поле вибору відкинуло файл за типом (перетягнули .gif чи .heic): без повідомлення це виглядало б як «нічого не сталося» */
const coverRejected = ref(false)
/** Помилка в обраному файлі: з нею фото не надсилаємо */
const coverFileError = computed(() => (coverFile.value ? validateCoverFile(coverFile.value) : null))
const coverError = computed(() =>
  coverFileError.value ?? (coverRejected.value ? COVER_ERRORS.UNSUPPORTED_TYPE : null),
)
const currentCoverSrc = computed(() => (book?.coverImage ? coverImageUrl(book.coverImage) : null))
/** Поле вибору файлу: у книги ще немає фото або його вирішили замінити */
const showCoverUpload = computed(() => currentCoverSrc.value === null || coverAction.value === 'replace')

function setCoverAction(action: CoverAction) {
  coverAction.value = action
  coverFile.value = null
  coverRejected.value = false
}

function onCoverSelected(file: File | null | undefined) {
  coverFile.value = file
  coverRejected.value = false
}

function onCoverRejected() {
  coverFile.value = null
  coverRejected.value = true
}

// Кожне відкриття починається з даних поточної книги (або порожньої форми) без старих помилок
watch(open, (isOpen) => {
  if (!isOpen) return
  Object.assign(state, toFormState(book))
  setCoverAction('keep')
  formError.value = ''
  form.value?.clear()
})

function saveBook(data: BookData) {
  return book
    ? $api(adminBookRoute(book.id), { method: 'PUT', body: data })
    : $api(API_ROUTES.ADMIN_BOOKS, { method: 'POST', body: data })
}

/** Завантажує нове фото або прибирає поточне. Повертає текст помилки, якщо не вдалося. */
async function saveCover(bookId: number): Promise<string | null> {
  try {
    if (showCoverUpload.value && coverFile.value) {
      const body = new FormData()
      body.append(COVER_FORM_FIELD, coverFile.value)
      await $api(adminBookCoverRoute(bookId), { method: 'PUT', body })
    }
    else if (coverAction.value === 'remove' && book?.coverImage) {
      await $api(adminBookCoverRoute(bookId), { method: 'DELETE' })
    }
    return null
  }
  catch (error) {
    return getApiErrorMessage(error, COVER_ERROR_FALLBACK)
  }
}

async function onSubmit(event: FormSubmitEvent<BookData>) {
  if (coverFileError.value) return
  formError.value = ''
  saving.value = true
  try {
    let saved: { id: number }
    try {
      saved = await saveBook(event.data)
    }
    catch (error) {
      const message = getApiErrorMessage(error, SAVE_ERROR_FALLBACK)
      const field = getApiErrorField(error)
      if (field) form.value?.setErrors([{ name: field, message }], field)
      else formError.value = message
      return
    }

    // Книгу вже збережено, тож форму закриваємо й при помилці з фото: повторна відправка створила б дубль
    const coverFailure = await saveCover(saved.id)
    if (coverFailure) {
      toast.add({
        title: isEdit.value ? 'Зміни збережено, але обкладинку не оновлено' : 'Книгу додано без обкладинки',
        description: coverFailure,
        color: 'warning',
        icon: 'i-lucide-image-off',
      })
    }
    else {
      toast.add({
        title: isEdit.value ? 'Зміни збережено' : 'Книгу додано',
        description: event.data.title,
        color: 'success',
        icon: 'i-lucide-check',
      })
    }
    open.value = false
    emit('saved')
  }
  finally {
    saving.value = false
  }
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
          label="Обкладинка"
          :error="coverError ?? undefined"
          class="sm:col-span-2"
        >
          <div
            v-if="showCoverUpload"
            class="flex flex-col items-start gap-2"
          >
            <UFileUpload
              :model-value="coverFile"
              :accept="COVER_ACCEPT"
              icon="i-lucide-image-up"
              label="Перетягніть фото сюди або натисніть, щоб обрати"
              :description="`JPG, PNG або WebP, до ${COVER_MAX_MEGABYTES} МБ`"
              :disabled="saving"
              class="min-h-40 w-full"
              @update:model-value="onCoverSelected"
              @reject="onCoverRejected"
            />
            <UButton
              v-if="currentCoverSrc"
              color="neutral"
              variant="link"
              icon="i-lucide-undo-2"
              :disabled="saving"
              @click="setCoverAction('keep')"
            >
              Залишити поточну обкладинку
            </UButton>
          </div>

          <div
            v-else
            class="flex items-end gap-4"
          >
            <img
              :src="currentCoverSrc ?? undefined"
              :alt="`Обкладинка книги «${book?.title}»`"
              class="h-40 w-28 rounded-md border border-default object-cover"
              :class="{ 'opacity-40 grayscale': coverAction === 'remove' }"
            >
            <div
              v-if="coverAction === 'remove'"
              class="flex flex-col items-start gap-2"
            >
              <p class="text-sm text-muted">
                Обкладинку буде прибрано після збереження
              </p>
              <UButton
                color="neutral"
                variant="outline"
                icon="i-lucide-undo-2"
                :disabled="saving"
                @click="setCoverAction('keep')"
              >
                Залишити обкладинку
              </UButton>
            </div>
            <div
              v-else
              class="flex flex-wrap gap-2"
            >
              <UButton
                color="neutral"
                variant="outline"
                icon="i-lucide-image-up"
                :disabled="saving"
                @click="setCoverAction('replace')"
              >
                Замінити
              </UButton>
              <UButton
                color="error"
                variant="outline"
                icon="i-lucide-trash-2"
                :disabled="saving"
                @click="setCoverAction('remove')"
              >
                Прибрати
              </UButton>
            </div>
          </div>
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

        <UFormField
          label="Анотація"
          name="annotation"
          help="Текст із самої книги. Кожен рядок — окремий абзац"
          class="sm:col-span-2"
        >
          <UTextarea
            v-model="state.annotation"
            :rows="5"
            autoresize
            :maxrows="12"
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
