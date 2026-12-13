<script setup lang="ts">
// Текстове поле (Figma: Form kit → Text Field). Стани: default, focus, error, disabled
const {
  placeholder = '',
  type = 'text',
  id,
  required = false,
  disabled = false,
  invalid = false,
  size = 'lg',
} = defineProps<{
  placeholder?: string
  type?: string
  id: string
  required?: boolean
  disabled?: boolean
  invalid?: boolean
  size?: ControlSize
}>()

const model = defineModel<string>({ required: true })

// Не v-model на <input>: з type="number" Vue сам перетворив би значення на число, а модель — завжди рядок
function onInput(event: Event) {
  model.value = (event.target as HTMLInputElement).value
}
</script>

<template>
  <input
    :id="id"
    :required="required"
    :disabled="disabled"
    :value="model"
    :placeholder="placeholder"
    :type="type"
    :aria-invalid="invalid || undefined"
    class="w-full font-medium text-dark transition-[background-color,box-shadow] placeholder:text-muted focus:shadow-primary-shadow focus:outline-none"
    :class="[CONTROL_SIZE_CLASSES[size], BRUTAL_BORDER, BRUTAL_DISABLED, invalid ? 'bg-pink' : 'bg-white focus:bg-yellow']"
    @input="onInput"
  >
</template>
