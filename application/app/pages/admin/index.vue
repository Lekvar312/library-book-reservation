<script setup lang="ts">
definePageMeta({ layout: 'admin', middleware: 'admin' })
useHead({ title: 'Огляд' })

const { data: stats, error, refresh, status } = await useApi(API_ROUTES.ADMIN_STATS)

const STATS_ERROR_FALLBACK = 'Спробуйте оновити сторінку'

const cards = computed(() => {
  if (!stats.value) return []
  const { books, totalUsers, activeReservations } = stats.value
  return [
    { label: 'Книг у каталозі', value: books.titles, icon: 'i-lucide-book-open' },
    {
      label: 'Вільних примірників',
      value: `${books.availableCopies} / ${books.totalCopies}`,
      icon: 'i-lucide-library',
    },
    { label: 'Користувачів', value: totalUsers, icon: 'i-lucide-users' },
    {
      label: 'Активних резервувань',
      value: activeReservations,
      icon: 'i-lucide-bookmark',
    },
  ]
})
</script>

<template>
  <UDashboardPanel id="admin-overview">
    <template #header>
      <UDashboardNavbar title="Огляд">
        <template #right>
          <UButton
            icon="i-lucide-refresh-cw"
            color="neutral"
            variant="outline"
            :loading="status === 'pending'"
            @click="refresh()"
          >
            Оновити
          </UButton>
        </template>
      </UDashboardNavbar>
    </template>

    <template #body>
      <UAlert
        v-if="error"
        color="error"
        variant="subtle"
        icon="i-lucide-circle-alert"
        title="Не вдалося завантажити статистику"
        :description="getApiErrorMessage(error, STATS_ERROR_FALLBACK)"
      />

      <template v-else-if="stats">
        <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <UCard
            v-for="card in cards"
            :key="card.label"
          >
            <div class="flex items-center gap-3">
              <UIcon
                :name="card.icon"
                class="size-6 shrink-0 text-primary"
              />
              <div class="min-w-0">
                <p class="text-sm text-muted">
                  {{ card.label }}
                </p>
                <p class="text-2xl font-semibold text-highlighted">
                  {{ card.value }}
                </p>
              </div>
            </div>
          </UCard>
        </div>

        <div class="grid gap-4 lg:grid-cols-2">
          <UCard>
            <template #header>
              <h2 class="font-semibold text-highlighted">
                Користувачі за ролями
              </h2>
            </template>
            <ul class="divide-y divide-default">
              <li
                v-for="(label, role) in ROLE_LABELS"
                :key="role"
                class="flex justify-between py-2"
              >
                <span>{{ label }}</span>
                <span class="font-semibold">{{ stats.users[role] }}</span>
              </li>
            </ul>
          </UCard>

          <UCard>
            <template #header>
              <h2 class="font-semibold text-highlighted">
                Резервування за статусами
              </h2>
            </template>
            <ul class="divide-y divide-default">
              <li
                v-for="(label, reservationStatus) in RESERVATION_STATUS_LABELS"
                :key="reservationStatus"
                class="flex justify-between py-2"
              >
                <span>{{ label }}</span>
                <span class="font-semibold">{{ stats.reservations[reservationStatus] }}</span>
              </li>
            </ul>
          </UCard>
        </div>
      </template>
    </template>
  </UDashboardPanel>
</template>
