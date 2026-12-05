<script setup lang="ts">
import { NuxtLink } from "#components";

const {
  to,
  type = "button",
  variant = "primary",
  size = "md",
} = defineProps<{
  to?: string;
  type?: "button" | "submit" | "reset";
  variant?: "primary";
  size?: "md";
}>();

const isLink = computed(() => Boolean(to));
</script>
<template>
  <component
    :is="isLink ? NuxtLink : 'button'"
    :to="isLink ? to : undefined"
    :type="isLink ? undefined : type"
    :data-variant="variant"
    :data-size="size"
  >
    <slot />
  </component>
</template>
