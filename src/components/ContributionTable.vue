<template>
  <!-- Phones: tap a record to show its actions -->
  <ul class="divide-y divide-rule border-y border-ink md:hidden">
    <li v-for="c in contributions" :key="c.id">
      <button type="button" class="block w-full py-3 text-left" :aria-expanded="openId === c.id" @click="openId = openId === c.id ? '' : c.id">
        <span class="flex justify-between gap-3">
          <span class="min-w-0 break-words font-medium">{{ c.studentName }}</span>
          <span class="whitespace-nowrap font-semibold tabular-nums text-paid">+₱{{ formatCurrency(c.amount) }}</span>
        </span>
        <span class="flex justify-between gap-3 text-sm text-muted">
          <span class="min-w-0">{{ formatDate(c.date) }} · {{ c.fundCategory }}</span>
          <span class="whitespace-nowrap tabular-nums">Total ₱{{ formatCurrency(c.totalPaid) }}</span>
        </span>
      </button>
      <RowActions v-if="openId === c.id" class="justify-end pb-1" :entry="c" @action="forward" />
    </li>
  </ul>

  <table class="hidden w-full text-left text-sm md:table">
    <thead class="border-b border-ink">
      <tr>
        <th v-for="col in columns" :key="col.key" scope="col" class="th" :class="col.right && 'text-right'" :aria-sort="ariaSort(col.key)">
          <button v-if="col.sortable" type="button" class="hover:text-ink" :class="sortColumn === col.key && 'font-semibold text-ink'" @click="$emit('sort', col.key)">
            {{ col.label }}<span v-if="sortColumn === col.key" aria-hidden="true">{{ sortDirection === 'asc' ? ' ↑' : ' ↓' }}</span>
          </button>
          <template v-else>{{ col.label }}</template>
        </th>
        <th scope="col" class="th !pr-0"><span class="sr-only">Actions</span></th>
      </tr>
    </thead>
    <tbody class="divide-y divide-rule border-b border-rule">
      <tr v-for="c in contributions" :key="c.id" class="hover:bg-paper">
        <td class="whitespace-nowrap py-2 pr-4 text-muted">{{ formatDate(c.date) }}</td>
        <td class="py-2 pr-4 font-medium">{{ c.studentName }}</td>
        <td class="py-2 pr-4 text-muted">{{ c.fundCategory }}</td>
        <td class="whitespace-nowrap py-2 pr-4 text-right font-medium tabular-nums text-paid">+₱{{ formatCurrency(c.amount) }}</td>
        <td class="whitespace-nowrap py-2 pr-4 text-right tabular-nums">₱{{ formatCurrency(c.totalPaid) }}</td>
        <td class="py-2"><RowActions class="justify-end" :entry="c" @action="forward" /></td>
      </tr>
    </tbody>
  </table>
</template>

<script setup>
import { ref } from 'vue';
import RowActions from './RowActions.vue';
import { formatCurrency, formatDate } from '../utils/formatters';

const props = defineProps({
  contributions: { type: Array, default: () => [] },
  sortColumn: String,
  sortDirection: String
});
const emit = defineEmits(['sort', 'edit-contribution', 'add-funds', 'delete-contribution']);
const openId = ref('');
const forward = (event, entry) => emit(event, entry);

const columns = [
  { key: 'date', label: 'Date', sortable: true },
  { key: 'studentName', label: 'Student', sortable: true },
  { key: 'fundCategory', label: 'Category' },
  { key: 'amount', label: 'Amount', sortable: true, right: true },
  { key: 'totalPaid', label: 'Total paid', sortable: true, right: true }
];
const ariaSort = (key) =>
  props.sortColumn !== key ? undefined : props.sortDirection === 'asc' ? 'ascending' : 'descending';
</script>
