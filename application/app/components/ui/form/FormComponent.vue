<script setup lang="ts">
const email = ref("");
const password = ref("");
const emit = defineEmits<{ (e: "submit-form"): void }>();
</script>
<template>
  <form @submit.prevent="emit('submit-form')">
    <FormInput id="user-email" v-model="email" placeholder="email" type="email" label="email" required />
    <PasswordInput id="user-password" v-model="password" required />
  </form>
</template>
