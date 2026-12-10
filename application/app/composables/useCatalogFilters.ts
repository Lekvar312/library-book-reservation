/**
 * Фільтри каталогу (FR-09) в адресі сторінки, як і сортування: посиланням можна поділитися,
 * після оновлення сторінки фільтри ті самі. replace, а не push: «Назад» веде зі сторінки, а не перебирає зміни фільтрів.
 * Невалідні значення в адресі не застосовуються (див. parseCatalogFilters)
 * @example const { filters, activeCount, reset } = useCatalogFilters()
 */
export function useCatalogFilters() {
  const route = useRoute()
  const router = useRouter()

  const filters = computed<CatalogFilters>({
    get: () => parseCatalogFilters(route.query),
    set: (value) => {
      router.replace({ query: { ...route.query, ...catalogFiltersQuery(value) } })
    },
  })

  const activeCount = computed(() => countCatalogFilters(filters.value))

  function reset() {
    filters.value = EMPTY_CATALOG_FILTERS
  }

  return { filters, activeCount, reset }
}
