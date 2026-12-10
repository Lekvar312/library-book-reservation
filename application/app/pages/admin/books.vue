<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import type { EditableBook } from '#shared/utils/book-schemas'

definePageMeta({ layout: 'admin', middleware: 'admin' })
useHead({ title: 'Книги' })

const { $api } = useNuxtApp()
const toast = useToast()

const SEARCH_DEBOUNCE_MS = 300
const FIRST_PAGE = 1
const LOAD_ERROR_FALLBACK = 'Спробуйте оновити сторінку'
const DELETE_ERROR_FALLBACK = 'Не вдалося видалити книгу. Спробуйте ще раз'
/** Заповнювач для порожньої клітинки */
const EMPTY_CELL = '—'

const search = ref('')
const debouncedSearch = useDebounced(search, SEARCH_DEBOUNCE_MS)
const page = ref(FIRST_PAGE)

// Новий запит — з першої сторінки
watch(debouncedSearch, () => {
  page.value = FIRST_PAGE
})

const { data, error, status, refresh } = await useApi(API_ROUTES.ADMIN_BOOKS, {
  query: { page, pageSize: DEFAULT_PAGE_SIZE, q: debouncedSearch },
})

type AdminBook = NonNullable<typeof data.value>['items'][number]

// Після видалення останньої книги на сторінці — на останню наявну сторінку
watch(data, (value) => {
  if (!value || value.items.length > 0 || page.value === FIRST_PAGE) return
  page.value = Math.max(FIRST_PAGE, Math.ceil(value.total / value.pageSize))
})

const columns: TableColumn<AdminBook>[] = [
  { accessorKey: 'title', header: 'Книга' },
  { accessorKey: 'genre', header: 'Жанр' },
  { accessorKey: 'year', header: 'Рік' },
  { accessorKey: 'isbn', header: 'ISBN' },
  { id: 'copies', header: 'Вільно / усього' },
  { id: 'actions', header: () => h('span', { class: 'sr-only' }, 'Дії') },
]

const emptyText = computed(() => (debouncedSearch.value ? 'Нічого не знайдено' : 'Каталог порожній'))

// Форма додавання / редагування
const isFormOpen = ref(false)
const editedBook = ref<EditableBook | null>(null)

function openCreate() {
  editedBook.value = null
  isFormOpen.value = true
}

function openEdit(book: AdminBook) {
  editedBook.value = book
  isFormOpen.value = true
}

// Підтвердження видалення
const bookToDelete = ref<AdminBook | null>(null)
const deleting = ref(false)

const isDeleteOpen = computed({
  get: () => bookToDelete.value !== null,
  set: (value) => {
    if (!value && !deleting.value) bookToDelete.value = null
  },
})

async function confirmDelete() {
  const book = bookToDelete.value
  if (!book) return
  deleting.value = true
  try {
    await $api(adminBookRoute(book.id), { method: 'DELETE' })
    toast.add({ title: 'Книгу видалено', description: book.title, color: 'success', icon: 'i-lucide-check' })
  }
  catch (deleteError) {
    toast.add({
      title: 'Не вдалося видалити',
      description: getApiErrorMessage(deleteError, DELETE_ERROR_FALLBACK),
      color: 'error',
      icon: 'i-lucide-circle-alert',
    })
  }
  finally {
    deleting.value = false
    bookToDelete.value = null
  }
  await refresh()
}
</script>

<template>
  <UDashboardPanel id="admin-books">
    <template #header>
      <UDashboardNavbar title="Книги">
        <template #right>
          <UButton
            icon="i-lucide-plus"
            @click="openCreate"
          >
            Додати книгу
          </UButton>
        </template>
      </UDashboardNavbar>

      <UDashboardToolbar>
        <UInput
          v-model="search"
          icon="i-lucide-search"
          type="search"
          placeholder="Пошук за назвою або автором"
          aria-label="Пошук книг за назвою або автором"
          class="w-full max-w-sm"
        />
      </UDashboardToolbar>
    </template>

    <template #body>
      <UAlert
        v-if="error"
        color="error"
        variant="subtle"
        icon="i-lucide-circle-alert"
        title="Не вдалося завантажити книги"
        :description="getApiErrorMessage(error, LOAD_ERROR_FALLBACK)"
      />

      <template v-else>
        <UTable
          :data="data?.items ?? []"
          :columns="columns"
          :loading="status === 'pending'"
          :empty="emptyText"
          caption="Книги в каталозі"
          :ui="{ caption: 'sr-only' }"
        >
          <template #title-cell="{ row }">
            <div class="flex min-w-48 items-center gap-3 whitespace-normal">
              <img
                v-if="row.original.coverImage"
                :src="coverImageUrl(row.original.coverImage)"
                alt=""
                loading="lazy"
                class="h-12 w-8 shrink-0 rounded-sm object-cover"
              >
              <div>
                <p class="font-medium text-highlighted">
                  {{ row.original.title }}
                </p>
                <p class="text-muted">
                  {{ row.original.author }}
                </p>
              </div>
            </div>
          </template>
          <template #genre-cell="{ row }">
            {{ row.original.genre ?? EMPTY_CELL }}
          </template>
          <template #year-cell="{ row }">
            {{ row.original.year ?? EMPTY_CELL }}
          </template>
          <template #isbn-cell="{ row }">
            <span class="font-mono">{{ row.original.isbn ?? EMPTY_CELL }}</span>
          </template>
          <template #copies-cell="{ row }">
            <UBadge
              :color="row.original.availableCopies > 0 ? 'success' : 'error'"
              variant="subtle"
            >
              {{ row.original.availableCopies }} / {{ row.original.totalCopies }}
            </UBadge>
          </template>
          <template #actions-cell="{ row }">
            <div class="flex justify-end gap-1">
              <UButton
                icon="i-lucide-pencil"
                color="neutral"
                variant="ghost"
                :aria-label="`Редагувати «${row.original.title}»`"
                @click="openEdit(row.original)"
              />
              <UButton
                icon="i-lucide-trash-2"
                color="error"
                variant="ghost"
                :aria-label="`Видалити «${row.original.title}»`"
                @click="bookToDelete = row.original"
              />
            </div>
          </template>
        </UTable>

        <div
          v-if="data && data.total > data.pageSize"
          class="flex justify-center border-t border-default pt-4"
        >
          <UPagination
            v-model:page="page"
            :total="data.total"
            :items-per-page="data.pageSize"
          />
        </div>
      </template>

      <BookFormModal
        v-model:open="isFormOpen"
        :book="editedBook"
        @saved="refresh()"
      />

      <UModal
        v-model:open="isDeleteOpen"
        title="Видалити книгу?"
        :dismissible="!deleting"
      >
        <template #body>
          <p>
            Книгу «{{ bookToDelete?.title }}» буде видалено з каталогу разом з історією її завершених резервувань.
            Цю дію не можна скасувати.
          </p>
        </template>
        <template #footer>
          <div class="flex w-full justify-end gap-2">
            <UButton
              color="neutral"
              variant="ghost"
              :disabled="deleting"
              @click="isDeleteOpen = false"
            >
              Скасувати
            </UButton>
            <UButton
              color="error"
              icon="i-lucide-trash-2"
              :loading="deleting"
              @click="confirmDelete"
            >
              Видалити
            </UButton>
          </div>
        </template>
      </UModal>
    </template>
  </UDashboardPanel>
</template>
