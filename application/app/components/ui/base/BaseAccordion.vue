<script setup lang="ts">
// Акордеон: група секцій BaseAccordionItem, що розгортаються. Тримає, які секції відкриті.
// multiple — можна відкрити кілька секцій одразу; без нього відкриття однієї закриває решту
const { multiple = true } = defineProps<{
  multiple?: boolean
}>()

const openIds = ref<string[]>([])

const context: AccordionContext = {
  isOpen: id => openIds.value.includes(id),
  toggle: (id) => {
    if (openIds.value.includes(id)) {
      openIds.value = openIds.value.filter(openId => openId !== id)
    }
    else {
      openIds.value = multiple ? [...openIds.value, id] : [id]
    }
  },
  register: (id, defaultOpen) => {
    // Без multiple відкритою одразу лишається лише перша секція з defaultOpen
    if (defaultOpen && (multiple || openIds.value.length === 0)) openIds.value = [...openIds.value, id]
  },
  unregister: (id) => {
    openIds.value = openIds.value.filter(openId => openId !== id)
  },
}

provide(ACCORDION_KEY, context)
</script>

<template>
  <div class="flex flex-col gap-4">
    <slot />
  </div>
</template>
