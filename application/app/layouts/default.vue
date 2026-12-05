<script setup lang="ts">
const route = useRoute();
const authModal = useAuthModal();

// Посилання виду /?auth=login&redirect=/admin одразу відкриває модалку входу
watch(
  () => route.query.auth,
  (auth) => {
    if (auth === "login" || auth === "register") {
      authModal.open(auth, route.query.redirect);
    }
  },
  { immediate: true },
);

// Після закриття модалки прибираємо ?auth / ?redirect, щоб вона не відкрилась знову при оновленні
watch(authModal.isOpen, (open) => {
  if (!open && route.query.auth) {
    const { auth: _auth, redirect: _redirect, ...query } = route.query;
    navigateTo({ query }, { replace: true });
  }
});
</script>
<template>
  <div class="min-h-screen text-dark">
    <BaseHeader />
    <main>
      <slot />
    </main>
    <ClientOnly>
      <AuthModal />
    </ClientOnly>
  </div>
</template>
