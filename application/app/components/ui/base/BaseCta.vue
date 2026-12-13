<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'
import { NuxtLink } from '#components'
import arrowIcon from '~/assets/icons/arrow-right.svg'
import arrowMutedIcon from '~/assets/icons/arrow-right-muted.svg'

// Кнопка (Figma: Form kit → Button / States, Компоненти → Button).
// Стани: default, hover (рожева, тінь 6), pressed (без тіні), disabled (пунктир),
// loading (кольори варіанта, спінер; кліки ігноруються, фокус лишається на кнопці).
// dark — темна кнопка з жовтим текстом на жовтому тлі (картка резервування на сторінці книги)
const {
  to,
  type = 'button',
  variant = 'primary',
  size = 'md',
  arrow = false,
  disabled = false,
  loading = false,
} = defineProps<{
  to?: RouteLocationRaw
  type?: 'button' | 'submit' | 'reset'
  variant?: 'primary' | 'secondary' | 'dark'
  size?: 'md' | 'sm'
  /** Стрілка праворуч, як у макеті «Зарезервувати →» */
  arrow?: boolean
  disabled?: boolean
  /** Запит виконується. Не нативний disabled: той забрав би фокус і ввімкнув пунктирний стиль «недоступно» */
  loading?: boolean
}>()

const isLink = computed(() => Boolean(to) && !disabled)
// У малій кнопці стрілка не вміщається (немає в макеті)
const showArrow = computed(() => arrow && size === 'md' && !loading)

/** Фаза capture: спрацьовує раніше за @click батька й RouterLink на тому самому елементі */
function blockWhileLoading(event: MouseEvent) {
  if (!loading) return
  event.preventDefault()
  event.stopImmediatePropagation()
}
const ARROW_ICON_SIZE = 18

// Наведення й натискання — лише interactive: не під час disabled і loading
const VARIANTS = {
  primary: 'bg-yellow text-dark interactive:hover:bg-pink interactive:active:bg-yellow',
  secondary: 'bg-white text-dark',
  dark: 'bg-dark text-yellow interactive:hover:bg-pink interactive:hover:text-dark interactive:active:bg-dark interactive:active:text-yellow',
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
    :aria-disabled="loading || undefined"
    :aria-busy="loading || undefined"
    :data-variant="variant"
    :data-size="size"
    class="text-button inline-flex items-center justify-center gap-2.5 whitespace-nowrap shadow-primary-shadow transition-[background-color,box-shadow] interactive:hover:shadow-brutal-6 interactive:active:shadow-none disabled:shadow-none aria-busy:cursor-wait"
    :class="[BRUTAL_BORDER, BRUTAL_FOCUS, BRUTAL_DISABLED, VARIANTS[variant], SIZES[size]]"
    @click.capture="blockWhileLoading"
  >
    <slot />
    <UIcon
      v-if="loading"
      name="i-lucide-loader-circle"
      class="size-[18px] shrink-0 animate-spin motion-reduce:animate-none"
      aria-hidden="true"
    />
    <!-- Стрілка в SVG темна, тож на темній кнопці — іконка кольору тексту -->
    <UIcon
      v-if="showArrow && variant === 'dark' && !disabled"
      name="i-lucide-arrow-right"
      class="size-[18px] shrink-0"
    />
    <img
      v-else-if="showArrow"
      :src="disabled ? arrowMutedIcon : arrowIcon"
      alt=""
      :width="ARROW_ICON_SIZE"
      :height="ARROW_ICON_SIZE"
      class="shrink-0"
    >
  </component>
</template>
