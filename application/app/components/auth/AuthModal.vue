<script setup lang="ts">
import type { AuthModalMode } from "~/composables/useAuthModal";

type Field = "name" | "email" | "password";

const { isOpen, mode, redirectTo, close } = useAuthModal();
const { fetch: refreshSession } = useUserSession();

const dialog = useTemplateRef<HTMLDialogElement>("dialog");

// Поки модалка відкрита, сторінка під нею не прокручується
useBodyScrollLock(isOpen);

const MODES = [
  { value: "login", label: "Вхід" },
  { value: "register", label: "Реєстрація" },
] as const satisfies readonly { value: AuthModalMode; label: string }[];

const form = reactive({ name: "", email: "", password: "" });
const fieldErrors = ref<Partial<Record<Field, string>>>({});
const serverError = ref("");
const pending = ref(false);

const isLogin = computed(() => mode.value === "login");
const content = computed(() =>
  isLogin.value
    ? { title: "Вхід", subtitle: "Увійди, щоб бронювати книжки й стежити за резервуваннями.", submit: "Увійти" }
    : { title: "Реєстрація", subtitle: "Поля з * обов’язкові. Дані бачить лише бібліотека.", submit: "Зареєструватися" },
);

function resetErrors() {
  serverError.value = "";
  fieldErrors.value = {};
}

// Нативний <dialog> у модальному режимі: фокус усередині, Esc закриває, решта сторінки недоступна
watch(isOpen, (open) => {
  if (!dialog.value) return;
  if (open && !dialog.value.open) {
    resetErrors();
    dialog.value.showModal();
  } else if (!open && dialog.value.open) {
    dialog.value.close();
  }
});

onMounted(() => {
  if (isOpen.value) dialog.value?.showModal();
});

watch(mode, resetErrors);

// Помилка поля зникає, щойно користувач почав його виправляти
for (const field of ["name", "email", "password"] as const) {
  watch(
    () => form[field],
    () => {
      if (fieldErrors.value[field]) fieldErrors.value = { ...fieldErrors.value, [field]: undefined };
    },
  );
}

function onBackdropClick(event: MouseEvent) {
  if (event.target === dialog.value) close();
}

async function submit() {
  resetErrors();
  const schema = isLogin.value ? loginSchema : registerSchema;
  const parsed = schema.safeParse(form);
  if (!parsed.success) {
    const errors: Partial<Record<Field, string>> = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0] as Field | undefined;
      if (field && !errors[field]) errors[field] = issue.message;
    }
    fieldErrors.value = errors;
    return;
  }

  pending.value = true;
  try {
    await $fetch(isLogin.value ? "/api/auth/login" : "/api/auth/register", {
      method: "POST",
      body: parsed.data,
    });
    await refreshSession();
    form.password = "";
    // Спершу перехід, потім закриття: інакше очищення ?auth= з адреси перебило б навігацію
    if (redirectTo.value) await navigateTo(redirectTo.value);
    close();
  } catch (e) {
    const { statusCode, data } = e as { statusCode?: number; data?: { message?: string } };
    const message = data?.message || "Не вдалося виконати запит. Спробуй ще раз";
    if (statusCode === 409) fieldErrors.value = { email: message };
    else serverError.value = message;
  } finally {
    pending.value = false;
  }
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

      <BaseAlert v-if="serverError" type="error">{{ serverError }}</BaseAlert>

      <form class="flex flex-col gap-5" novalidate @submit.prevent="submit">
        <FormInput
          v-if="!isLogin"
          id="auth-name"
          v-model="form.name"
          label="Ім’я"
          placeholder="Олена Коваль"
          autocomplete="name"
          :error="fieldErrors.name"
          required
        />
        <FormInput
          id="auth-email"
          v-model="form.email"
          type="email"
          label="Email"
          placeholder="olena@mail.com"
          autocomplete="email"
          :message="isLogin ? undefined : 'Використовуватимемо для входу та сповіщень'"
          :error="fieldErrors.email"
          required
        />
        <PasswordInput
          id="auth-password"
          v-model="form.password"
          :autocomplete="isLogin ? 'current-password' : 'new-password'"
          :message="isLogin ? undefined : 'Щонайменше 8 символів'"
          :error="fieldErrors.password"
          :show-strength="!isLogin"
          required
        />

        <div class="mt-1 flex border-t-[3px] border-dark pt-6 sm:justify-end">
          <BaseCta type="submit" arrow :disabled="pending" class="w-full sm:w-auto">
            {{ pending ? "Зачекай…" : content.submit }}
          </BaseCta>
        </div>
      </form>
    </div>
  </dialog>
</template>
