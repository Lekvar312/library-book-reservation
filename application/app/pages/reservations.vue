<script setup lang="ts">
// «Мої резервування» (FR-20, FR-21): активні резервування зверху, завершені — в історії.
// Кожне резервування — на період «з … по …», обраний у календарі на сторінці книги.
// Скасування — у два кроки прямо в рядку, без модалки. Зміни статусу від бібліотекаря
// приходять через WebSocket і оновлюють рядок без перезавантаження (FR-29).
import type { ReservationDto } from '#shared/utils/reservations'

definePageMeta({ middleware: 'auth' })
useHead({ title: 'Мої резервування' })

const LOAD_ERROR_FALLBACK = 'Спробуйте оновити сторінку'
const CANCEL_ERROR_FALLBACK = 'Не вдалося скасувати резервування. Спробуйте ще раз'

const { $api } = useNuxtApp()
const toast = useToast()
const { user } = useUserSession()
const realtime = useRealtimeStore()

const { data, error, status } = await useApi(API_ROUTES.RESERVATIONS)

const reservations = computed(() => data.value ?? [])
const active = computed(() =>
  reservations.value.filter(item => (ACTIVE_RESERVATION_STATUSES as readonly string[]).includes(item.status)),
)
const history = computed(() =>
  reservations.value.filter(item => !(ACTIVE_RESERVATION_STATUSES as readonly string[]).includes(item.status)),
)

// Подія WebSocket про власне резервування — оновлюємо рядок на місці
watch(() => realtime.lastReservationChange, (message) => {
  if (!message || !data.value || message.reservation.user.id !== user.value?.id) return
  data.value = upsertReservation(data.value, message.reservation)
})

/** Рядок, для якого читач натиснув «Скасувати» і має підтвердити */
const confirmingId = ref<number | null>(null)
/** Резервування, чиє скасування ще виконується. Кілька одразу: читач може підтвердити наступне, не чекаючи */
const cancellingIds = ref<number[]>([])

function isCancelling(id: number): boolean {
  return cancellingIds.value.includes(id)
}

async function cancel(reservation: ReservationDto) {
  // Повторне підтвердження того самого рядка не надсилає другий запит
  if (isCancelling(reservation.id)) return
  cancellingIds.value = [...cancellingIds.value, reservation.id]
  try {
    const updated = await $api(reservationCancelRoute(reservation.id), { method: 'POST' })
    if (data.value) data.value = upsertReservation(data.value, updated)
    toast.add({
      title: 'Резервування скасовано',
      description: `«${reservation.book.title}»`,
      color: 'success',
      icon: 'i-lucide-check',
    })
  }
  catch (cancelError) {
    toast.add({
      title: 'Не вдалося скасувати',
      description: getApiErrorMessage(cancelError, CANCEL_ERROR_FALLBACK),
      color: 'error',
      icon: 'i-lucide-circle-alert',
    })
  }
  finally {
    cancellingIds.value = cancellingIds.value.filter(id => id !== reservation.id)
    // Закриваємо підтвердження лише цього рядка: читач міг уже відкрити його в іншому
    if (confirmingId.value === reservation.id) confirmingId.value = null
  }
}

function canCancel(reservation: ReservationDto): boolean {
  return isUserCancellableStatus(reservation.status)
}

/** Підказка під назвою: що відбувається з резервуванням зараз */
function statusHint(reservation: ReservationDto): string | null {
  switch (reservation.status) {
    case 'pending':
      return 'Чекає на підтвердження бібліотекарем'
    case 'confirmed':
      return reservation.expiresAt
        ? `Книга чекатиме на видачі з ${formatIsoDate(reservation.startDate)}. Забери до ${formatReservationDateTime(reservation.expiresAt)}`
        : `Книга чекатиме на видачі з ${formatIsoDate(reservation.startDate)}`
    case 'issued':
      return reservation.endDate < libraryToday()
        ? `Термін минув ${formatIsoDate(reservation.endDate)}. Поверни книгу якнайшвидше`
        : `Книга в тебе. Поверни до ${formatIsoDate(reservation.endDate)} включно`
    default:
      return null
  }
}

const sections = computed(() => [
  { id: 'active', title: 'Активні', items: active.value, empty: 'Активних резервувань немає' },
  { id: 'history', title: 'Історія', items: history.value, empty: null },
])
</script>

<template>
  <div class="main-container py-10 md:py-14">
    <div class="mb-8 flex flex-col gap-6 md:mb-10 md:flex-row md:items-end md:justify-between">
      <div>
        <p class="text-label-mono text-muted">
          Обліковий запис
        </p>
        <h1 class="mt-2 font-display text-4xl font-black uppercase md:text-5xl">
          Мої резервування
        </h1>
      </div>
      <BaseCta :to="PAGE_ROUTES.CATALOG">
        До каталогу
      </BaseCta>
    </div>

    <BaseAlert
      v-if="error"
      type="error"
    >
      Не вдалося завантажити резервування. {{ getApiErrorMessage(error, LOAD_ERROR_FALLBACK) }}
    </BaseAlert>

    <p
      v-else-if="status === 'success' && reservations.length === 0"
      class="bg-white px-6 py-10 text-center text-lg font-medium shadow-brutal-6"
      :class="BRUTAL_CARD"
    >
      Ти ще нічого не резервував. Обери книгу в
      <NuxtLink
        :to="PAGE_ROUTES.CATALOG"
        class="font-bold underline underline-offset-4"
      >каталозі</NuxtLink>.
    </p>

    <template v-else>
      <template
        v-for="section in sections"
        :key="section.id"
      >
        <section
          v-if="section.items.length > 0 || section.empty"
          class="mb-10"
          :aria-labelledby="`reservations-${section.id}`"
        >
          <h2
            :id="`reservations-${section.id}`"
            class="mb-5 font-display text-2xl font-black"
          >
            {{ section.title }}
            <span class="text-muted">· {{ section.items.length }}</span>
          </h2>

          <p
            v-if="section.items.length === 0"
            class="font-medium text-muted"
          >
            {{ section.empty }}
          </p>

          <ul
            v-else
            class="flex flex-col gap-4"
          >
            <li
              v-for="reservation in section.items"
              :key="reservation.id"
              class="flex flex-col gap-4 bg-white p-5 shadow-brutal-6 sm:flex-row sm:items-center sm:p-6"
              :class="BRUTAL_CARD"
            >
              <div class="min-w-0 flex-1">
                <p class="text-label-mono mb-2 text-muted">
                  {{ formatPeriod(reservation.startDate, reservation.endDate) }}
                </p>
                <h3 class="line-clamp-2 font-display text-xl leading-[1.25] font-bold">
                  <NuxtLink
                    :to="bookPageRoute(reservation.book.id)"
                    class="underline-offset-4 decoration-3 hover:underline"
                  >
                    {{ reservation.book.title }}
                  </NuxtLink>
                </h3>
                <p class="mt-1 line-clamp-1 text-lg text-muted">
                  {{ reservation.book.author }}
                </p>
                <p
                  v-if="statusHint(reservation)"
                  class="mt-3 font-medium"
                >
                  {{ statusHint(reservation) }}
                </p>
              </div>

              <div class="flex flex-col gap-3 sm:items-end">
                <p
                  class="self-start sm:self-auto"
                  :class="[MONO_PILL, RESERVATION_STATUS_BACKGROUNDS[reservation.status]]"
                >
                  {{ RESERVATION_STATUS_LABELS[reservation.status] }}
                </p>

                <template v-if="canCancel(reservation)">
                  <div
                    v-if="confirmingId === reservation.id || isCancelling(reservation.id)"
                    class="flex flex-wrap items-center gap-3"
                  >
                    <span class="font-medium">Скасувати резервування?</span>
                    <BaseCta
                      size="sm"
                      :loading="isCancelling(reservation.id)"
                      @click="cancel(reservation)"
                    >
                      Так, скасувати
                    </BaseCta>
                    <BaseCta
                      size="sm"
                      variant="secondary"
                      :disabled="isCancelling(reservation.id)"
                      @click="confirmingId = null"
                    >
                      Ні
                    </BaseCta>
                  </div>
                  <BaseCta
                    v-else
                    size="sm"
                    variant="secondary"
                    :aria-label="`Скасувати резервування «${reservation.book.title}»`"
                    @click="confirmingId = reservation.id"
                  >
                    Скасувати
                  </BaseCta>
                </template>
              </div>
            </li>
          </ul>
        </section>
      </template>
    </template>
  </div>
</template>
