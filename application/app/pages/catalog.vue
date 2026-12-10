<script setup lang="ts">
// Каталог книг (FR-06, FR-08): сітка карток, пошук за назвою та автором, нескінченний скрол.
// Першу порцію вантажить useApi (рендериться на сервері), наступні — loadMore, коли маркер під списком з'являється у вікні
useHead({ title: 'Каталог' })

const SEARCH_DEBOUNCE_MS = 300
const FIRST_PAGE = 1
/** Наступна порція починає вантажитися, коли до кінця списку лишається приблизно ряд карток */
const PRELOAD_MARGIN = '600px'
const LOAD_ERROR_FALLBACK = 'Спробуйте оновити сторінку'
const LOAD_MORE_ERROR_FALLBACK = 'Перевірте з’єднання і спробуйте ще раз'
const SEARCH_INPUT_ID = 'catalog-search'

const { $api } = useNuxtApp()

const search = ref('')
const debouncedSearch = useDebounced(search, SEARCH_DEBOUNCE_MS)

const { data, error, status } = await useApi(API_ROUTES.BOOKS, {
  query: { page: FIRST_PAGE, pageSize: CATALOG_PAGE_SIZE, q: debouncedSearch },
})

// Книги з наступних порцій
const moreBooks = ref<CatalogBook[]>([])
const nextPage = ref(FIRST_PAGE + 1)
const loadingMore = ref(false)
const loadMoreError = ref<unknown>(null)
/** Загальна кількість з найсвіжішої відповіді: каталог міг змінитися, поки користувач гортає */
const total = ref(data.value?.total ?? 0)
/**
 * Номер поточного списку. Новий пошук починає новий список, і відповідь,
 * що запізнилася зі старого, вже не додається до нового.
 */
let listGeneration = 0

// Прийшла перша порція (новий пошук) — починаємо список спочатку
watch(data, (value) => {
  listGeneration++
  moreBooks.value = []
  nextPage.value = FIRST_PAGE + 1
  loadingMore.value = false
  loadMoreError.value = null
  total.value = value?.total ?? 0
})

const books = computed(() => {
  const all = [...(data.value?.items ?? []), ...moreBooks.value]
  // Якщо між запитами книгу додали чи видалили, зсув сторінок може повторити книгу — показуємо її один раз
  const seen = new Set<number>()
  return all.filter((book) => {
    if (seen.has(book.id)) return false
    seen.add(book.id)
    return true
  })
})

const isFirstPageLoading = computed(() => status.value === 'pending')
const hasMore = computed(() => books.value.length < total.value)

async function loadMore() {
  if (loadingMore.value || !hasMore.value) return
  const generation = listGeneration
  loadingMore.value = true
  loadMoreError.value = null
  try {
    const response = await $api(API_ROUTES.BOOKS, {
      query: { page: nextPage.value, pageSize: CATALOG_PAGE_SIZE, q: debouncedSearch.value },
    })
    if (generation !== listGeneration) return
    moreBooks.value.push(...response.items)
    total.value = response.total
    // Порожня порція — книги закінчилися раніше, ніж обіцяв total (їх видалили): більше не просимо
    if (response.items.length === 0) total.value = books.value.length
    nextPage.value++
  }
  catch (loadError) {
    if (generation === listGeneration) loadMoreError.value = loadError
  }
  finally {
    if (generation === listGeneration) loadingMore.value = false
  }
}

// Маркер у вікні — вантажимо далі. Стежимо й за loadingMore: якщо після порції маркер усе ще видно
// (великий екран), IntersectionObserver вдруге не спрацює, а watch — так.
// Після помилки автоматично не повторюємо: користувач натискає «Спробувати ще»
const isEndVisible = useElementVisible(useTemplateRef('sentinel'), PRELOAD_MARGIN)
watch([isEndVisible, loadingMore, hasMore], ([visible, loading, more]) => {
  if (visible && !loading && more && !loadMoreError.value) loadMore()
})

// Резервування (FR-16+) ще не реалізоване: гість іде на вхід, решті — повідомлення.
// Коли з'явиться API резервувань, тут буде запит на його створення
const { loggedIn } = useUserSession()
const authModal = useAuthModal()
const toast = useToast()
const route = useRoute()

function onReserve(book: CatalogBook) {
  if (!loggedIn.value) {
    authModal.open('login', route.fullPath)
    return
  }
  toast.add({
    title: 'Резервування скоро з’явиться',
    description: `Книгу «${book.title}» поки не можна зарезервувати онлайн`,
    icon: 'i-lucide-clock',
  })
}
</script>

<template>
  <div class="main-container py-10 md:py-14">
    <div class="mb-8 flex flex-col gap-6 md:mb-10 md:flex-row md:items-end md:justify-between">
      <div>
        <h1 class="font-display text-4xl font-black uppercase md:text-5xl">
          Каталог
        </h1>
        <p
          v-if="data"
          class="mt-2 text-muted"
          aria-live="polite"
        >
          Знайдено книг: {{ total }}
        </p>
      </div>

      <div
        role="search"
        class="w-full md:max-w-md"
      >
        <label
          :for="SEARCH_INPUT_ID"
          class="sr-only"
        >
          Пошук за назвою або автором
        </label>
        <BaseInput
          :id="SEARCH_INPUT_ID"
          v-model="search"
          type="search"
          placeholder="Назва або автор"
        />
      </div>
    </div>

    <BaseAlert
      v-if="error"
      type="error"
    >
      Не вдалося завантажити каталог. {{ getApiErrorMessage(error, LOAD_ERROR_FALLBACK) }}
    </BaseAlert>

    <template v-else>
      <p
        v-if="!isFirstPageLoading && books.length === 0"
        class="py-16 text-center font-display text-xl font-bold"
      >
        {{ debouncedSearch ? 'Нічого не знайдено' : 'Каталог поки порожній' }}
      </p>

      <template v-else>
        <ul
          class="grid grid-cols-1 gap-6 transition-opacity sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          :class="{ 'opacity-60': isFirstPageLoading }"
          :aria-busy="isFirstPageLoading || loadingMore"
        >
          <li
            v-for="book in books"
            :key="book.id"
          >
            <BookCard
              :book="book"
              @reserve="onReserve"
            />
          </li>
        </ul>

        <!-- Маркер кінця списку для нескінченного скролу -->
        <div
          ref="sentinel"
          aria-hidden="true"
        />

        <div
          class="mt-10 flex flex-col items-center gap-4 text-center"
          aria-live="polite"
        >
          <template v-if="loadMoreError">
            <BaseAlert type="error">
              Не вдалося завантажити ще книги. {{ getApiErrorMessage(loadMoreError, LOAD_MORE_ERROR_FALLBACK) }}
            </BaseAlert>
            <BaseCta
              variant="secondary"
              @click="loadMore"
            >
              Спробувати ще
            </BaseCta>
          </template>
          <p
            v-else-if="loadingMore"
            class="text-label-mono"
          >
            Завантажуємо ще…
          </p>
          <p
            v-else-if="!hasMore && !isFirstPageLoading"
            class="text-label-mono text-muted"
          >
            Це всі книги
          </p>
        </div>
      </template>
    </template>
  </div>
</template>
