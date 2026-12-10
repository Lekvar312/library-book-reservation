<script setup lang="ts">
import type { NavigationMenuItem } from '@nuxt/ui'

const { user } = useUserSession()
const logout = useLogout()

const ADMIN_PANEL_TITLE = 'Адмін-панель'

const mainLinks: NavigationMenuItem[] = [
  { label: 'Огляд', icon: 'i-lucide-layout-dashboard', to: PAGE_ROUTES.ADMIN, exact: true },
  { label: 'Книги', icon: 'i-lucide-book-open', to: PAGE_ROUTES.ADMIN_BOOKS },
  { label: 'Користувачі', icon: 'i-lucide-users', to: PAGE_ROUTES.ADMIN_USERS },
]

const bottomLinks: NavigationMenuItem[] = [
  { label: 'На сайт', icon: 'i-lucide-arrow-left', to: PAGE_ROUTES.HOME },
]

useHead({ titleTemplate: title => (title ? `${title} · ${ADMIN_PANEL_TITLE}` : ADMIN_PANEL_TITLE) })
</script>

<template>
  <UDashboardGroup class="bg-default">
    <UDashboardSidebar
      collapsible
      :ui="{ footer: 'border-t border-default' }"
    >
      <template #header="{ collapsed }">
        <NuxtLink
          :to="PAGE_ROUTES.ADMIN"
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
