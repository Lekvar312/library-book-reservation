<script setup lang="ts">
// Каталог книг (FR-06, FR-08, FR-09): сітка карток або список, пошук за назвою та автором, фільтри, сортування, нескінченний скрол.
// Першу порцію вантажить useApi (рендериться на сервері), наступні — loadMore, коли маркер під списком з'являється у вікні
useHead({ title: 'Каталог' })

const SEARCH_DEBOUNCE_MS = 300
const FIRST_PAGE = 1
/** Наступна порція починає вантажитися, коли до кінця списку лишається приблизно ряд карток */
const PRELOAD_MARGIN = '600px'
const LOAD_ERROR_FALLBACK = 'Спробуйте оновити сторінку'
const LOAD_MORE_ERROR_FALLBACK = 'Перевірте з’єднання і спробуйте ще раз'
const FILTERS_PANEL_ID = 'catalog-filters'

const SORT_OPTIONS = CATALOG_SORTS.map(value => ({ value, label: CATALOG_SORT_LABELS[value] }))

/** Вигляд каталогу: сітка карток або компактний список рядків */
const CATALOG_VIEWS = ['grid', 'list'] as const
type CatalogView = (typeof CATALOG_VIEWS)[number]
const DEFAULT_CATALOG_VIEW: CatalogView = 'grid'
const VIEW_OPTIONS = [
  { value: 'grid', label: 'Сітка', icon: 'i-lucide-layout-grid' },
  { value: 'list', label: 'Список', icon: 'i-lucide-list' },
] as const satisfies readonly { value: CatalogView, label: string, icon: string }[]
/** Класи списку книг для кожного вигляду. Повні назви — щоб Tailwind їх побачив. Поруч блок фільтрів, тож у сітці до 3 колонок */
const VIEW_LIST_CLASSES: Record<CatalogView, string> = {
  grid: 'grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3',
  list: 'flex flex-col gap-4',
}
const VIEW_COOKIE = 'catalog-view'
const VIEW_COOKIE_MAX_AGE = 60 * 60 * 24 * 365

const { $api } = useNuxtApp()
const route = useRoute()
const router = useRouter()

// Пошук теж живе в адресі (?q=…): з головної можна перейти одразу до результатів, посиланням можна поділитися.
// В адресу пишемо після паузи у введенні, щоб не міняти її на кожну літеру
function queryToSearch(value: unknown): string {
  return typeof value === 'string' ? value : ''
}
const search = ref(queryToSearch(route.query.q))
const debouncedSearch = useDebounced(search, SEARCH_DEBOUNCE_MS)
/** Запит, який зараз записаний в адресі нами: так відрізняємо власні зміни адреси від зовнішніх */
let searchInQuery = search.value.trim()

watch(debouncedSearch, (value) => {
  const q = value.trim()
  if (q === searchInQuery) return
  searchInQuery = q
  router.replace({ query: { ...route.query, q: q || undefined } })
})

// Адреса змінилась ззовні (клік «Каталог» у хедері прибрав ?q, «Назад») — поле пошуку йде за нею.
// Власні зміни пропускаємо, інакше літери, введені поки йде перехід, затерлися б
watch(
  () => route.query.q,
  (value) => {
    const q = queryToSearch(value).trim()
    if (q === searchInQuery) return
    searchInQuery = q
    search.value = q
  },
)

// Сортування живе в адресі (?sort=year-desc): посиланням можна поділитися, після оновлення сторінки порядок той самий.
// replace, а не push: кнопка «Назад» веде зі сторінки, а не перебирає варіанти сортування.
// Сортування за замовчуванням в адресу не пишемо, невідоме значення в адресі вважаємо ним
const sort = computed<CatalogSort>({
  get: () => parseCatalogSort(route.query.sort),
  set: (value) => {
    router.replace({ query: { ...route.query, sort: value === DEFAULT_CATALOG_SORT ? undefined : value } })
  },
})

// Вигляд — особисте налаштування, а не частина посилання, тож живе в cookie, а не в адресі.
// Cookie (не localStorage) читається й на сервері: сторінка одразу рендериться у вибраному вигляді, без стрибка.
// Невідоме значення в cookie вважаємо виглядом за замовчуванням
const viewCookie = useCookie<string>(VIEW_COOKIE, { maxAge: VIEW_COOKIE_MAX_AGE, sameSite: 'lax' })
const view = computed<CatalogView>({
  get: () => CATALOG_VIEWS.find(value => value === viewCookie.value) ?? DEFAULT_CATALOG_VIEW,
  set: (value) => {
    viewCookie.value = value
  },
})

const { filters, activeCount: activeFilterCount, reset: resetFilters } = useCatalogFilters()
/** Блок фільтрів на вузькому екрані відкривається кнопкою; на широкому він завжди поруч зі списком */
const filtersOpen = ref(false)

// Варіанти фільтрів (жанри, роки) не блокують сторінку: без них каталог працює, а блок жанрів просто не показується.
// Без await, але на сервері useApi однаково дочекається відповіді
const { data: filterOptions } = useApi(API_ROUTES.BOOK_FILTERS)

/** Пошук, сортування й фільтри — спільні для першої порції й наступних */
const listQuery = computed(() => ({
  pageSize: CATALOG_PAGE_SIZE,
  q: debouncedSearch.value,
  sort: sort.value,
  ...catalogFiltersQuery(filters.value),
}))

const { data, error, status } = await useApi(API_ROUTES.BOOKS, {
  query: computed(() => ({ ...listQuery.value, page: FIRST_PAGE })),
})

// Книги з наступних порцій
const moreBooks = ref<CatalogBook[]>([])
const nextPage = ref(FIRST_PAGE + 1)
const loadingMore = ref(false)
const loadMoreError = ref<unknown>(null)
/** Загальна кількість з найсвіжішої відповіді: каталог міг змінитися, поки користувач гортає */
const total = ref(data.value?.total ?? 0)
/**
 * Номер поточного списку. Новий пошук, фільтр чи сортування починає новий список, і відповідь,
 * що запізнилася зі старого, вже не додається до нового.
 */
let listGeneration = 0

// Прийшла перша порція (новий пошук, фільтр чи сортування) — починаємо список спочатку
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
const isFiltered = computed(() => Boolean(debouncedSearch.value) || activeFilterCount.value > 0)
/** Скільки всього застосовано в блоці пошуку й фільтрів: показуємо на кнопці, що відкриває його на вузькому екрані */
const panelActiveCount = computed(() => activeFilterCount.value + Number(search.value.trim() !== ''))

function resetSearchAndFilters() {
  search.value = ''
  resetFilters()
}
const hasMore = computed(() => books.value.length < total.value)

async function loadMore() {
  if (loadingMore.value || !hasMore.value) return
  const generation = listGeneration
  loadingMore.value = true
  loadMoreError.value = null
  try {
    const response = await $api(API_ROUTES.BOOKS, {
      query: { ...listQuery.value, page: nextPage.value },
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

const { openReservation: onReserve } = useReserveBook()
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

      <div class="flex gap-3">
        <BaseDropdown
          v-model="sort"
          :options="SORT_OPTIONS"
          label="Сортування"
          hide-label
          size="md"
          class="min-w-0 flex-1 sm:w-64 sm:flex-none"
        />

        <SegmentedControl
          v-model="view"
          :options="VIEW_OPTIONS"
          aria-label="Вигляд каталогу"
          size="md"
          icon-only
          class="shrink-0"
        />
      </div>
    </div>

    <BaseCta
      variant="secondary"
      class="mb-6 w-full lg:hidden"
      :aria-expanded="filtersOpen"
      :aria-controls="FILTERS_PANEL_ID"
      @click="filtersOpen = !filtersOpen"
    >
      {{ filtersOpen ? 'Сховати пошук і фільтри' : 'Пошук і фільтри' }}<template v-if="panelActiveCount > 0">
        · {{ panelActiveCount }}
      </template>
    </BaseCta>

    <div class="flex flex-col gap-8 lg:flex-row lg:items-start">
      <!-- Липкий на широкому екрані: фільтри під рукою, поки гортаєш список.
           Висота не більша за вікно, довший вміст прокручується всередині блоку -->
      <CatalogFilterPanel
        :id="FILTERS_PANEL_ID"
        v-model="filters"
        v-model:search="search"
        :options="filterOptions"
        class="lg:sticky lg:top-6 lg:max-h-[calc(100dvh-3rem)] lg:w-72 lg:shrink-0 lg:overflow-y-auto lg:overscroll-contain"
        :class="{ 'max-lg:hidden': !filtersOpen }"
      />

      <div class="min-w-0 flex-1">
        <CatalogFilterChips
          v-model="filters"
          class="mb-6"
        />

        <BaseAlert
          v-if="error"
          type="error"
        >
          Не вдалося завантажити каталог. {{ getApiErrorMessage(error, LOAD_ERROR_FALLBACK) }}
        </BaseAlert>

        <template v-else>
          <div
            v-if="!isFirstPageLoading && books.length === 0"
            class="flex flex-col items-center gap-5 py-16 text-center"
          >
            <p class="font-display text-xl font-bold">
              {{ isFiltered ? 'Нічого не знайдено' : 'Каталог поки порожній' }}
            </p>
            <template v-if="isFiltered">
              <p class="text-muted">
                Спробуйте змінити запит або прибрати частину фільтрів
              </p>
              <BaseCta
                variant="secondary"
                @click="resetSearchAndFilters"
              >
                Скинути пошук і фільтри
              </BaseCta>
            </template>
          </div>

          <template v-else>
            <ul
              class="transition-opacity"
              :class="[VIEW_LIST_CLASSES[view], { 'opacity-60': isFirstPageLoading }]"
              :aria-busy="isFirstPageLoading || loadingMore"
            >
              <li
                v-for="book in books"
                :key="book.id"
              >
                <BookRow
                  v-if="view === 'list'"
                  :book="book"
                  @reserve="onReserve"
                />
                <BookCard
                  v-else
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
    </div>
  </div>
</template>
