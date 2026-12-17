<template>
  <header class="sticky top-0 z-40 border-b border-rule/90 bg-white/95 backdrop-blur">
    <div class="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
      <div class="flex min-w-0 items-center gap-3">
        <img src="/icons/S-192x192.png" alt="" class="h-10 w-10 rounded-xl shadow-sm ring-1 ring-slate-200" />
        <div class="min-w-0">
          <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-navy/70">School finance</p>
          <h1 class="truncate text-base font-semibold text-ink sm:text-lg">Sinking Fund Tracker</h1>
        </div>
      </div>
      <div class="flex shrink-0 items-center gap-2">
        <button type="button" class="hidden min-h-[44px] items-center px-2 text-sm font-medium text-muted hover:text-ink sm:inline-flex" @click="showInfo = true">About</button>
        <button type="button" class="btn-secondary !px-3" :title="'Record for many'" @click="$emit('batch')">
          <UsersIcon class="mr-2 h-4 w-4" aria-hidden="true" />
          <span class="hidden sm:inline">Batch entry</span><span class="sm:hidden">Batch</span>
        </button>
        <button type="button" class="btn-primary" @click="$emit('add')">
          <PlusIcon class="mr-2 h-4 w-4" aria-hidden="true" />
          <span class="hidden sm:inline">Add contribution</span><span class="sm:hidden">Add</span>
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
import { Plus as PlusIcon, Users as UsersIcon } from 'lucide-vue-next';
import BaseDialog from './BaseDialog.vue';

defineEmits(['add', 'batch']);
const showInfo = ref(false);
</script>
