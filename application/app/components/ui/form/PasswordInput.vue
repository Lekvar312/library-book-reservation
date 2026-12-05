<script setup lang="ts">
import eyeIcon from '~/assets/icons/eye.svg'

// Поле пароля (Figma: Form kit → Password Field): кнопка «показати» і шкала надійності
const {
  name = 'password',
  id,
  label = 'Пароль',
  placeholder = '',
  required = false,
  autocomplete,
  message,
  error,
  showStrength = false,
} = defineProps<{
  /** Ключ поля у state форми (див. FormInput) */
  name?: string
  id?: string
  label?: string
  placeholder?: string
  required?: boolean
  autocomplete?: string
  message?: string
  error?: string
  /** Показувати шкалу надійності (для нового пароля) */
  showStrength?: boolean
}>()

const model = defineModel<string>({ default: '' })
const isPasswordVisible = ref(false)

const strengthSegments = MAX_PASSWORD_STRENGTH_SCORE
const strength = computed(() => (showStrength ? getPasswordStrength(model.value) : null))
const hint = computed(() => strength.value?.label ?? message)
</script>

<template>
  <FormInput
    :id="id"
    v-model="model"
    :name="name"
    :label="label"
    :type="isPasswordVisible ? 'text' : 'password'"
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
        :aria-label="isPasswordVisible ? 'Сховати пароль' : 'Показати пароль'"
        :aria-pressed="isPasswordVisible"
        :aria-controls="inputId"
        @click="isPasswordVisible = !isPasswordVisible"
      >
        <img
          :src="eyeIcon"
          alt=""
          width="22"
          height="22"
          :class="{ 'opacity-50': isPasswordVisible }"
        >
      </button>
    </template>

    <template
      v-if="strength"
      #below
    >
      <div
        class="flex gap-1.5"
        aria-hidden="true"
      >
        <span
          v-for="segment in strengthSegments"
          :key="segment"
          class="h-2.5 flex-1 rounded-full border-2 border-dark"
          :class="segment <= strength.score ? strength.color : 'bg-white'"
        />
      </div>
    </template>
  </FormInput>
</template>
