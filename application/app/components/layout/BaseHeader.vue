<script setup lang="ts">
const { loggedIn, user, clear } = useUserSession();
const authModal = useAuthModal();

async function logout() {
  await clear();
  await navigateTo("/");
}
</script>
<template>
  <header class="w-full border-b-[3px] py-4">
    <div class="main-container flex items-center justify-between gap-4">
      <BaseLogo />
      <nav class="flex items-center gap-3" aria-label="Обліковий запис">
        <template v-if="loggedIn && user">
          <span class="hidden font-medium sm:inline">{{ user.name }}</span>
          <BaseCta v-if="user.role === 'admin'" to="/admin">Адмін-панель</BaseCta>
          <button type="button" class="font-semibold underline underline-offset-4" @click="logout">Вийти</button>
        </template>
        <BaseCta v-else @click="authModal.open('login')">Увійти</BaseCta>
      </nav>
    </div>
  </header>
</template>
