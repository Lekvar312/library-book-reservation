<script setup lang="ts">
const { loggedIn, user } = useUserSession()
const authModal = useAuthModal()
const logout = useLogout()

const isAdmin = computed(() => user.value?.role === ROLE.ADMIN)
</script>

<template>
  <header class="w-full border-b-3 py-4">
    <div class="main-container flex items-center justify-between gap-4">
      <BaseLogo />
      <nav
        class="flex items-center gap-3"
        aria-label="Обліковий запис"
      >
        <template v-if="loggedIn && user">
          <span class="hidden font-medium sm:inline">{{ user.name }}</span>
          <BaseCta
            v-if="isAdmin"
            :to="PAGE_ROUTES.ADMIN"
          >
            Адмін-панель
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
