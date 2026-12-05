<script setup lang="ts">
const route = useRoute()
const authModal = useAuthModal()

// Посилання виду /?auth=login&redirect=/admin одразу відкриває модалку входу
watch(
  () => route.query[AUTH_QUERY.MODE],
  (requestedMode) => {
    if (isAuthModalMode(requestedMode)) {
      authModal.open(requestedMode, route.query[AUTH_QUERY.REDIRECT])
    }
  },
  { immediate: true },
)

// Після закриття модалки прибираємо ?auth / ?redirect, щоб вона не відкрилась знову при оновленні
watch(authModal.isOpen, (open) => {
  if (open || !route.query[AUTH_QUERY.MODE]) return
  const authParams: string[] = Object.values(AUTH_QUERY)
  const query = Object.fromEntries(Object.entries(route.query).filter(([key]) => !authParams.includes(key)))
  navigateTo({ query }, { replace: true })
})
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
