<script setup lang="ts">
// Текстове поле (Figma: Form kit → Text Field). Стани: default, focus, error, disabled
const {
  modelValue,
  placeholder = '',
  type = 'text',
  id,
  required = false,
  disabled = false,
  invalid = false,
  size = 'lg',
} = defineProps<{
  modelValue: string
  placeholder?: string
  type?: string
  id: string
  required?: boolean
  disabled?: boolean
  invalid?: boolean
  size?: ControlSize
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
}>()

function onInput(event: Event) {
  const input = event.target as HTMLInputElement
  emit('update:modelValue', input.value)
}
</script>

<template>
  <input
    :id="id"
    :required="required"
    :disabled="disabled"
    :value="modelValue"
    :placeholder="placeholder"
    :type="type"
    :aria-invalid="invalid || undefined"
    class="w-full font-medium text-dark transition-[background-color,box-shadow] placeholder:text-muted focus:shadow-primary-shadow focus:outline-none"
    :class="[CONTROL_SIZE_CLASSES[size], BRUTAL_BORDER, BRUTAL_DISABLED, invalid ? 'bg-pink' : 'bg-white focus:bg-yellow']"
    @input="onInput"
  >
</template>
