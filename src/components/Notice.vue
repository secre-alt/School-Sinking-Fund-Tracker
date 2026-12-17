<template>
  <div :role="tone === 'info' ? 'status' : 'alert'" class="flex items-start gap-3 rounded-xl border px-4 py-3 text-sm" :class="styles[tone].box">
    <component :is="styles[tone].icon" class="mt-0.5 size-5 shrink-0" :class="styles[tone].mark" aria-hidden="true" />
    <div class="min-w-0 flex-1 [overflow-wrap:anywhere]">
      <p><slot /></p>
      <div v-if="$slots.actions" class="-mb-1 flex flex-wrap gap-x-4"><slot name="actions" /></div>
    </div>
  </div>
</template>

<script setup>
import { CircleAlert, Info, TriangleAlert } from 'lucide-vue-next';

defineProps({ tone: { type: String, default: 'error' } });
const styles = {
  error: { icon: CircleAlert, box: 'border-danger/40 bg-red-50', mark: 'text-danger' },
  warning: { icon: TriangleAlert, box: 'border-amber-600/40 bg-amber-50', mark: 'text-amber-900' },
  info: { icon: Info, box: 'border-rule bg-surface', mark: 'text-action' }
};
</script>
