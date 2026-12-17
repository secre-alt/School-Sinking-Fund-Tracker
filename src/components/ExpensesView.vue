<template>
    <BaseDialog bottom :show="show" :title="form.id ? 'Edit expense' : 'Record expense'" @close="show = false">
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
        <div v-if="form.category" class="receipt" role="status">
          <p>Available before expense <strong class="money">{{ peso(available) }}</strong></p>
          <p>Balance after expense <strong class="money">{{ peso(after) }}</strong></p>
          <div v-if="after < 0" class="text-amber-900">This fund will be short by {{ peso(-after) }}.</div>
        </div>
        <label class="block">
          <span class="label">Date</span>
          <input v-model="form.date" type="date" class="field" required />
        </label>
        <p v-if="error" role="alert" class="text-sm text-danger">{{ error }}</p>
        <div class="form-actions">
          <button type="button" class="btn-secondary" @click="show = false">Cancel</button>
          <button type="submit" class="btn-primary">{{ form.id ? 'Save changes' : 'Record expense' }}</button>
        </div>
      </form>
    </BaseDialog>
</template>

<script setup>
import { computed, ref } from 'vue';
import BaseDialog from './BaseDialog.vue';
import CategorySelect from './CategorySelect.vue';
import { data, saveExpense, summary } from '../store';
import { peso, today } from '../utils/formatters';

const show = ref(false);
const form = ref({});
const error = ref('');

const available = computed(() => {
  const item = summary.value.find(c => c.name === form.value.category);
  if (!item) return 0;
  const original = data.expenses.find(e => e.id === form.value.id);
  return item.left + (original?.category === item.name ? original.amount : 0);
});
const after = computed(() => Math.round((available.value - Number(form.value.amount || 0)) * 100) / 100);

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
defineExpose({ open });
</script>
