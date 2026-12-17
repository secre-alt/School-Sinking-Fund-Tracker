<template>
  <ul aria-label="Transactions" class="divide-y divide-rule border-y border-rule">
    <li v-for="row in rows" :key="row.type + ':' + row.entry.id"
      class="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 py-3 text-sm md:grid-cols-[2fr_1.2fr_1fr_auto]">
      <div class="flex min-w-0 items-center gap-3">
        <span class="hidden rounded-full p-2 sm:block" :class="row.type === 'expense' ? 'bg-rose-50 text-danger' : 'bg-emerald-50 text-paid'">
          <component :is="row.type === 'expense' ? ArrowUpRight : ArrowDownLeft" class="size-5" />
        </span>
        <div class="min-w-0 [overflow-wrap:anywhere]">
          <p class="font-semibold">{{ row.name }}</p>
          <p class="text-xs text-muted">{{ row.type === 'expense' ? 'Expense' : 'Contribution' }} · {{ formatDate(row.entry.date) }}</p>
        </div>
      </div>
      <span class="min-w-0 text-muted [overflow-wrap:anywhere] max-md:col-start-1 max-md:text-xs">{{ row.fund }}</span>
      <div class="money text-left max-md:col-span-2 md:text-right">
        <strong :class="row.type === 'expense' ? 'text-danger' : 'text-paid'">{{ row.type === 'expense' ? '−' : '+' }}{{ peso(row.entry.amount) }}</strong>
        <p v-if="row.type === 'contribution'" class="text-xs text-muted">Student total · all funds {{ peso(row.entry.totalPaid) }}</p>
      </div>
      <button class="btn-secondary !px-3 max-md:col-start-2 max-md:row-start-1"
        :aria-label="'Actions for ' + row.name" @click="active = row"><Ellipsis class="size-4" /></button>
    </li>
  </ul>
  <RowActions :row="active" @close="active = null" @edit="$emit('edit', $event)" @add-funds="$emit('add-funds', $event)" />
</template>

<script setup>
import { ref } from 'vue';
import { ArrowDownLeft, ArrowUpRight, Ellipsis } from 'lucide-vue-next';
import RowActions from './RowActions.vue';
import { formatDate, peso } from '../utils/formatters';

defineProps({ rows: Array });
defineEmits(['edit', 'add-funds']);
const active = ref(null);
</script>
