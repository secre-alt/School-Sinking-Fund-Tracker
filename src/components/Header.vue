<template>
  <header class="border-b border-rule">
    <div class="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
      <div class="flex min-w-0 items-center gap-3">
        <img src="/icons/S-192x192.png" alt="" class="h-8 w-8 rounded" />
        <h1 class="truncate text-base font-semibold"><span class="hidden sm:inline">School </span>Sinking Fund</h1>
      </div>
      <div class="flex shrink-0 items-center gap-2">
        <button type="button" class="link !px-1" @click="showInfo = true">About</button>
        <button type="button" class="btn-secondary !px-3" @click="$emit('batch')">
          <span class="sm:hidden">Batch</span><span class="hidden sm:inline">Record for many</span>
        </button>
        <button type="button" class="btn-primary" @click="$emit('add')">
          Add<span class="hidden sm:inline">&nbsp;contribution</span>
        </button>
      </div>
    </div>

    <BaseDialog :show="showInfo" title="About" @close="showInfo = false">
      <p class="mb-3 text-muted">Record student contributions and expenses, see who has paid and keep the fund's records clear.</p>
      <p class="text-muted">Your records are saved only in this browser. Download a backup from Settings regularly.</p>
    </BaseDialog>
  </header>
</template>

<script setup>
import { ref } from 'vue';
import BaseDialog from './BaseDialog.vue';

defineEmits(['add', 'batch']);
const showInfo = ref(false);
</script>
