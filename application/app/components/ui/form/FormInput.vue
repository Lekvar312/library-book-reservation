<script setup lang="ts">
// Поле з підписом, підказкою та помилкою (Figma: Form kit → Text Field)
const {
  modelValue,
  placeholder = "",
  type = "text",
  id,
  label,
  required = false,
  disabled = false,
  message,
  error,
  autocomplete,
} = defineProps<{
  modelValue: string;
  placeholder?: string;
  type?: string;
  id: string;
  label?: string;
  required?: boolean;
  disabled?: boolean;
  /** Підказка під полем */
  message?: string;
  /** Текст помилки: вмикає стан Error */
  error?: string;
  autocomplete?: string;
}>();

const emit = defineEmits<{
  (e: "update:modelValue", value: string): void;
}>();

const slots = useSlots();
const hasTrailing = computed(() => Boolean(slots.trailing) || Boolean(error));
const describedBy = computed(() => (error ? `${id}-error` : message ? `${id}-hint` : undefined));
</script>
<template>
  <div class="flex flex-col gap-2">
    <label
      v-if="label"
      :for="id"
      class="text-label-mono cursor-pointer"
      :class="disabled ? 'text-muted' : 'text-dark'"
    >
      {{ label }}<span v-if="required" aria-hidden="true"> *</span>
    </label>

    <div class="relative">
      <BaseInput
        :id="id"
        :required="required"
        :disabled="disabled"
        :invalid="Boolean(error)"
        :model-value="modelValue"
        :placeholder="placeholder"
        :type="type"
        :autocomplete="autocomplete"
        :aria-describedby="describedBy"
        :class="{ 'pr-14': hasTrailing && !slots.trailing, 'pr-24': slots.trailing && error, 'pr-[52px]': slots.trailing && !error }"
        @update:model-value="emit('update:modelValue', $event)"
      />
      <div v-if="hasTrailing" class="absolute inset-y-0 right-[18px] flex items-center gap-2.5">
        <slot name="trailing" />
        <span
          v-if="error"
          aria-hidden="true"
          class="flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-dark bg-pink font-display text-sm leading-none font-bold text-dark"
        >!</span>
      </div>
    </div>

    <slot name="below" />

    <p v-if="error" :id="`${id}-error`" class="text-sm leading-[1.4] font-bold text-dark">{{ error }}</p>
    <p v-else-if="message" :id="`${id}-hint`" class="text-sm leading-[1.4] font-medium text-muted">{{ message }}</p>
  </div>
</template>
