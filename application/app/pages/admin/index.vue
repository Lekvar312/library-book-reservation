<script setup lang="ts">
definePageMeta({ layout: "admin", middleware: "admin" });
useHead({ title: "Огляд" });

const { data: stats, error, refresh, status } = await useFetch("/api/admin/stats");

const ACTIVE_STATUSES = ["pending", "confirmed", "issued"] as const;

const cards = computed(() => {
  if (!stats.value) return [];
  const { users, books, reservations } = stats.value;
  const sum = (obj: Record<string, number>) => Object.values(obj).reduce((a, b) => a + b, 0);
  return [
    { label: "Книг у каталозі", value: books.titles, icon: "i-lucide-book-open" },
    {
      label: "Вільних примірників",
      value: `${books.availableCopies} / ${books.totalCopies}`,
      icon: "i-lucide-library",
    },
    { label: "Користувачів", value: sum(users), icon: "i-lucide-users" },
    {
      label: "Активних резервувань",
      value: ACTIVE_STATUSES.reduce((acc, s) => acc + (reservations[s] ?? 0), 0),
      icon: "i-lucide-bookmark",
    },
  ];
});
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
        :description="error.message"
      />

      <template v-else-if="stats">
        <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <UCard v-for="card in cards" :key="card.label">
            <div class="flex items-center gap-3">
              <UIcon :name="card.icon" class="size-6 shrink-0 text-primary" />
              <div class="min-w-0">
                <p class="text-sm text-muted">{{ card.label }}</p>
                <p class="text-2xl font-semibold text-highlighted">{{ card.value }}</p>
              </div>
            </div>
          </UCard>
        </div>

        <div class="grid gap-4 lg:grid-cols-2">
          <UCard>
            <template #header>
              <h2 class="font-semibold text-highlighted">Користувачі за ролями</h2>
            </template>
            <ul class="divide-y divide-default">
              <li v-for="(label, role) in ROLE_LABELS" :key="role" class="flex justify-between py-2">
                <span>{{ label }}</span>
                <span class="font-semibold">{{ stats.users[role] ?? 0 }}</span>
              </li>
            </ul>
          </UCard>

          <UCard>
            <template #header>
              <h2 class="font-semibold text-highlighted">Резервування за статусами</h2>
            </template>
            <ul class="divide-y divide-default">
              <li v-for="(label, key) in RESERVATION_STATUS_LABELS" :key="key" class="flex justify-between py-2">
                <span>{{ label }}</span>
                <span class="font-semibold">{{ stats.reservations[key] ?? 0 }}</span>
              </li>
            </ul>
          </UCard>
        </div>
      </template>
    </template>
  </UDashboardPanel>
</template>
