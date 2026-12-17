<template>
  <main class="flex min-h-screen items-center justify-center bg-paper px-4 py-10">
    <section class="w-full max-w-lg rounded-2xl border border-rule bg-surface p-6 shadow-xl sm:p-8">
      <p class="text-xs font-semibold uppercase tracking-widest text-muted">Private cloud storage</p>
      <h1 class="mt-2 text-2xl font-semibold">Set up your account data</h1>
      <p class="mt-2 text-sm text-muted">
        This account has no cloud records yet. Choose whether to import records saved in this browser or start with an empty account.
      </p>

      <div v-if="canImportLocal" class="mt-5 rounded-xl border border-rule bg-paper p-4">
        <p class="font-medium">Browser records found</p>
        <p class="mt-1 text-sm text-muted">Import your existing contributions, students, categories, targets, and expenses into your private Supabase account.</p>
        <button type="button" class="btn-primary mt-4 w-full" :disabled="busy" @click="$emit('initialize', 'import')">
          {{ busy ? 'Setting up…' : 'Import browser records' }}
        </button>
      </div>

      <button type="button" class="btn-secondary mt-4 w-full" :disabled="busy" @click="$emit('initialize', 'empty')">
        {{ canImportLocal ? 'Start with an empty account' : 'Create an empty account' }}
      </button>
      <p v-if="!canImportLocal" class="mt-3 text-xs text-muted">
        Browser records belong to another account and will not be imported. They are kept in this browser.
      </p>
      <p v-if="error" role="alert" class="mt-4 text-sm text-danger">{{ error }}</p>
      <button type="button" class="mt-4 min-h-11 w-full text-sm font-medium text-action underline"
        :disabled="busy" @click="$emit('sign-out')">Sign out</button>
    </section>
  </main>
</template>

<script setup>
defineProps({
  canImportLocal: Boolean,
  busy: Boolean,
  error: String
});
defineEmits(['initialize', 'sign-out']);
</script>
