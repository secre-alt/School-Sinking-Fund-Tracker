<template>
  <BaseDialog :show="show" :title="form.id ? 'Edit contribution' : 'Add contribution'" @close="$emit('close')">
    <form class="space-y-4" @submit.prevent="save">
      <label class="block">
        <span class="label">Student name</span>
        <input v-model="form.studentName" type="text" class="field" list="known-students" autocomplete="off" required pattern=".*\S.*" autofocus />
        <datalist id="known-students">
          <option v-for="name in students" :key="name" :value="name" />
        </datalist>
      </label>

      <div>
        <label class="block">
          <span class="label">Amount (₱)</span>
          <input v-model="form.amount" type="number" inputmode="decimal" min="0.01" step="any" class="field tabular-nums" required />
        </label>
        <div class="mt-2 grid grid-cols-5 gap-2">
          <button v-for="value in [20, 50, 100, 200, 500]" :key="value" type="button" class="btn-secondary !px-1 tabular-nums" @click="form.amount = value">₱{{ value }}</button>
        </div>
      </div>

      <CategorySelect v-model="form.fundCategory" />

      <label class="block">
        <span class="label">Date</span>
        <input v-model="form.date" type="date" class="field" required />
      </label>

      <p v-if="error" role="alert" class="text-sm text-danger">{{ error }}</p>
      <div class="flex justify-end gap-2 pt-2">
        <button type="button" class="btn-secondary" @click="$emit('close')">Cancel</button>
        <button type="submit" class="btn-primary">{{ form.id ? 'Save changes' : 'Add contribution' }}</button>
      </div>
    </form>
  </BaseDialog>
</template>

<script setup>
import { ref, watch } from 'vue';
import BaseDialog from './BaseDialog.vue';
import CategorySelect from './CategorySelect.vue';
import { saveContribution, students } from '../store';
import { today } from '../utils/formatters';

const props = defineProps({ show: Boolean, contribution: Object });
const emit = defineEmits(['close']);

const form = ref({});
const error = ref('');

watch(() => props.show, (show) => {
  if (!show) return;
  form.value = { id: null, studentName: '', fundCategory: '', date: today(), amount: '', ...props.contribution };
  error.value = '';
}, { immediate: true });

const save = () => {
  if (!form.value.fundCategory) {
    error.value = 'Choose or add a category.';
    return;
  }
  saveContribution({ ...form.value, amount: Number(form.value.amount) });
  emit('close');
};
</script>
