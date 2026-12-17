<template>
  <div aria-live="polite" class="pointer-events-none fixed inset-x-0 bottom-[calc(7.5rem+env(safe-area-inset-bottom))] z-50 flex flex-col items-center gap-2 px-4 lg:bottom-6">
    <div v-if="toast" class="message" :class="toast.type === 'error' && 'message-error'">
      <component :is="toast.type === 'error' ? CircleAlert : CircleCheck" class="size-5 shrink-0" :class="toast.type === 'error' ? 'text-rose-300' : 'text-emerald-300'" aria-hidden="true" />
      <p class="min-w-0 flex-1 py-1 [overflow-wrap:anywhere]">{{ toast.message }}</p>
      <button v-if="toast.type === 'error'" type="button" class="pointer-events-auto -mr-2 flex size-11 shrink-0 items-center justify-center" aria-label="Dismiss message" @click="dismiss">
        <X class="size-4" />
      </button>
    </div>
    <!-- One box at a time: a waiting Undo returns once a success message has gone. -->
    <div v-if="undo && toast?.type !== 'success'" class="message">
      <Trash2 class="size-5 shrink-0 text-slate-300" aria-hidden="true" />
      <p class="min-w-0 flex-1 py-1 [overflow-wrap:anywhere]">{{ undo.message }}</p>
      <button type="button" class="pointer-events-auto min-h-[44px] shrink-0 px-2 font-semibold underline" @click="undo.run()">Undo</button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { CircleAlert, CircleCheck, Trash2, X } from 'lucide-vue-next';
import { dismiss, toast, undos } from '../store';

const undo = computed(() => undos.value.at(-1));
</script>

<style scoped>
.message { @apply flex min-h-[3.25rem] w-full max-w-sm items-center gap-3 rounded-2xl bg-slate-800 px-4 py-1 text-sm text-white shadow-lg; }
.message-error { background: #4c1d24; }
@media (prefers-reduced-motion: no-preference) {
  .message { animation: rise 220ms cubic-bezier(.32, .72, 0, 1); }
  @keyframes rise { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
}
</style>
