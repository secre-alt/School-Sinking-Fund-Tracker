<template>
  <BaseDialog :show="show" :title="student || 'History'" wide @close="$emit('close')">
    <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <p class="text-sm text-muted">Total contributed</p>
        <p class="text-2xl font-semibold tabular-nums">₱{{ formatCurrency(total) }}</p>
      </div>
      <button type="button" class="btn-secondary" @click="print">Print</button>
    </div>

    <table class="w-full text-left text-sm">
      <thead class="border-b border-ink">
        <tr><th scope="col" class="th">Date</th><th scope="col" class="th">Category</th><th scope="col" class="th !pr-0 text-right">Amount</th></tr>
      </thead>
      <tbody class="divide-y divide-rule">
        <tr v-if="!entries.length"><td colspan="3" class="py-6 text-center text-muted">No payments yet.</td></tr>
        <tr v-for="c in entries" :key="c.id">
          <td class="whitespace-nowrap py-3 pr-4">{{ formatDate(c.date) }}</td>
          <td class="py-3 pr-4">{{ c.fundCategory }}</td>
          <td class="whitespace-nowrap py-3 text-right tabular-nums">₱{{ formatCurrency(c.amount) }}</td>
        </tr>
      </tbody>
    </table>
  </BaseDialog>
</template>

<script setup>
import { computed } from 'vue';
import BaseDialog from './BaseDialog.vue';
import { ledger } from '../store';
import { formatCurrency, formatDate } from '../utils/formatters';
import { escapeHtml, printDocument } from '../utils/files';
import { sum } from '../utils/ledger';

const props = defineProps({ show: Boolean, student: String });
defineEmits(['close']);

const entries = computed(() => ledger.value.filter((c) => c.studentName === props.student).reverse());
const total = computed(() => sum(entries.value));

const print = () => {
  const rows = entries.value
    .map((c) => `<tr><td>${formatDate(c.date)}</td><td>${escapeHtml(c.fundCategory)}</td><td class="n">₱${formatCurrency(c.amount)}</td></tr>`)
    .join('');
  printDocument(`Contribution history - ${props.student}`,
    `<h1>Contribution history for ${escapeHtml(props.student)}</h1><p>Generated on ${new Date().toLocaleDateString('en-PH')}</p>
    <table><tr><th>Date</th><th>Category</th><th class="n">Amount</th></tr>${rows}</table>
    <p><strong>Total contributions: ₱${formatCurrency(total.value)}</strong></p>`);
};
</script>
