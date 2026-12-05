<script setup lang="ts">
import { NuxtLink } from "#components";
import arrowIcon from "~/assets/icons/arrow-right.svg";
import arrowMutedIcon from "~/assets/icons/arrow-right-muted.svg";

// Кнопка (Figma: Form kit → Button / States, Компоненти → Button).
// Стани: default, hover (рожева, тінь 6), pressed (без тіні), disabled (пунктир)
const {
  to,
  type = "button",
  variant = "primary",
  size = "md",
  arrow = false,
  disabled = false,
} = defineProps<{
  to?: string;
  type?: "button" | "submit" | "reset";
  variant?: "primary" | "secondary";
  size?: "md" | "sm";
  /** Стрілка праворуч, як у макеті «Зарезервувати →» */
  arrow?: boolean;
  disabled?: boolean;
}>();

const isLink = computed(() => Boolean(to) && !disabled);

const VARIANTS = {
  primary: "bg-yellow hover:bg-pink active:bg-yellow",
  secondary: "bg-white",
} as const;

const SIZES = {
  md: "px-6 py-4",
  sm: "px-4 py-2.5 text-[12px]",
} as const;
</script>
<template>
  <component
    :is="isLink ? NuxtLink : 'button'"
    :to="isLink ? to : undefined"
    :type="isLink ? undefined : type"
    :disabled="isLink ? undefined : disabled"
    :data-variant="variant"
    :data-size="size"
    class="text-button inline-flex items-center justify-center gap-2.5 rounded-xl border-[3px] border-dark whitespace-nowrap text-dark shadow-primary-shadow transition-[background-color,box-shadow] hover:shadow-brutal-6 focus:outline-none focus-visible:shadow-brutal-6 focus-visible:ring-[3px] focus-visible:ring-dark/30 active:shadow-none disabled:cursor-not-allowed disabled:border-dashed disabled:border-muted disabled:bg-primary-background disabled:text-muted disabled:shadow-none"
    :class="[VARIANTS[variant], SIZES[size]]"
  >
    <slot />
    <img
      v-if="arrow && size === 'md'"
      :src="disabled ? arrowMutedIcon : arrowIcon"
      alt=""
      width="18"
      height="18"
      class="shrink-0"
    >
  </component>
</template>
