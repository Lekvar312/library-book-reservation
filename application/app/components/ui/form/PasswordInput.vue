<script setup lang="ts">
const { id, placeholder = "", required = false } = defineProps<{
  id: string;
  placeholder?: string;
  required?: boolean;
}>();

const model = defineModel<string>({ default: "" });
</script>
<template>
  <BaseInput :id="id" v-model="model" type="password" :placeholder="placeholder" :required="required" />
</template>
