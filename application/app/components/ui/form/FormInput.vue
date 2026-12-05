<script setup lang="ts">
// Поле з підписом, підказкою та помилкою (Figma: Form kit → Text Field).
// Усередині FormComponent помилку бере з форми за name; явний проп error має пріоритет
const props = defineProps<{
  /** Ключ поля у state форми: за ним шукається помилка валідації */
  name?: string;
  id?: string;
  label?: string;
  placeholder?: string;
  type?: string;
  required?: boolean;
  disabled?: boolean;
  /** Підказка під полем */
  message?: string;
  /** Текст помилки: вмикає стан Error */
  error?: string;
  autocomplete?: string;
}>();

const model = defineModel<string>({ default: "" });

const slots = useSlots();
const fallbackId = useId();
const inputId = computed(() => props.id ?? (props.name ? `field-${props.name}-${fallbackId}` : fallbackId));
const error = useFieldError(
  () => props.name,
  () => props.error,
);

const hasTrailing = computed(() => Boolean(slots.trailing) || Boolean(error.value));
const describedBy = computed(() =>
  error.value ? `${inputId.value}-error` : props.message ? `${inputId.value}-hint` : undefined,
);
</script>
<template>
  <div class="flex flex-col gap-2">
    <label
      v-if="label"
      :for="inputId"
      class="text-label-mono cursor-pointer"
      :class="disabled ? 'text-muted' : 'text-dark'"
    >
      {{ label }}<span v-if="required" aria-hidden="true"> *</span>
    </label>

    <div class="relative">
      <BaseInput
        :id="inputId"
        v-model="model"
        :name="name"
        :required="required"
        :disabled="disabled"
        :invalid="Boolean(error)"
        :placeholder="placeholder"
        :type="type"
        :autocomplete="autocomplete"
        :aria-describedby="describedBy"
        :class="{ 'pr-14': hasTrailing && !slots.trailing, 'pr-24': slots.trailing && error, 'pr-[52px]': slots.trailing && !error }"
      />
      <div v-if="hasTrailing" class="absolute inset-y-0 right-[18px] flex items-center gap-2.5">
        <slot :id="inputId" name="trailing" />
        <span
          v-if="error"
          aria-hidden="true"
          class="flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-dark bg-pink font-display text-sm leading-none font-bold text-dark"
        >!</span>
      </div>
    </div>

    <slot name="below" />

    <p v-if="error" :id="`${inputId}-error`" class="text-sm leading-[1.4] font-bold text-dark">{{ error }}</p>
    <p v-else-if="message" :id="`${inputId}-hint`" class="text-sm leading-[1.4] font-medium text-muted">{{ message }}</p>
  </div>
</template>
