<script setup lang="ts">
// Панель бібліотекаря (FR-25 – FR-28): усі резервування з пошуком, фільтром за статусом і пагінацією.
// Дії в рядку — переходи з RESERVATION_TRANSITIONS: підтвердити, видати (з першого дня періоду),
// прийняти повернення, скасувати.
// Скасування — з підтвердженням. Через WebSocket змінені рядки оновлюються на місці,
// а нові резервування з'являються на першій сторінці без перезавантаження.
import type { TableColumn } from '@nuxt/ui'
import type { ReservationStatus, StaffSettableStatus } from '#shared/utils/reservation-status'
import type { ReservationDto } from '#shared/utils/reservations'

definePageMeta({ layout: 'admin', middleware: 'staff' })
useHead({ title: 'Резервування' })

const { $api } = useNuxtApp()
const toast = useToast()
const realtime = useRealtimeStore()

const SEARCH_DEBOUNCE_MS = 300
const FIRST_PAGE = 1
const LOAD_ERROR_FALLBACK = 'Спробуйте оновити сторінку'
const UPDATE_ERROR_FALLBACK = 'Не вдалося змінити статус. Спробуйте ще раз'
/** Значення фільтра «усі статуси» (порожній рядок Select не приймає) */
const ALL_STATUSES = 'all'

const STATUS_FILTER_OPTIONS = [
  { value: ALL_STATUSES, label: 'Усі статуси' },
  ...RESERVATION_STATUSES.map(value => ({ value, label: RESERVATION_STATUS_LABELS[value] })),
]

/** Вигляд кнопок дій: скасування — небезпечна дія */
const ACTION_ICONS: Record<StaffSettableStatus, string> = {
  confirmed: 'i-lucide-check',
  issued: 'i-lucide-hand-helping',
  returned: 'i-lucide-undo-2',
  cancelled: 'i-lucide-x',
}

const search = ref('')
const debouncedSearch = useDebounced(search, SEARCH_DEBOUNCE_MS)
const statusFilter = ref<ReservationStatus | typeof ALL_STATUSES>('pending')
const statusQuery = computed(() => (statusFilter.value === ALL_STATUSES ? undefined : statusFilter.value))
const page = ref(FIRST_PAGE)

watch([debouncedSearch, statusFilter], () => {
  page.value = FIRST_PAGE
})

const { data, error, status, refresh } = await useApi(API_ROUTES.STAFF_RESERVATIONS, {
  query: { page, pageSize: DEFAULT_PAGE_SIZE, q: debouncedSearch, status: statusQuery },
})

const columns: TableColumn<ReservationDto>[] = [
  { id: 'book', header: 'Книга' },
  { id: 'user', header: 'Читач' },
  { id: 'period', header: 'Період' },
  { accessorKey: 'status', header: 'Статус' },
  { accessorKey: 'createdAt', header: 'Створено' },
  { accessorKey: 'expiresAt', header: 'Забрати до' },
  { id: 'actions', header: () => h('span', { class: 'sr-only' }, 'Дії') },
]

const isFiltered = computed(() => Boolean(debouncedSearch.value) || statusQuery.value !== undefined)
const emptyText = computed(() => (isFiltered.value ? 'Нічого не знайдено' : 'Резервувань ще немає'))

// Події WebSocket: змінений рядок — оновлюємо на місці; нове резервування — перечитуємо першу сторінку
watch(() => realtime.lastReservationChange, async (message) => {
  if (!message || !data.value) return
  const isOnPage = data.value.items.some(item => item.id === message.reservation.id)
  if (isOnPage) {
    data.value = { ...data.value, items: upsertReservation(data.value.items, message.reservation) }
  }
  else if (message.previousStatus === null && page.value === FIRST_PAGE) {
    await refresh()
  }
})

/** Дії, доступні для резервування в його поточному статусі */
function actionsFor(reservation: ReservationDto): StaffSettableStatus[] {
  return STAFF_SETTABLE_STATUSES.filter(target => canTransition(reservation.status, target))
}

/** Видати книгу можна з першого дня періоду (сервер перевіряє так само) */
function isActionTooEarly(reservation: ReservationDto, target: StaffSettableStatus): boolean {
  return target === 'issued' && libraryToday() < reservation.startDate
}

const updatingId = ref<number | null>(null)

async function changeStatus(reservation: ReservationDto, target: StaffSettableStatus) {
  updatingId.value = reservation.id
  try {
    const updated = await $api(staffReservationRoute(reservation.id), { method: 'PATCH', body: { status: target } })
    if (data.value) data.value = { ...data.value, items: upsertReservation(data.value.items, updated) }
    toast.add({
      title: `Статус: ${RESERVATION_STATUS_LABELS[updated.status]}`,
      description: `«${reservation.book.title}» — ${reservation.user.name}`,
      color: 'success',
      icon: 'i-lucide-check',
    })
  }
  catch (updateError) {
    toast.add({
      title: 'Не вдалося змінити статус',
      description: getApiErrorMessage(updateError, UPDATE_ERROR_FALLBACK),
      color: 'error',
      icon: 'i-lucide-circle-alert',
    })
  }
  finally {
    updatingId.value = null
  }
}

// Скасування потребує підтвердження
const pendingCancel = ref<ReservationDto | null>(null)
const isCancelling = computed(() => pendingCancel.value !== null && updatingId.value === pendingCancel.value.id)
const isConfirmOpen = computed({
  get: () => pendingCancel.value !== null,
  set: (value) => {
    if (!value && !isCancelling.value) pendingCancel.value = null
  },
})

function runAction(reservation: ReservationDto, target: StaffSettableStatus) {
  if (target === 'cancelled') {
    pendingCancel.value = reservation
    return
  }
  return changeStatus(reservation, target)
}

async function confirmCancel() {
  const reservation = pendingCancel.value
  if (!reservation) return
  await changeStatus(reservation, 'cancelled')
  pendingCancel.value = null
}
</script>

<template>
  <UDashboardPanel id="staff-reservations">
    <template #header>
      <UDashboardNavbar title="Резервування">
        <template #right>
          <UBadge
            :color="realtime.isConnected ? 'success' : 'neutral'"
            variant="subtle"
            :icon="realtime.isConnected ? 'i-lucide-radio' : 'i-lucide-wifi-off'"
          >
            {{ realtime.isConnected ? 'Оновлюється наживо' : 'Без оновлень наживо' }}
          </UBadge>
        </template>
      </UDashboardNavbar>

      <UDashboardToolbar>
        <div class="flex w-full flex-wrap gap-2">
          <UInput
            v-model="search"
            icon="i-lucide-search"
            type="search"
            placeholder="Пошук: читач, email або назва книги"
            aria-label="Пошук резервувань за читачем, email або назвою книги"
            class="w-full max-w-sm"
          />
          <USelect
            v-model="statusFilter"
            :items="STATUS_FILTER_OPTIONS"
            aria-label="Фільтр за статусом"
            class="w-44"
          />
        </div>
      </UDashboardToolbar>
    </template>

    <template #body>
      <UAlert
        v-if="error"
        color="error"
        variant="subtle"
        icon="i-lucide-circle-alert"
        title="Не вдалося завантажити резервування"
        :description="getApiErrorMessage(error, LOAD_ERROR_FALLBACK)"
      />

      <template v-else>
        <UTable
          :data="data?.items ?? []"
          :columns="columns"
          :loading="status === 'pending'"
          :empty="emptyText"
          caption="Резервування книг"
          :ui="{ caption: 'sr-only' }"
        >
          <template #book-cell="{ row }">
            <div class="min-w-48">
              <NuxtLink
                :to="bookPageRoute(row.original.book.id)"
                class="font-medium text-highlighted hover:underline"
              >
                {{ row.original.book.title }}
              </NuxtLink>
              <p class="text-muted">
                {{ row.original.book.author }}
              </p>
            </div>
          </template>
          <template #user-cell="{ row }">
            <div class="min-w-40">
              <p class="font-medium text-highlighted">
                {{ row.original.user.name }}
              </p>
              <p class="text-muted">
                {{ row.original.user.email }}
              </p>
            </div>
          </template>
          <template #status-cell="{ row }">
            <UBadge
              :color="RESERVATION_STATUS_BADGE_COLORS[row.original.status]"
              variant="subtle"
            >
              {{ RESERVATION_STATUS_LABELS[row.original.status] }}
            </UBadge>
          </template>
          <template #period-cell="{ row }">
            <span class="whitespace-nowrap">{{ formatPeriod(row.original.startDate, row.original.endDate) }}</span>
          </template>
          <template #createdAt-cell="{ row }">
            {{ formatReservationDateTime(row.original.createdAt) }}
          </template>
          <template #expiresAt-cell="{ row }">
            <template v-if="row.original.status === 'confirmed' && row.original.expiresAt">
              {{ formatReservationDateTime(row.original.expiresAt) }}
            </template>
            <span
              v-else
              class="text-muted"
            >—</span>
          </template>
          <template #actions-cell="{ row }">
            <div class="flex justify-end gap-2">
              <UButton
                v-for="target in actionsFor(row.original)"
                :key="target"
                :icon="ACTION_ICONS[target]"
                :color="target === 'cancelled' ? 'error' : 'neutral'"
                :variant="target === 'cancelled' ? 'ghost' : 'outline'"
                size="sm"
                :loading="updatingId === row.original.id && target !== 'cancelled'"
                :disabled="updatingId === row.original.id || isActionTooEarly(row.original, target)"
                :title="isActionTooEarly(row.original, target) ? `Видати можна з ${formatIsoDate(row.original.startDate)}` : undefined"
                @click="runAction(row.original, target)"
              >
                {{ STAFF_ACTION_LABELS[target] }}
              </UButton>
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

      <UModal
        v-model:open="isConfirmOpen"
        title="Скасувати резервування?"
        :dismissible="!isCancelling"
      >
        <template #body>
          <p v-if="pendingCancel">
            «{{ pendingCancel.book.title }}» для {{ pendingCancel.user.name }}. Примірник повернеться у вільні,
            а читач отримає сповіщення.
          </p>
        </template>
        <template #footer>
          <div class="flex w-full justify-end gap-2">
            <UButton
              color="neutral"
              variant="ghost"
              :disabled="isCancelling"
              @click="isConfirmOpen = false"
            >
              Не скасовувати
            </UButton>
            <UButton
              color="error"
              :loading="isCancelling"
              @click="confirmCancel"
            >
              Скасувати резервування
            </UButton>
          </div>
        </template>
      </UModal>
    </template>
  </UDashboardPanel>
</template>
