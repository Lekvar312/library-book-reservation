<script setup lang="ts">
// Текстове поле (Figma: Form kit → Text Field). Стани: default, focus, error, disabled
const {
  modelValue,
  placeholder = "",
  type = "text",
  id,
  required = false,
  disabled = false,
  invalid = false,
} = defineProps<{
  modelValue: string;
  placeholder?: string;
  type?: string;
  id: string;
  required?: boolean;
  disabled?: boolean;
  invalid?: boolean;
}>();

const emit = defineEmits<{
  (e: "update:modelValue", value: string): void;
}>();

const updateModelValue = (event: Event) => {
  const target = event.target as HTMLInputElement;
  emit("update:modelValue", target.value);
};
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
    class="w-full rounded-xl border-[3px] border-dark px-[18px] py-4 text-xl leading-[1.45] font-medium text-dark transition-[background-color,box-shadow] placeholder:text-muted focus:shadow-primary-shadow focus:outline-none disabled:cursor-not-allowed disabled:border-dashed disabled:border-muted disabled:bg-primary-background disabled:text-muted"
    :class="invalid ? 'bg-pink' : 'bg-white focus:bg-yellow'"
    @input="updateModelValue"
  >
</template>
