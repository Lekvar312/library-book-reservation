import type { InjectionKey, Ref } from "vue";

export type FormErrors = Partial<Record<string, string>>;

export interface FormContext {
  /** Помилки полів за їхнім name */
  errors: Readonly<Ref<FormErrors>>;
  pending: Readonly<Ref<boolean>>;
  setErrors: (errors: FormErrors) => void;
  clearErrors: () => void;
}

export const FORM_CONTEXT_KEY: InjectionKey<FormContext> = Symbol("form-context");

/** Контекст найближчої FormComponent (null, якщо поле поза формою) */
export function useFormContext(): FormContext | null {
  return inject(FORM_CONTEXT_KEY, null);
}

/** Помилка поля: явний проп має пріоритет над помилкою з форми */
export function useFieldError(name: () => string | undefined, error: () => string | undefined) {
  const form = useFormContext();
  return computed(() => {
    const explicit = error();
    if (explicit) return explicit;
    const key = name();
    return key ? form?.errors.value[key] : undefined;
  });
}
