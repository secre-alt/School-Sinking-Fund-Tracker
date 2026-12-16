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
import { formatCurrency, formatDate } from '../utils/formatters';

const props = defineProps({ show: Boolean, student: String, contributions: Array });
defineEmits(['close']);

const entries = computed(() =>
  props.contributions.filter((c) => c.studentName === props.student).sort((a, b) => b.date.localeCompare(a.date))
);
const total = computed(() => entries.value.reduce((sum, c) => sum + c.amount, 0));

const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);

const print = () => {
  const printWindow = window.open('', '_blank');
  if (!printWindow) return;
  const rows = entries.value
    .map((c) => `<tr><td>${formatDate(c.date)}</td><td>${escapeHtml(c.fundCategory)}</td><td>₱${formatCurrency(c.amount)}</td></tr>`)
    .join('');
  printWindow.document.write(`
    <html>
      <head>
        <meta charset="utf-8">
        <title>Contribution History - ${escapeHtml(props.student)}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; }
          h1 { color: #1e3a5f; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
          th { background-color: #f3f4f6; }
          .total { font-weight: bold; margin-top: 20px; }
        </style>
      </head>
      <body>
        <h1>Contribution History for ${escapeHtml(props.student)}</h1>
        <p>Generated on: ${new Date().toLocaleDateString()}</p>
        <table><tr><th>Date</th><th>Category</th><th>Amount</th></tr>${rows}</table>
        <p class="total">Total Contributions: ₱${formatCurrency(total.value)}</p>
      </body>
    </html>
  `);
  printWindow.document.close();
  printWindow.onafterprint = () => printWindow.close();
  printWindow.focus();
  printWindow.print();
};
</script>
