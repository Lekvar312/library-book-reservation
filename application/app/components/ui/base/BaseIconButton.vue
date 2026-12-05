<script setup lang="ts">
// Квадратна кнопка з іконкою (Figma: Form kit → Icon Button). Підпис для читачів екрана обов'язковий
const { label, variant = "secondary", type = "button" } = defineProps<{
  label: string;
  variant?: "primary" | "secondary" | "dark";
  type?: "button" | "submit";
}>();

const VARIANTS = {
  primary: "bg-yellow text-dark",
  secondary: "bg-white text-dark",
  dark: "bg-dark text-yellow",
} as const;
</script>
<template>
  <button
    :type="type"
    :aria-label="label"
    :title="label"
    class="flex size-[52px] shrink-0 items-center justify-center rounded-xl border-[3px] border-dark shadow-primary-shadow transition-shadow hover:shadow-brutal-6 focus:outline-none focus-visible:shadow-brutal-6 focus-visible:ring-[3px] focus-visible:ring-dark/30 active:shadow-none"
    :class="VARIANTS[variant]"
  >
    <slot />
  </button>
</template>
