<script setup lang="ts">
// Активні фільтри каталогу пілюлями над списком книг: видно, що застосовано, і кожен знімається одним кліком
const filters = defineModel<CatalogFilters>({ required: true })

interface Chip {
  key: string
  label: string
  remove: () => void
}

function update(patch: Partial<CatalogFilters>) {
  filters.value = { ...filters.value, ...patch }
}

function yearsLabel({ yearFrom, yearTo }: CatalogFilters): string {
  if (yearFrom !== undefined && yearTo !== undefined) return yearFrom === yearTo ? `${yearFrom}` : `${yearFrom}–${yearTo}`
  return yearFrom !== undefined ? `з ${yearFrom}` : `по ${yearTo}`
}

const chips = computed<Chip[]>(() => {
  const current = filters.value
  const result: Chip[] = current.genre.map(genre => ({
    key: `genre:${genre}`,
    label: genre,
    remove: () => update({ genre: current.genre.filter(value => value !== genre) }),
  }))
  if (current.available) {
    result.push({ key: 'available', label: 'Лише доступні', remove: () => update({ available: false }) })
  }
  if (current.yearFrom !== undefined || current.yearTo !== undefined) {
    result.push({
      key: 'years',
      label: `Рік: ${yearsLabel(current)}`,
      remove: () => update({ yearFrom: undefined, yearTo: undefined }),
    })
  }
  return result
})
</script>

<template>
  <ul
    v-if="chips.length > 0"
    aria-label="Активні фільтри"
    class="flex flex-wrap gap-2"
  >
    <li
      v-for="chip in chips"
      :key="chip.key"
    >
      <button
        type="button"
        class="flex items-center gap-2 bg-white transition-colors hover:bg-yellow focus:outline-none focus-visible:ring-3 focus-visible:ring-dark/40"
        :class="MONO_PILL"
        :aria-label="`Прибрати фільтр «${chip.label}»`"
        @click="chip.remove"
      >
        {{ chip.label }}
        <UIcon
          name="i-lucide-x"
          class="size-4"
          aria-hidden="true"
        />
      </button>
    </li>
  </ul>
</template>
