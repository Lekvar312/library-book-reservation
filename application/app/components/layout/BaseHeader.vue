<script setup lang="ts">
const { loggedIn, user } = useUserSession()
const authModal = useAuthModal()
const logout = useLogout()

const isAdmin = computed(() => user.value?.role === ROLE.ADMIN)
const isLibrarian = computed(() => user.value?.role === ROLE.LIBRARIAN)
</script>

<template>
  <header class="w-full border-b-3 py-4">
    <div class="main-container flex items-center justify-between gap-4">
      <div class="flex items-center gap-6">
        <BaseLogo />
        <NuxtLink
          :to="PAGE_ROUTES.CATALOG"
          class="font-semibold underline-offset-4 hover:underline"
          active-class="underline"
        >
          Каталог
        </NuxtLink>
      </div>
      <nav
        class="flex items-center gap-3"
        aria-label="Обліковий запис"
      >
        <template v-if="loggedIn && user">
          <span class="hidden font-medium sm:inline">{{ user.name }}</span>
          <NuxtLink
            :to="PAGE_ROUTES.MY_RESERVATIONS"
            class="font-semibold underline-offset-4 hover:underline"
            active-class="underline"
          >
            Мої резервування
          </NuxtLink>
          <BaseCta
            v-if="isAdmin"
            :to="PAGE_ROUTES.ADMIN"
          >
            Адмін-панель
          </BaseCta>
          <BaseCta
            v-else-if="isLibrarian"
            :to="PAGE_ROUTES.STAFF_RESERVATIONS"
          >
            Резервування
          </BaseCta>
          <button
            type="button"
            class="font-semibold underline underline-offset-4"
            @click="logout"
          >
            Вийти
          </button>
        </template>
        <BaseCta
          v-else
          @click="authModal.open('login')"
        >
          Увійти
        </BaseCta>
      </nav>
    </div>
  </header>
</template>
