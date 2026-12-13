<script setup lang="ts">
import checkIcon from '~/assets/icons/check.svg'

// Прапорець у стилі дизайн-системи. Нативний input прихований, але лишається в DOM:
// клавіатура (Tab, Пробіл) і читачі екрана працюють як зі звичайним чекбоксом. Підпис — у слоті
const { disabled = false } = defineProps<{
  disabled?: boolean
}>()

const model = defineModel<boolean>({ required: true })

const CHECK_ICON_SIZE = 14
</script>

<template>
  <label
    class="flex items-center gap-3 rounded-[10px] px-2 py-1.5 transition-colors"
    :class="disabled ? 'cursor-not-allowed text-muted' : 'cursor-pointer hover:bg-primary-background'"
  >
    <input
      v-model="model"
      type="checkbox"
      :disabled="disabled"
      class="peer sr-only"
    >
    <span
      aria-hidden="true"
      class="flex size-6 shrink-0 items-center justify-center rounded-md border-3 transition-colors peer-focus-visible:ring-3 peer-focus-visible:ring-dark/40"
      :class="[
        disabled ? 'border-dashed border-muted' : 'border-dark',
        model ? 'bg-yellow' : 'bg-white',
      ]"
    >
      <img
        v-if="model"
        :src="checkIcon"
        alt=""
        :width="CHECK_ICON_SIZE"
        :height="CHECK_ICON_SIZE"
      >
    </span>
    <span class="min-w-0 flex-1">
      <slot />
    </span>
  </label>
</template>
