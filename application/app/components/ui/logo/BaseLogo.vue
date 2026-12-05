<template>
  <NuxtLink
    :to="PAGE_ROUTES.HOME"
    class="flex items-center gap-2.5"
  >
    <span
      aria-hidden="true"
      class="flex size-11 shrink-0 items-center justify-center rounded-xl border-3 bg-pink font-display text-lg leading-[1.25] font-black uppercase shadow-primary-shadow"
    >
      {{ APP_NAME.charAt(0) }}
    </span>
    <span class="font-display text-lg leading-[1.25] font-black uppercase">{{ APP_NAME }}</span>
  </NuxtLink>
</template>
