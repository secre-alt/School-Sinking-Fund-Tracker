<template>
  <BaseDialog bottom wide :show="show" title="Batch entry" @close="$emit('close')">
    <p v-if="!students.length" class="text-muted">Add your class list first, in the Students section.</p>
    <form v-else class="space-y-4" @submit.prevent="save">
      <CategorySelect v-model="category" />
      <div class="grid gap-2 sm:grid-cols-2">
        <label class="block">
          <span class="label">Amount each (₱)</span>
          <input v-model="amount" type="number" inputmode="decimal" min="0.01" step="any" class="field tabular-nums" required />
        </label>
        <label class="block">
          <span class="label">Date</span>
          <input v-model="date" type="date" class="field" required />
        </label>
      </div>

      <fieldset class="min-w-0">
        <legend class="label">Who paid?</legend>
        <input v-model="search" class="field" type="search" placeholder="Find a student" aria-label="Find a student" />
        <div class="flex gap-4">
          <button type="button" class="link" @click="pickUnpaid">Select visible unpaid or partial</button>
          <button type="button" class="link" @click="picked = []">Clear</button>
        </div>
        <ul class="max-h-56 divide-y divide-rule overflow-y-auto rounded-xl border border-rule px-3">
          <li v-for="row in visible" :key="row.name">
            <label class="flex min-h-[44px] cursor-pointer items-center gap-3 py-1">
              <input v-model="picked" type="checkbox" :value="row.name" class="h-5 w-5 shrink-0 accent-navy" />
              <span class="min-w-0 flex-1 break-words">{{ row.name }}</span>
              <span v-if="category && row.paid" class="money max-w-[45%] text-sm text-muted">paid {{ peso(row.paid) }}</span>
            </label>
          </li>
        </ul>
      </fieldset>

      <p v-if="error" role="alert" class="text-sm text-danger">{{ error }}</p>
      <div class="receipt" aria-live="polite">
        <p>{{ picked.length }} selected × {{ peso(amount) }} <strong>{{ peso(total) }}</strong></p>
        <div v-if="above" class="text-amber-900">{{ above }} selected will exceed the target. Each student receives the same payment amount.</div>
      </div>
      <div class="form-actions">
        <button type="button" class="btn-secondary" @click="$emit('close')">Cancel</button>
        <button type="submit" class="btn-primary" :disabled="!picked.length">
          Save {{ picked.length }} {{ picked.length === 1 ? 'payment' : 'payments' }}
        </button>
      </div>
    </form>
  </BaseDialog>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import BaseDialog from './BaseDialog.vue';
import CategorySelect from './CategorySelect.vue';
import { addBatch, data, ledger, students } from '../store';
import { peso, today } from '../utils/formatters';
import { paymentStatus } from '../utils/ledger';

const props = defineProps({ show: Boolean, initialCategory: String });
const emit = defineEmits(['close']);

const category = ref('');
const amount = ref('');
const date = ref(today());
const picked = ref([]);
const search = ref('');
const visible = computed(() => rows.value.filter(row => row.name.toLowerCase().includes(search.value.trim().toLowerCase())));
const total = computed(() => Math.round(picked.value.length * Number(amount.value) * 100) / 100);
const above = computed(() => {
  const target = data.targets[category.value];
  if (!target || !amount.value) return 0;
  const selected = new Set(picked.value);
  return rows.value.filter(row => selected.has(row.name) && Math.round((row.paid + Number(amount.value)) * 100) > Math.round(target * 100)).length;
});
const pickUnpaid = () => {
  const names = visible.value.filter(row => row.status !== 'paid').map(row => row.name);
  picked.value = [...new Set([...picked.value, ...names])];
};
const error = ref('');

const rows = computed(() => paymentStatus(students.value, ledger.value, category.value, data.targets[category.value]));

watch(() => props.show, (show) => {
  if (!show) return;
  category.value = props.initialCategory || '';
  amount.value = data.targets[category.value] || '';
  date.value = today();
  picked.value = [];
  search.value = '';
  error.value = '';
});
// Never carry an amount or ticked names over from another category.
watch(category, (name) => {
  amount.value = data.targets[name] || '';
  picked.value = [];
  search.value = '';
});

const save = () => {
  if (!category.value) {
    error.value = 'Choose or add a category.';
    return;
  }
  addBatch(picked.value, { fundCategory: category.value, amount: Number(amount.value), date: date.value });
  emit('close');
};
</script>
