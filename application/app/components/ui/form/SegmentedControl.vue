<script setup lang="ts" generic="T extends string">
// Перемикач-сегменти (Figma: Form kit → Segmented Control). Семантика radiogroup з навігацією стрілками
const { options, label, ariaLabel } = defineProps<{
  options: readonly { value: T, label: string }[]
  label?: string
  ariaLabel?: string
}>()

const model = defineModel<T>({ required: true })
const labelId = useId()
const buttons = useTemplateRef<HTMLButtonElement[]>('buttons')

/** Стрілки перемикають на сусідній сегмент (по колу), як у нативній групі radio */
const ARROW_KEY_STEP: Partial<Record<string, 1 | -1>> = {
  ArrowRight: 1,
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowUp: -1,
}

function onKeydown(event: KeyboardEvent, index: number) {
  const step = ARROW_KEY_STEP[event.key]
  if (!step) return
  event.preventDefault()
  const next = (index + step + options.length) % options.length
  const option = options[next]
  if (!option) return
  model.value = option.value
  buttons.value?.[next]?.focus()
}
</script>

<template>
  <div class="flex flex-col gap-2">
    <p
      v-if="label"
      :id="labelId"
      class="text-label-mono text-dark"
    >
      {{ label }}
    </p>
    <div
      role="radiogroup"
      :aria-labelledby="label ? labelId : undefined"
      :aria-label="label ? undefined : ariaLabel"
      class="flex gap-1 rounded-[14px] border-3 border-dark bg-white p-1"
    >
      <button
        v-for="(option, index) in options"
        :key="option.value"
        ref="buttons"
        type="button"
        role="radio"
        :aria-checked="model === option.value"
        :tabindex="model === option.value ? 0 : -1"
        class="flex-1 rounded-[10px] px-[18px] py-2.5 leading-[1.5] font-bold whitespace-nowrap transition-colors focus:outline-none focus-visible:ring-3 focus-visible:ring-dark/40"
        :class="model === option.value ? 'bg-dark text-yellow' : 'text-dark hover:bg-primary-background'"
        @click="model = option.value"
        @keydown="onKeydown($event, index)"
      >
        {{ option.label }}
      </button>
    </div>
  </div>
</template>
