<template>
  <div>
    <div class="mb-4 flex items-center justify-between gap-3">
      <p class="text-sm text-muted">Money paid out of the fund.</p>
      <button type="button" class="btn-primary" @click="open(null)">Record expense</button>
    </div>

    <p v-if="!expenses.length" class="border-t border-ink py-12 text-center text-muted">No expenses recorded yet.</p>
    <ul v-else class="divide-y divide-rule border-y border-ink">
      <li v-for="e in expenses" :key="e.id" class="py-3">
        <div class="flex justify-between gap-3">
          <p class="min-w-0 break-words font-medium">{{ e.description }}</p>
          <p class="whitespace-nowrap font-semibold tabular-nums">-{{ peso(e.amount) }}</p>
        </div>
        <div class="flex flex-wrap items-center justify-between gap-x-3 text-sm text-muted">
          <p>{{ formatDate(e.date) }} · {{ e.category }}</p>
          <p class="flex gap-3">
            <button type="button" class="link" :aria-label="`Edit ${e.description}`" @click="open(e)">Edit</button>
            <button type="button" class="link !text-danger" :aria-label="`Delete ${e.description}`" @click="deleteExpense(e)">Delete</button>
          </p>
        </div>
      </li>
    </ul>

    <BaseDialog :show="show" :title="form.id ? 'Edit expense' : 'Record expense'" @close="show = false">
      <form class="space-y-4" @submit.prevent="save">
        <label class="block">
          <span class="label">What was it for?</span>
          <input v-model="form.description" type="text" class="field" required pattern=".*\S.*" autofocus />
        </label>
        <label class="block">
          <span class="label">Amount (₱)</span>
          <input v-model="form.amount" type="number" inputmode="decimal" min="0.01" step="any" class="field tabular-nums" required />
        </label>
        <CategorySelect v-model="form.category" />
        <p v-if="overspend > 0" role="status" class="text-sm text-amber-800">This is {{ peso(overspend) }} more than is left in {{ form.category }}.</p>
        <label class="block">
          <span class="label">Date</span>
          <input v-model="form.date" type="date" class="field" required />
        </label>
        <p v-if="error" role="alert" class="text-sm text-danger">{{ error }}</p>
        <div class="flex justify-end gap-2">
          <button type="button" class="btn-secondary" @click="show = false">Cancel</button>
          <button type="submit" class="btn-primary">{{ form.id ? 'Save changes' : 'Record expense' }}</button>
        </div>
      </form>
    </BaseDialog>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue';
import BaseDialog from './BaseDialog.vue';
import CategorySelect from './CategorySelect.vue';
import { data, deleteExpense, saveExpense, summary } from '../store';
import { formatDate, peso, today } from '../utils/formatters';

const show = ref(false);
const form = ref({});
const error = ref('');

const expenses = computed(() => [...data.expenses].sort((a, b) => b.date.localeCompare(a.date)));
const overspend = computed(() => {
  const item = summary.value.find((c) => c.name === form.value.category);
  if (!item) return 0;
  const original = data.expenses.find((e) => e.id === form.value.id);
  const available = item.left + (original?.category === item.name ? original.amount : 0);
  return Math.round((Number(form.value.amount) - available) * 100) / 100;
});

const open = (expense) => {
  form.value = { id: null, description: '', amount: '', category: '', date: today(), ...expense };
  error.value = '';
  show.value = true;
};
const save = () => {
  if (!form.value.category) {
    error.value = 'Choose or add a category.';
    return;
  }
  saveExpense({ ...form.value, description: form.value.description.trim(), amount: Number(form.value.amount) });
  show.value = false;
};
defineExpose({ create: () => open(null) });
</script>
