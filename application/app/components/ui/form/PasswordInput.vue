<script setup lang="ts">
import eyeIcon from "~/assets/icons/eye.svg";

// Поле пароля (Figma: Form kit → Password Field): кнопка «показати» і шкала надійності
const {
  name = "password",
  id,
  label = "Пароль",
  placeholder = "",
  required = false,
  autocomplete,
  message,
  error,
  showStrength = false,
} = defineProps<{
  /** Ключ поля у state форми (див. FormInput) */
  name?: string;
  id?: string;
  label?: string;
  placeholder?: string;
  required?: boolean;
  autocomplete?: string;
  message?: string;
  error?: string;
  showStrength?: boolean;
}>();

const model = defineModel<string>({ default: "" });
const visible = ref(false);

const STRENGTH = [
  { label: "Слабкий пароль", color: "bg-pink" },
  { label: "Слабкий пароль", color: "bg-pink" },
  { label: "Середній пароль", color: "bg-orange" },
  { label: "Добрий пароль", color: "bg-green" },
  { label: "Надійний пароль", color: "bg-green" },
] as const;

const score = computed(() => {
  const value = model.value;
  if (!value) return 0;
  let s = 0;
  if (value.length >= 8) s++;
  if (/\p{Ll}/u.test(value) && /\p{Lu}/u.test(value)) s++;
  if (/\d/.test(value)) s++;
  if (/[^\p{L}\d\s]/u.test(value) || value.length >= 12) s++;
  return Math.max(1, s);
});

const strength = computed(() => STRENGTH[score.value] ?? STRENGTH[0]);
const hint = computed(() => (showStrength && model.value ? strength.value.label : message));
</script>
<template>
  <FormInput
    :id="id"
    v-model="model"
    :name="name"
    :label="label"
    :type="visible ? 'text' : 'password'"
    :placeholder="placeholder"
    :required="required"
    :autocomplete="autocomplete"
    :message="hint"
    :error="error"
  >
    <template #trailing="{ id: inputId }">
      <button
        type="button"
        class="flex size-8 shrink-0 items-center justify-center rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-dark"
        :aria-label="visible ? 'Сховати пароль' : 'Показати пароль'"
        :aria-pressed="visible"
        :aria-controls="inputId"
        @click="visible = !visible"
      >
        <img :src="eyeIcon" alt="" width="22" height="22" :class="{ 'opacity-50': visible }">
      </button>
    </template>

    <template v-if="showStrength && model" #below>
      <div class="flex gap-1.5" aria-hidden="true">
        <span
          v-for="i in 4"
          :key="i"
          class="h-2.5 flex-1 rounded-full border-2 border-dark"
          :class="i <= score ? strength.color : 'bg-white'"
        />
      </div>
    </template>
  </FormInput>
</template>
