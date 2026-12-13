<script setup lang="ts">
// Квадратна кнопка з іконкою (Figma: Form kit → Icon Button). Підпис для читачів екрана обов'язковий
const { label, variant = 'secondary', type = 'button', disabled = false } = defineProps<{
  label: string
  variant?: 'primary' | 'secondary' | 'dark'
  type?: 'button' | 'submit'
  disabled?: boolean
}>()

const VARIANTS = {
  primary: 'bg-yellow text-dark',
  secondary: 'bg-white text-dark',
  dark: 'bg-dark text-yellow',
} as const
</script>

<template>
  <button
    :type="type"
    :disabled="disabled"
    :aria-label="label"
    :title="label"
    class="flex size-[52px] shrink-0 items-center justify-center shadow-primary-shadow transition-shadow hover:shadow-brutal-6 active:shadow-none disabled:shadow-none"
    :class="[BRUTAL_BORDER, BRUTAL_FOCUS, BRUTAL_DISABLED, VARIANTS[variant]]"
  >
    <slot />
  </button>
</template>
