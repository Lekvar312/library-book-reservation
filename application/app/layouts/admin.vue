<script setup lang="ts">
import type { NavigationMenuItem } from "@nuxt/ui";

const { user, clear } = useUserSession();

const mainLinks: NavigationMenuItem[] = [
  { label: "Огляд", icon: "i-lucide-layout-dashboard", to: "/admin", exact: true },
];

const bottomLinks: NavigationMenuItem[] = [
  { label: "На сайт", icon: "i-lucide-arrow-left", to: "/" },
];

async function logout() {
  await clear();
  await navigateTo("/");
}

useHead({ titleTemplate: (title) => (title ? `${title} · Адмін-панель` : "Адмін-панель") });
</script>
<template>
  <UDashboardGroup class="bg-default">
    <UDashboardSidebar collapsible :ui="{ footer: 'border-t border-default' }">
      <template #header="{ collapsed }">
        <NuxtLink to="/admin" class="flex items-center gap-2 font-display font-black uppercase text-highlighted">
          <span class="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-inverted">К</span>
          <span v-if="!collapsed">Книжкомат</span>
        </NuxtLink>
      </template>

      <template #default="{ collapsed }">
        <UNavigationMenu :collapsed="collapsed" :items="mainLinks" orientation="vertical" />
        <UNavigationMenu :collapsed="collapsed" :items="bottomLinks" orientation="vertical" class="mt-auto" />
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
            :aria-label="'Вийти'"
            @click="logout"
          />
        </div>
      </template>
    </UDashboardSidebar>

    <slot />
  </UDashboardGroup>
</template>
