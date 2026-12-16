<template>
  <BaseDialog :show="show" title="Record for many students" @close="$emit('close')">
    <p v-if="!students.length" class="text-muted">Add your class list first, in the Students section.</p>
    <form v-else class="space-y-4" @submit.prevent="save">
      <CategorySelect v-model="category" />
      <div class="grid grid-cols-2 gap-2">
        <label class="block">
          <span class="label">Amount each (₱)</span>
          <input v-model="amount" type="number" inputmode="decimal" min="0.01" step="any" class="field tabular-nums" required />
        </label>
        <label class="block">
          <span class="label">Date</span>
          <input v-model="date" type="date" class="field" required />
        </label>
      </div>

      <fieldset>
        <legend class="label">Who paid?</legend>
        <div class="flex gap-4">
          <button type="button" class="link" @click="picked = rows.filter((r) => r.status !== 'paid').map((r) => r.name)">Select all not yet paid</button>
          <button type="button" class="link" @click="picked = []">Clear</button>
        </div>
        <ul class="max-h-56 divide-y divide-rule overflow-y-auto border-y border-ink">
          <li v-for="row in rows" :key="row.name">
            <label class="flex min-h-[44px] cursor-pointer items-center gap-3 py-1">
              <input v-model="picked" type="checkbox" :value="row.name" class="h-5 w-5 shrink-0 accent-navy" />
              <span class="min-w-0 flex-1 break-words">{{ row.name }}</span>
              <span v-if="category && row.paid" class="text-sm tabular-nums text-muted">paid {{ peso(row.paid) }}</span>
            </label>
          </li>
        </ul>
      </fieldset>

      <p v-if="error" role="alert" class="text-sm text-danger">{{ error }}</p>
      <div class="flex justify-end gap-2">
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
const error = ref('');

const rows = computed(() => paymentStatus(students.value, ledger.value, category.value, data.targets[category.value]));

watch(() => props.show, (show) => {
  if (!show) return;
  category.value = props.initialCategory || '';
  amount.value = data.targets[category.value] || '';
  date.value = today();
  picked.value = [];
  error.value = '';
});
// Never carry an amount or ticked names over from another category.
watch(category, (name) => {
  amount.value = data.targets[name] || '';
  picked.value = [];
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
