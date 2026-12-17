<template>
  <BaseDialog :show="show" :title="student || 'Payment history'" wide bottom @close="$emit('close')">
    <label class="block">
      <span class="label">Payment history for</span>
      <select v-model="fund" class="field">
        <option value="">All funds</option>
        <option v-for="name in categories" :key="name">{{ name }}</option>
      </select>
    </label>
    <div class="receipt my-4">
      <p>Total contributed <strong>{{ peso(history.total) }}</strong></p>
      <template v-if="target">
        <p>Target <strong>{{ peso(target) }}</strong></p>
        <p>{{ balance < 0 ? 'Above target' : 'Due' }} <strong>{{ peso(Math.abs(balance)) }}</strong></p>
      </template>
      <p v-else-if="fund">No target set for this fund.</p>
    </div>
    <p v-if="!history.entries.length" class="py-6 text-center text-muted">No payments yet.</p>
    <ul v-else class="divide-y divide-rule text-sm">
      <li v-for="entry in history.entries" :key="entry.id" class="flex flex-wrap items-center justify-between gap-2 py-3">
        <div class="min-w-0 [overflow-wrap:anywhere]">{{ entry.fundCategory }}
          <p class="text-xs text-muted">{{ formatDate(entry.date) }}</p>
        </div>
        <span class="money font-semibold text-paid">{{ peso(entry.amount) }}</span>
      </li>
    </ul>
    <p v-if="blocked" role="alert" class="text-sm text-danger">Allow pop-ups to open the printable history.</p>
    <div class="form-actions">
      <button class="btn-secondary" @click="print">Print</button>
      <button class="btn-primary" @click="pay">Record payment</button>
    </div>
  </BaseDialog>
</template>

<script setup>
import { computed, nextTick, ref, watch } from 'vue';
import BaseDialog from './BaseDialog.vue';
import { categories, data, ledger } from '../store';
import { peso, formatDate } from '../utils/formatters';
import { escapeHtml, printDocument } from '../utils/files';
import { studentHistory } from '../utils/students';

const props = defineProps({ show: Boolean, student: String, initialCategory: String });
const emit = defineEmits(['close', 'payment']);
const fund = ref('');
const blocked = ref(false);
watch(() => props.show, show => {
  if (show) {
    fund.value = props.initialCategory || '';
    blocked.value = false;
  }
});
watch(categories, names => { if (!names.includes(fund.value)) fund.value = ''; });
const history = computed(() => studentHistory(ledger.value, props.student, fund.value));
const target = computed(() => fund.value && data.targets[fund.value]);
const balance = computed(() => Math.round((target.value - history.value.total) * 100) / 100);
const pay = async () => {
  const payment = { studentName: props.student, fundCategory: fund.value };
  emit('close');
  await nextTick();
  emit('payment', payment);
};
const print = () => {
  const rows = history.value.entries
    .map(c => `<tr><td>${formatDate(c.date)}</td><td>${escapeHtml(c.fundCategory)}</td><td class="n">${peso(c.amount)}</td></tr>`)
    .join('');
  const details = target.value ? `<p>Target ${peso(target.value)} · ${balance.value < 0 ? 'Above target' : 'Due'} ${peso(Math.abs(balance.value))}</p>` : '';
  blocked.value = !printDocument(`Contribution history - ${props.student}`,
    `<h1>Contribution history for ${escapeHtml(props.student)}</h1>
    <p>${escapeHtml(fund.value || 'All funds')} · Generated on ${new Date().toLocaleDateString('en-PH')}</p>
    <table><tr><th>Date</th><th>Fund</th><th class="n">Amount</th></tr>${rows}</table>
    <p><strong>Total contributions ${peso(history.value.total)}</strong></p>${details}`);
};
</script>
