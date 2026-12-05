<script setup lang="ts">
import type { AuthModalMode } from '~/composables/useAuthModal'
import type { FormContext } from '~/composables/useFormContext'
import type { LoginInput, RegisterInput } from '#shared/utils/auth-schemas'

const { isOpen, mode, redirectTo, close } = useAuthModal()
const { fetch: refreshSession } = useUserSession()
const { $api } = useNuxtApp()

const dialog = useTemplateRef<HTMLDialogElement>('dialog')

// Поки модалка відкрита, сторінка під нею не прокручується
useBodyScrollLock(isOpen)

/** Усе, що відрізняє вхід від реєстрації: тексти, схема, endpoint і поведінка полів. */
const MODE_CONFIG = {
  login: {
    tabLabel: 'Вхід',
    title: 'Вхід',
    subtitle: 'Увійди, щоб бронювати книжки й стежити за резервуваннями.',
    submitLabel: 'Увійти',
    endpoint: API_ROUTES.LOGIN,
    schema: loginSchema,
    showNameField: false,
    emailHint: undefined,
    passwordHint: undefined,
    passwordAutocomplete: 'current-password',
    showPasswordStrength: false,
  },
  register: {
    tabLabel: 'Реєстрація',
    title: 'Реєстрація',
    subtitle: 'Поля з * обов’язкові. Дані бачить лише бібліотека.',
    submitLabel: 'Зареєструватися',
    endpoint: API_ROUTES.REGISTER,
    schema: registerSchema,
    showNameField: true,
    emailHint: 'Використовуватимемо для входу та сповіщень',
    passwordHint: `Щонайменше ${PASSWORD_LENGTH.min} символів`,
    passwordAutocomplete: 'new-password',
    showPasswordStrength: true,
  },
} as const satisfies Record<AuthModalMode, unknown>

const MODE_OPTIONS = (Object.keys(MODE_CONFIG) as AuthModalMode[]).map(value => ({
  value,
  label: MODE_CONFIG[value].tabLabel,
}))

const PENDING_LABEL = 'Зачекай…'
/** Якщо сервер не надіслав тексту для 409 */
const EMAIL_TAKEN_FALLBACK = 'Цей email вже зареєстровано'

const config = computed(() => MODE_CONFIG[mode.value])

const createEmptyForm = () => ({ name: '', email: '', password: '' })
const form = reactive(createEmptyForm())
const authForm = useTemplateRef<{ clearErrors: () => void }>('authForm')

function resetForm() {
  Object.assign(form, createEmptyForm())
  authForm.value?.clearErrors()
}

// Нативний <dialog> у модальному режимі: фокус усередині, Esc закриває, решта сторінки недоступна
// Після закриття (хрестик, Esc, клік повз, успішний вхід) введені дані, зокрема пароль, не зберігаються
watch(isOpen, (open) => {
  if (!open) resetForm()
  if (!dialog.value) return
  if (open && !dialog.value.open) dialog.value.showModal()
  else if (!open && dialog.value.open) dialog.value.close()
})

onMounted(() => {
  if (isOpen.value) dialog.value?.showModal()
})

watch(mode, () => authForm.value?.clearErrors())

function onBackdropClick(event: MouseEvent) {
  if (event.target === dialog.value) close()
}

async function onSubmit(data: LoginInput | RegisterInput, { setErrors }: FormContext) {
  try {
    await $api(config.value.endpoint, { method: 'POST', body: data })
  }
  catch (error) {
    // Email уже зайнятий: показуємо біля поля, решту помилок форма покаже загальним повідомленням
    if (getApiErrorStatus(error) === HTTP_STATUS.CONFLICT) {
      return setErrors({ email: getApiErrorMessage(error, EMAIL_TAKEN_FALLBACK) })
    }
    throw error
  }
  await refreshSession()
  // Спершу перехід, потім закриття: інакше очищення ?auth= з адреси перебило б навігацію
  if (redirectTo.value) await navigateTo(redirectTo.value)
  close()
}
</script>

<template>
  <dialog
    ref="dialog"
    aria-labelledby="auth-modal-title"
    aria-describedby="auth-modal-subtitle"
    class="m-auto max-h-[calc(100dvh-2rem)] w-[min(100%-2rem,560px)] overflow-y-auto overscroll-contain rounded-[18px] border-3 border-dark bg-white p-0 text-dark shadow-brutal-6 backdrop:bg-dark/60"
    @close="close"
    @click="onBackdropClick"
  >
    <div class="flex flex-col gap-6 p-6 sm:p-10">
      <div class="flex items-start justify-between gap-4">
        <div class="flex min-w-0 flex-col gap-1.5">
          <h2
            id="auth-modal-title"
            class="font-display text-[34px] leading-[1.05] font-extrabold tracking-[-0.02em] sm:text-5xl"
          >
            {{ config.title }}
          </h2>
          <p
            id="auth-modal-subtitle"
            class="leading-[1.5] font-medium text-muted"
          >
            {{ config.subtitle }}
          </p>
        </div>
        <BaseIconButton
          label="Закрити"
          @click="close"
        >
          <UIcon
            name="i-lucide-x"
            class="size-[22px]"
          />
        </BaseIconButton>
      </div>

      <SegmentedControl
        v-model="mode"
        :options="MODE_OPTIONS"
        aria-label="Вхід або реєстрація"
      />

      <FormComponent
        ref="authForm"
        :schema="config.schema"
        :state="form"
        @submit="onSubmit"
      >
        <FormInput
          v-if="config.showNameField"
          v-model="form.name"
          name="name"
          label="Ім’я"
          placeholder="Олена Коваль"
          autocomplete="name"
          required
        />
        <FormInput
          v-model="form.email"
          name="email"
          type="email"
          label="Email"
          placeholder="olena@mail.com"
          autocomplete="email"
          :message="config.emailHint"
          required
        />
        <PasswordInput
          v-model="form.password"
          :autocomplete="config.passwordAutocomplete"
          :message="config.passwordHint"
          :show-strength="config.showPasswordStrength"
          required
        />

        <template #actions="{ pending }">
          <div class="mt-1 flex border-t-3 border-dark pt-6 sm:justify-end">
            <BaseCta
              type="submit"
              arrow
              :disabled="pending"
              class="w-full sm:w-auto"
            >
              {{ pending ? PENDING_LABEL : config.submitLabel }}
            </BaseCta>
          </div>
        </template>
      </FormComponent>
    </div>
  </dialog>
</template>
