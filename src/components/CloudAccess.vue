<template>
  <main class="flex min-h-screen items-center justify-center bg-paper px-4 py-8">
    <section class="w-full max-w-md rounded-xl border border-rule bg-surface p-5 shadow-sm sm:p-6">
      <header>
        <h1 class="text-xl font-semibold">Classroom access</h1>
        <p class="mt-1 text-sm text-muted">Create a classroom or enter its code. No account required.</p>
      </header>

      <section class="mt-5">
        <h2 class="text-sm font-semibold">New classroom</h2>
        <div class="mt-2">
          <button v-if="hasLegacy" type="button" class="btn-primary w-full" :disabled="busy" @click="$emit('create', true)">
            {{ busy ? 'Creating…' : 'Create and import browser records' }}
          </button>
          <button v-else type="button" class="btn-primary w-full" :disabled="busy" @click="$emit('create', false)">
            {{ busy ? 'Creating…' : 'Generate a classroom code' }}
          </button>
          <button v-if="hasLegacy" type="button" class="mt-1 min-h-10 text-sm font-medium text-action underline underline-offset-2"
            :disabled="busy" @click="$emit('create', false)">
            Start with an empty classroom
          </button>
        </div>
      </section>

      <form class="mt-5 space-y-3 border-t border-rule pt-5" @submit.prevent="submit">
        <h2 class="text-sm font-semibold">Open an existing classroom</h2>
        <label class="block">
          <span class="label">Access code</span>
          <input v-model.trim="code" type="password" autocomplete="off" autocapitalize="none"
            spellcheck="false" placeholder="Paste the 64-character code" class="field" required minlength="64" maxlength="64" />
        </label>
        <label class="flex items-center gap-2 text-sm">
          <input v-model="remember" type="checkbox" />
          Remember on this device
        </label>
        <p v-if="error" role="alert" class="text-sm text-danger">{{ error }}</p>
        <button type="submit" class="btn-secondary w-full" :disabled="busy">{{ busy ? 'Opening…' : 'Open classroom' }}</button>
      </form>
      <p class="mt-4 border-t border-rule pt-3 text-xs text-muted">
        Keep the code and recovery QR private. Anyone with either can edit the ledger. Scan the QR to restore access on another device.
      </p>
    </section>
  </main>
</template>

<script setup>
import { ref } from 'vue';
defineProps({ busy: Boolean, error: String, hasLegacy: Boolean });
const emit = defineEmits(['unlock', 'create']);
const code = ref('');
const remember = ref(false);
const submit = () => {
  emit('unlock', { code: code.value, remember: remember.value });
  code.value = '';
};
</script>
