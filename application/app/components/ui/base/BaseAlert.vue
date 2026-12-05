  <script setup lang="ts">
import checkIcon from "~/assets/icons/check.svg";

// Повідомлення (Figma: Form kit → Alert)
const { type = "info" } = defineProps<{
  type?: "success" | "error" | "info" | "warning";
}>();

const BG = {
  success: "bg-green",
  error: "bg-pink",
  info: "bg-lilac",
  warning: "bg-orange",
} as const;
</script>
<template>
  <div
    :role="type === 'error' || type === 'warning' ? 'alert' : 'status'"
    class="flex items-center gap-3 rounded-xl border-[3px] border-dark px-4 py-3.5 text-dark shadow-primary-shadow"
    :class="BG[type]"
  >
    <span
      aria-hidden="true"
      class="flex size-7 shrink-0 items-center justify-center rounded-full border-2 border-dark bg-white font-display text-sm leading-none font-bold"
    >
      <img v-if="type === 'success'" :src="checkIcon" alt="" width="16" height="16">
      <template v-else>{{ type === "info" ? "i" : "!" }}</template>
    </span>
    <p class="min-w-0 flex-1 leading-[1.5] font-bold"><slot /></p>
  </div>
</template>
