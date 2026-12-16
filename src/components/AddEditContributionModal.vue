<template>
  <BaseDialog :show="show" :title="editingContribution ? 'Edit contribution' : 'Add contribution'" @close="$emit('close')">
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
          <input v-model="form.amount" type="number" inputmode="decimal" min="1" step="any" class="field tabular-nums" required />
        </label>
        <div class="mt-2 grid grid-cols-5 gap-2">
          <button v-for="value in [20, 50, 100, 200, 500]" :key="value" type="button" class="btn-secondary !px-1 tabular-nums" @click="form.amount = value">₱{{ value }}</button>
        </div>
      </div>

      <label class="block">
        <span class="label">Category</span>
        <select v-model="form.fundCategory" class="field" required>
          <option value="" disabled>Select a category</option>
          <option v-for="category in fundCategories" :key="category" :value="category">{{ category }}</option>
          <option :value="NEW">+ Add new category</option>
        </select>
      </label>
      <label v-if="form.fundCategory === NEW" class="block">
        <span class="label">New category name</span>
        <input v-model="newCategory" type="text" class="field" required pattern=".*\S.*" />
      </label>

      <label class="block">
        <span class="label">Date</span>
        <input v-model="form.date" type="date" class="field" required />
      </label>

      <div class="flex justify-end gap-2 pt-2">
        <button type="button" class="btn-secondary" @click="$emit('close')">Cancel</button>
        <button type="submit" class="btn-primary">{{ editingContribution ? 'Save changes' : 'Add contribution' }}</button>
      </div>
    </form>
  </BaseDialog>
</template>

<script setup>
import { ref, watch } from 'vue';
import BaseDialog from './BaseDialog.vue';
import { today } from '../utils/formatters';

const NEW = '_new';
const props = defineProps({
  show: Boolean,
  editingContribution: Boolean,
  contribution: Object,
  fundCategories: Array,
  students: Array
});
const emit = defineEmits(['close', 'save', 'add-category']);

const form = ref({});
const newCategory = ref('');

watch(() => props.show, (show) => {
  if (!show) return;
  form.value = { id: null, studentName: '', fundCategory: '', date: today(), amount: '', ...props.contribution };
  newCategory.value = '';
}, { immediate: true });

const save = () => {
  const data = { ...form.value, studentName: form.value.studentName.trim(), amount: Number(form.value.amount) };
  if (data.fundCategory === NEW) {
    data.fundCategory = newCategory.value.trim();
    emit('add-category', data.fundCategory);
  }
  emit('save', data);
};
</script>
