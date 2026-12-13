<script setup lang="ts">
import type { NavigationMenuItem } from '@nuxt/ui'

const { user } = useUserSession()
const logout = useLogout()

// Панель спільна для адміністратора й бібліотекаря: бібліотекар бачить лише резервування
const isAdmin = computed(() => user.value?.role === ROLE.ADMIN)
const panelTitle = computed(() => (isAdmin.value ? 'Адмін-панель' : 'Панель бібліотекаря'))
const homeRoute = computed(() => (isAdmin.value ? PAGE_ROUTES.ADMIN : PAGE_ROUTES.STAFF_RESERVATIONS))

const reservationsLink: NavigationMenuItem = {
  label: 'Резервування',
  icon: 'i-lucide-bookmark-check',
  to: PAGE_ROUTES.STAFF_RESERVATIONS,
}

const mainLinks = computed<NavigationMenuItem[]>(() =>
  isAdmin.value
    ? [
        { label: 'Огляд', icon: 'i-lucide-layout-dashboard', to: PAGE_ROUTES.ADMIN, exact: true },
        reservationsLink,
        { label: 'Книги', icon: 'i-lucide-book-open', to: PAGE_ROUTES.ADMIN_BOOKS },
        { label: 'Користувачі', icon: 'i-lucide-users', to: PAGE_ROUTES.ADMIN_USERS },
      ]
    : [reservationsLink],
)

const bottomLinks: NavigationMenuItem[] = [
  { label: 'На сайт', icon: 'i-lucide-arrow-left', to: PAGE_ROUTES.HOME },
]

useHead({ titleTemplate: title => (title ? `${title} · ${panelTitle.value}` : panelTitle.value) })
</script>

<template>
  <UDashboardGroup class="bg-default">
    <UDashboardSidebar
      collapsible
      :ui="{ footer: 'border-t border-default' }"
    >
      <template #header="{ collapsed }">
        <NuxtLink
          :to="homeRoute"
          class="flex items-center gap-2 font-display font-black uppercase text-highlighted"
        >
          <span
            aria-hidden="true"
            class="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-inverted"
          >{{ APP_NAME.charAt(0) }}</span>
          <span v-if="!collapsed">{{ APP_NAME }}</span>
        </NuxtLink>
      </template>

      <template #default="{ collapsed }">
        <UNavigationMenu
          :collapsed="collapsed"
          :items="mainLinks"
          orientation="vertical"
        />
        <UNavigationMenu
          :collapsed="collapsed"
          :items="bottomLinks"
          orientation="vertical"
          class="mt-auto"
        />
      </template>

      <template #footer="{ collapsed }">
        <div class="flex w-full items-center gap-2">
          <UUser
            v-if="!collapsed && user"
            :name="user.name"
            :description="user.email"
            :avatar="{ icon: 'i-lucide-user' }"
            class="min-w-0 flex-1"
          />
          <UButton
            icon="i-lucide-log-out"
            color="neutral"
            variant="ghost"
            aria-label="Вийти"
            @click="logout"
          />
        </div>
      </template>
    </UDashboardSidebar>

    <slot />
  </UDashboardGroup>
</template>
