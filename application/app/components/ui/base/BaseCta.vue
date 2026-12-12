<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'
import { NuxtLink } from '#components'
import arrowIcon from '~/assets/icons/arrow-right.svg'
import arrowMutedIcon from '~/assets/icons/arrow-right-muted.svg'

// Кнопка (Figma: Form kit → Button / States, Компоненти → Button).
// Стани: default, hover (рожева, тінь 6), pressed (без тіні), disabled (пунктир)
const {
  to,
  type = 'button',
  variant = 'primary',
  size = 'md',
  arrow = false,
  disabled = false,
} = defineProps<{
  to?: RouteLocationRaw
  type?: 'button' | 'submit' | 'reset'
  variant?: 'primary' | 'secondary'
  size?: 'md' | 'sm'
  /** Стрілка праворуч, як у макеті «Зарезервувати →» */
  arrow?: boolean
  disabled?: boolean
}>()

const isLink = computed(() => Boolean(to) && !disabled)
// У малій кнопці стрілка не вміщається (немає в макеті)
const showArrow = computed(() => arrow && size === 'md')
const ARROW_ICON_SIZE = 18

const VARIANTS = {
  primary: 'bg-yellow hover:bg-pink active:bg-yellow',
  secondary: 'bg-white',
} as const

const SIZES = {
  md: 'px-6 py-4',
  sm: 'px-4 py-2.5 text-[12px]',
} as const
</script>

<template>
  <component
    :is="isLink ? NuxtLink : 'button'"
    :to="isLink ? to : undefined"
    :type="isLink ? undefined : type"
    :disabled="isLink ? undefined : disabled"
    :data-variant="variant"
    :data-size="size"
    class="text-button inline-flex items-center justify-center gap-2.5 whitespace-nowrap text-dark shadow-primary-shadow transition-[background-color,box-shadow] hover:shadow-brutal-6 active:shadow-none disabled:shadow-none"
    :class="[BRUTAL_BORDER, BRUTAL_FOCUS, BRUTAL_DISABLED, VARIANTS[variant], SIZES[size]]"
  >
    <slot />
    <img
      v-if="showArrow"
      :src="disabled ? arrowMutedIcon : arrowIcon"
      alt=""
      :width="ARROW_ICON_SIZE"
      :height="ARROW_ICON_SIZE"
      class="shrink-0"
    >
  </component>
</template>
