<script setup lang="ts">
import checkIcon from '~/assets/icons/check.svg'

// Повідомлення (Figma: Form kit → Alert)
const { type = 'info' } = defineProps<{
  type?: 'success' | 'error' | 'info' | 'warning'
}>()

const BACKGROUNDS = {
  success: 'bg-green',
  error: 'bg-pink',
  info: 'bg-lilac',
  warning: 'bg-orange',
} as const

/** Помилки й попередження зачитуються одразу (role=alert), решта — ввічливо (role=status) */
const isUrgent = computed(() => type === 'error' || type === 'warning')
const ICON_TEXT = { info: 'i', warning: '!', error: '!' } as const
const CHECK_ICON_SIZE = 16
</script>

<template>
  <div
    :role="isUrgent ? 'alert' : 'status'"
    class="flex items-center gap-3 px-4 py-3.5 text-dark shadow-primary-shadow"
    :class="[BRUTAL_BORDER, BACKGROUNDS[type]]"
  >
    <span
      aria-hidden="true"
      class="flex size-7 shrink-0 items-center justify-center rounded-full border-2 border-dark bg-white font-display text-sm leading-none font-bold"
    >
      <img
        v-if="type === 'success'"
        :src="checkIcon"
        alt=""
        :width="CHECK_ICON_SIZE"
        :height="CHECK_ICON_SIZE"
      >
      <template v-else>{{ ICON_TEXT[type] }}</template>
    </span>
    <p class="min-w-0 flex-1 leading-[1.5] font-bold">
      <slot />
    </p>
  </div>
</template>
