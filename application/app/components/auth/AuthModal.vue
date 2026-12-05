<script setup lang="ts">
import type { AuthModalMode } from "~/composables/useAuthModal";
import type { FormContext } from "~/composables/useFormContext";
import type { LoginInput, RegisterInput } from "#shared/utils/auth-schemas";

const { isOpen, mode, redirectTo, close } = useAuthModal();
const { fetch: refreshSession } = useUserSession();

const dialog = useTemplateRef<HTMLDialogElement>("dialog");

// Поки модалка відкрита, сторінка під нею не прокручується
useBodyScrollLock(isOpen);

const MODES = [
  { value: "login", label: "Вхід" },
  { value: "register", label: "Реєстрація" },
] as const satisfies readonly { value: AuthModalMode; label: string }[];

const emptyForm = () => ({ name: "", email: "", password: "" });
const form = reactive(emptyForm());
const authForm = useTemplateRef<{ clearErrors: () => void }>("authForm");

function resetForm() {
  Object.assign(form, emptyForm());
  authForm.value?.clearErrors();
}

const isLogin = computed(() => mode.value === "login");
const schema = computed(() => (isLogin.value ? loginSchema : registerSchema));
const content = computed(() =>
  isLogin.value
    ? { title: "Вхід", subtitle: "Увійди, щоб бронювати книжки й стежити за резервуваннями.", submit: "Увійти" }
    : { title: "Реєстрація", subtitle: "Поля з * обов’язкові. Дані бачить лише бібліотека.", submit: "Зареєструватися" },
);

// Нативний <dialog> у модальному режимі: фокус усередині, Esc закриває, решта сторінки недоступна
// Після закриття (хрестик, Esc, клік повз, успішний вхід) введені дані, зокрема пароль, не зберігаються
watch(isOpen, (open) => {
  if (!open) resetForm();
  if (!dialog.value) return;
  if (open && !dialog.value.open) dialog.value.showModal();
  else if (!open && dialog.value.open) dialog.value.close();
});

onMounted(() => {
  if (isOpen.value) dialog.value?.showModal();
});

watch(mode, () => authForm.value?.clearErrors());

function onBackdropClick(event: MouseEvent) {
  if (event.target === dialog.value) close();
}

async function onSubmit(data: LoginInput | RegisterInput, { setErrors }: FormContext) {
  try {
    await $fetch(isLogin.value ? "/api/auth/login" : "/api/auth/register", { method: "POST", body: data });
  } catch (e) {
    const { statusCode, data: body } = e as { statusCode?: number; data?: { message?: string } };
    // Email уже зайнятий: показуємо біля поля, решту помилок форма покаже загальним повідомленням
    if (statusCode === 409 && body?.message) return setErrors({ email: body.message });
    throw e;
  }
  await refreshSession();
  // Спершу перехід, потім закриття: інакше очищення ?auth= з адреси перебило б навігацію
  if (redirectTo.value) await navigateTo(redirectTo.value);
  close();
}
</script>
<template>
  <dialog
    ref="dialog"
    aria-labelledby="auth-modal-title"
    aria-describedby="auth-modal-subtitle"
    class="m-auto max-h-[calc(100dvh-2rem)] w-[min(100%-2rem,560px)] overflow-y-auto overscroll-contain rounded-[18px] border-[3px] border-dark bg-white p-0 text-dark shadow-brutal-6 backdrop:bg-dark/60"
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
            {{ content.title }}
          </h2>
          <p id="auth-modal-subtitle" class="leading-[1.5] font-medium text-muted">{{ content.subtitle }}</p>
        </div>
        <BaseIconButton label="Закрити" @click="close">
          <UIcon name="i-lucide-x" class="size-[22px]" />
        </BaseIconButton>
      </div>

      <SegmentedControl v-model="mode" :options="MODES" aria-label="Вхід або реєстрація" />

      <FormComponent ref="authForm" :schema="schema" :state="form" @submit="onSubmit">
        <FormInput
          v-if="!isLogin"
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
          :message="isLogin ? undefined : 'Використовуватимемо для входу та сповіщень'"
          required
        />
        <PasswordInput
          v-model="form.password"
          :autocomplete="isLogin ? 'current-password' : 'new-password'"
          :message="isLogin ? undefined : 'Щонайменше 8 символів'"
          :show-strength="!isLogin"
          required
        />

        <template #actions="{ pending }">
          <div class="mt-1 flex border-t-[3px] border-dark pt-6 sm:justify-end">
            <BaseCta type="submit" arrow :disabled="pending" class="w-full sm:w-auto">
              {{ pending ? "Зачекай…" : content.submit }}
            </BaseCta>
          </div>
        </template>
      </FormComponent>
    </div>
  </dialog>
</template>
