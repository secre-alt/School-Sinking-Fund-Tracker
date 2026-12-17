<template>
  <main class="flex min-h-screen items-center justify-center bg-paper px-4 py-10">
    <section class="w-full max-w-md rounded-2xl border border-rule bg-surface p-6 shadow-xl sm:p-8">
      <div class="mb-6 flex items-center gap-3">
        <span class="rounded-xl bg-navy p-2.5 text-emerald-300"><WalletIcon class="size-6" /></span>
        <div>
          <p class="text-xs font-semibold uppercase tracking-widest text-muted">School finance</p>
          <h1 class="text-xl font-semibold">Sinking Fund Tracker</h1>
        </div>
      </div>

      <h2 class="text-lg font-semibold">{{ mode === 'sign-in' ? 'Sign in to your account' : 'Create your account' }}</h2>
      <p class="mt-1 text-sm text-muted">Your school's records are private to your account and sync across your devices.</p>

      <form class="mt-5 space-y-4" @submit.prevent="submit">
        <label class="block">
          <span class="label">Email</span>
          <input v-model.trim="email" type="email" autocomplete="email" class="field" required />
        </label>
        <label class="block">
          <span class="label">Password</span>
          <input v-model="password" :autocomplete="mode === 'sign-in' ? 'current-password' : 'new-password'"
            type="password" minlength="8" class="field" required />
        </label>
        <p v-if="error" role="alert" class="text-sm text-danger">{{ error }}</p>
        <p v-if="message" role="status" class="text-sm text-paid">{{ message }}</p>
        <button type="submit" class="btn-primary w-full" :disabled="busy">
          {{ busy ? 'Please wait…' : mode === 'sign-in' ? 'Sign in' : 'Create account' }}
        </button>
      </form>

      <button type="button" class="mt-4 min-h-11 w-full text-sm font-medium text-action underline"
        :disabled="busy" @click="toggleMode">
        {{ mode === 'sign-in' ? 'New here? Create an account' : 'Already have an account? Sign in' }}
      </button>
      <p class="mt-5 border-t border-rule pt-4 text-xs text-muted">
        Sign-in is required for cloud storage. Use a unique password and keep your recovery email secure.
      </p>
    </section>
  </main>
</template>

<script setup>
import { ref } from 'vue';
import { Wallet as WalletIcon } from 'lucide-vue-next';

defineProps({
  busy: Boolean,
  error: String,
  message: String
});
const emit = defineEmits(['authenticate', 'clear-message']);
const mode = ref('sign-in');
const email = ref('');
const password = ref('');

const toggleMode = () => {
  mode.value = mode.value === 'sign-in' ? 'sign-up' : 'sign-in';
  emit('clear-message');
};
const submit = () => {
  emit('authenticate', { mode: mode.value, email: email.value, password: password.value });
};
</script>
