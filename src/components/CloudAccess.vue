<template>
  <main class="flex min-h-screen items-center justify-center bg-paper px-4 py-10">
    <section class="w-full max-w-md rounded-2xl border border-rule bg-surface p-6 shadow-xl sm:p-8">
      <p class="text-xs font-semibold uppercase tracking-widest text-muted">School finance</p>
      <h1 class="mt-2 text-2xl font-semibold">Open your fund records</h1>
      <p class="mt-2 text-sm text-muted">Enter your school's private access code to sync records across devices. Anyone with the code can view and edit them.</p>
      <form class="mt-5 space-y-4" @submit.prevent="submit">
        <label class="block">
          <span class="label">Private access code</span>
          <input v-model.trim="code" type="password" autocomplete="off" autocapitalize="none"
            spellcheck="false" class="field" required minlength="64" maxlength="64" />
        </label>
        <label class="flex items-center gap-2 text-sm">
          <input v-model="remember" type="checkbox" />
          Remember on this trusted device
        </label>
        <p v-if="error" role="alert" class="text-sm text-danger">{{ error }}</p>
        <button type="submit" class="btn-primary w-full" :disabled="busy">{{ busy ? 'Opening…' : 'Open records' }}</button>
      </form>
      <p class="mt-5 text-xs text-muted">Ask your administrator for the code. Keep it in a secure password manager.</p>
    </section>
  </main>
</template>

<script setup>
import { ref } from 'vue';
defineProps({ busy: Boolean, error: String });
const emit = defineEmits(['unlock']);
const code = ref('');
const remember = ref(false);
const submit = () => {
  emit('unlock', { code: code.value, remember: remember.value });
  code.value = '';
};
</script>
