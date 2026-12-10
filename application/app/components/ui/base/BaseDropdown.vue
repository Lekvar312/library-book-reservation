<script setup lang="ts" generic="T extends string">
import checkIcon from "~/assets/icons/check.svg";

// Випадний список (кастомний select) у стилі BaseInput.
// Доступність за шаблоном WAI-ARIA «Select-Only Combobox»: фокус завжди на кнопці-комбобоксі,
// активний пункт списку вказує aria-activedescendant. Клавіатура — як у нативного select:
// стрілки, Home/End, Enter/Пробіл, Escape, Tab, пошук за першими літерами
const {
  options,
  label,
  hideLabel = false,
  disabled = false,
  size = "lg",
} = defineProps<{
  options: readonly { value: T; label: string }[];
  /** Підпис поля. Обов'язковий: без нього екранний читач не скаже, що це за список */
  label: string;
  /** Підпис лише для екранних читачів */
  hideLabel?: boolean;
  disabled?: boolean;
  size?: ControlSize;
}>();

const model = defineModel<T>({ required: true });

/** Літери, набрані з паузою не довше за цю, шукаються разом: «сп» → «Спочатку…» */
const TYPEAHEAD_RESET_MS = 500;
/** Галочка в зеленому колі біля вибраного пункту (як у BaseAlert) */
const CHECK_ICON_SIZE = 14;

const labelId = useId();
const listboxId = useId();
const combobox = useTemplateRef<HTMLDivElement>("combobox");
const listbox = useTemplateRef<HTMLUListElement>("listbox");

const isOpen = ref(false);
/** Пункт, на якому «курсор» у відкритому списку (ще не вибраний) */
const activeIndex = ref(-1);

const selectedIndex = computed(() => options.findIndex((option) => option.value === model.value));
const selectedLabel = computed(() => options[selectedIndex.value]?.label ?? "");

function optionId(index: number): string {
  return `${listboxId}-option-${index}`;
}

function open(startIndex = selectedIndex.value) {
  if (disabled || options.length === 0) return;
  isOpen.value = true;
  activeIndex.value = Math.max(startIndex, 0);
}

function close() {
  isOpen.value = false;
}

function select(index: number) {
  const option = options[index];
  if (option) model.value = option.value;
  close();
}

function moveActive(index: number) {
  activeIndex.value = Math.min(Math.max(index, 0), options.length - 1);
}

// Активний пункт завжди видно, навіть коли список прокручується
watch([activeIndex, isOpen], async () => {
  if (!isOpen.value) return;
  await nextTick();
  listbox.value?.children[activeIndex.value]?.scrollIntoView({ block: "nearest" });
});

let typeahead = "";
let typeaheadTimer: ReturnType<typeof setTimeout> | undefined;
onScopeDispose(() => clearTimeout(typeaheadTimer));

/** Перший пункт після поточного, що починається з набраних літер (по колу) */
function findByTypeahead(char: string): number {
  clearTimeout(typeaheadTimer);
  typeaheadTimer = setTimeout(() => {
    typeahead = "";
  }, TYPEAHEAD_RESET_MS);
  typeahead += char.toLocaleLowerCase("uk");

  // Та сама літера кілька разів поспіль («ссс») — перебираємо пункти на цю літеру
  const isRepeated = [...typeahead].every((letter) => letter === typeahead[0]);
  const query = isRepeated ? typeahead.charAt(0) : typeahead;
  const from = isOpen.value ? activeIndex.value : selectedIndex.value;
  // Шукаємо з наступного пункту, щоб повтор літери переходив далі; довший запит уточнює поточний
  const start = query.length === 1 ? from + 1 : from;
  for (let step = 0; step < options.length; step++) {
    const index = (start + step + options.length) % options.length;
    if (options[index]?.label.toLocaleLowerCase("uk").startsWith(query)) return index;
  }
  return -1;
}

function onKeydown(event: KeyboardEvent) {
  if (disabled) return;
  const { key, altKey } = event;

  // Друкований символ: шукаємо пункт за першими літерами. Пробіл — лише якщо вже щось набрано («за н…»)
  const isPrintable = key.length === 1 && !event.ctrlKey && !event.metaKey && !altKey;
  if (isPrintable && (key !== " " || typeahead)) {
    event.preventDefault();
    const index = findByTypeahead(key);
    if (index === -1) return;
    if (isOpen.value) moveActive(index);
    else open(index);
    return;
  }

  if (!isOpen.value) {
    if (["ArrowDown", "ArrowUp", "Enter", " "].includes(key)) {
      event.preventDefault();
      open();
    } else if (key === "Home" || key === "End") {
      event.preventDefault();
      open(key === "Home" ? 0 : options.length - 1);
    }
    return;
  }

  switch (key) {
    case "ArrowDown":
      event.preventDefault();
      moveActive(activeIndex.value + 1);
      break;
    case "ArrowUp":
      event.preventDefault();
      // Alt+↑ — вибрати й закрити, як у нативного select
      if (altKey) select(activeIndex.value);
      else moveActive(activeIndex.value - 1);
      break;
    case "Home":
      event.preventDefault();
      moveActive(0);
      break;
    case "End":
      event.preventDefault();
      moveActive(options.length - 1);
      break;
    case "Enter":
    case " ":
      event.preventDefault();
      select(activeIndex.value);
      break;
    case "Escape":
      event.preventDefault();
      close();
      break;
    // Tab вибирає активний пункт, а фокус іде далі звичним шляхом
    case "Tab":
      select(activeIndex.value);
      break;
  }
}

// Ті самі стани, що в BaseInput. BRUTAL_DISABLED тут не підходить: його disabled: не діє на div
const triggerClass = computed(() => {
  const sizeClass = CONTROL_SIZE_CLASSES[size];
  if (disabled) return [sizeClass, "cursor-not-allowed rounded-xl border-3 border-dashed border-muted bg-primary-background text-muted"];
  return [
    sizeClass,
    BRUTAL_BORDER,
    "cursor-pointer text-dark focus:bg-yellow focus:shadow-primary-shadow",
    isOpen.value ? "bg-yellow shadow-primary-shadow" : "bg-white",
  ];
});

function onClickTrigger() {
  if (isOpen.value) close();
  else open();
}

// Клік мимо списку забирає фокус із комбобокса — закриваємо.
// Клік по самому списку фокус не забирає (mousedown.prevent на ньому)
function onFocusout(event: FocusEvent) {
  if (!combobox.value?.contains(event.relatedTarget as Node | null)) close();
}

function onOptionClick(index: number) {
  select(index);
  combobox.value?.focus();
}
</script>

<template>
  <div class="relative">
    <!-- <label for> працює лише з полями форми, тож клік по підпису фокусує комбобокс вручну -->
    <span :id="labelId" :class="hideLabel ? 'sr-only' : 'mb-2 block text-label-mono text-dark'" @click="combobox?.focus()">
      {{ label }}
    </span>

    <div
      ref="combobox"
      role="combobox"
      :tabindex="disabled ? -1 : 0"
      :aria-labelledby="labelId"
      :aria-controls="listboxId"
      :aria-expanded="isOpen"
      aria-haspopup="listbox"
      :aria-activedescendant="isOpen && activeIndex >= 0 ? optionId(activeIndex) : undefined"
      :aria-disabled="disabled || undefined"
      class="flex w-full items-center justify-between gap-3 font-medium transition-[background-color,box-shadow] select-none focus:outline-none"
      :class="triggerClass"
      @click="onClickTrigger"
      @keydown="onKeydown"
      @focusout="onFocusout"
    >
      <span class="truncate">{{ selectedLabel }}</span>
      <UIcon
        name="i-lucide-chevron-down"
        class="shrink-0 transition-transform"
        :class="size === 'lg' ? 'size-6' : 'size-5'"
        :style="{ rotate: isOpen ? '180deg' : undefined }"
        aria-hidden="true"
      />
    </div>

    <!-- Список у DOM і закритим: aria-controls має вказувати на наявний елемент -->
    <ul
      :id="listboxId"
      ref="listbox"
      role="listbox"
      :aria-labelledby="labelId"
      tabindex="-1"
      class="absolute inset-x-0 top-full z-30 mt-2 max-h-80 overflow-y-auto rounded-xl border-3 border-dark bg-white p-1.5 shadow-brutal-6"
      :class="{ hidden: !isOpen }"
      @mousedown.prevent
    >
      <li
        v-for="(option, index) in options"
        :id="optionId(index)"
        :key="option.value"
        role="option"
        :aria-selected="option.value === model"
        class="flex cursor-pointer items-center justify-between gap-3 rounded-[10px] font-medium text-dark"
        :class="{
          'px-4 py-3 text-lg leading-[1.4]': size === 'lg',
          'px-3 py-2 text-base leading-[1.5]': size === 'md',
          'bg-yellow': index === activeIndex,
          'font-bold': option.value === model,
        }"
        @mousemove="activeIndex = index"
        @click="onOptionClick(index)"
      >
        {{ option.label }}
        <span
          v-if="option.value === model"
          aria-hidden="true"
          class="flex size-4 shrink-0 items-center justify-center rounded-full border-2 border-dark bg-green"
        >
          <img :src="checkIcon" alt="" :width="CHECK_ICON_SIZE" :height="CHECK_ICON_SIZE" />
        </span>
      </li>
    </ul>
  </div>
</template>
