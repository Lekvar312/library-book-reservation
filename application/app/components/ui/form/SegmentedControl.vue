<script setup lang="ts" generic="T extends string">
// Перемикач-сегменти (Figma: Form kit → Segmented Control). Семантика radiogroup з навігацією стрілками.
// Сегмент може мати іконку; з iconOnly підпис сегмента лишається для читачів екрана й у підказці
const { options, label, ariaLabel, size = 'lg', iconOnly = false } = defineProps<{
  options: readonly { value: T, label: string, icon?: string }[]
  label?: string
  ariaLabel?: string
  /** md — поруч із полями розміру md (висота 50px), lg — у формах і модалках */
  size?: ControlSize
  /** Лише іконки: квадратні сегменти, підпис — aria-label і title */
  iconOnly?: boolean
}>()

const model = defineModel<T>({ required: true })
const labelId = useId()
const buttons = useTemplateRef<HTMLButtonElement[]>('buttons')

/** Стрілки перемикають на сусідній сегмент (по колу), як у нативній групі radio */
/** Відступи сегмента. Висота сегментів однакова з текстом і без: іконка — 24px, як рядок тексту */
const SEGMENT_PADDING: Record<ControlSize, string> = {
  md: 'px-3 py-1.5',
  lg: 'px-[18px] py-2.5',
}
const ICON_SEGMENT_PADDING: Record<ControlSize, string> = {
  md: 'p-1.5',
  lg: 'p-2.5',
}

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
        :aria-label="iconOnly ? option.label : undefined"
        :title="iconOnly ? option.label : undefined"
        class="flex flex-1 items-center justify-center gap-2 rounded-[10px] leading-[1.5] font-bold whitespace-nowrap transition-colors focus:outline-none focus-visible:ring-3 focus-visible:ring-dark/40"
        :class="[
          iconOnly ? ICON_SEGMENT_PADDING[size] : SEGMENT_PADDING[size],
          model === option.value ? 'bg-dark text-yellow' : 'text-dark hover:bg-primary-background',
        ]"
        @click="model = option.value"
        @keydown="onKeydown($event, index)"
      >
        <UIcon
          v-if="option.icon"
          :name="option.icon"
          class="size-6 shrink-0"
        />
        <template v-if="!iconOnly">
          {{ option.label }}
        </template>
      </button>
    </div>
  </div>
</template>
