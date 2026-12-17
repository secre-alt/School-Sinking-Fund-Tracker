<template>
  <div>
    <label class="block">
      <span class="label">Category</span>
      <select :value="adding ? NEW : modelValue" class="field" required data-error="Choose or add a category." :aria-invalid="!!(error || missing) || undefined" @change="choose($event.target.value)">
        <option value="" disabled>Select a category</option>
        <option v-for="name in categories" :key="name" :value="name">{{ name }}</option>
        <option :value="NEW">+ Add new category</option>
      </select>
    </label>
    <div v-if="adding" class="mt-2 flex gap-2">
      <input v-model="name" type="text" class="field" aria-label="New category name" placeholder="New category name" @keydown.enter.prevent="create" />
      <button type="button" class="btn-secondary" @click="create">Add</button>
    </div>
    <p v-if="error || missing" role="alert" class="mt-1 text-sm text-danger">{{ error || missing }}</p>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { addCategory, categories } from '../store';
import { cleanName } from '../utils/ledger';

const NEW = '_new';
defineProps({ modelValue: String, missing: String });
const emit = defineEmits(['update:modelValue']);
const adding = ref(false);
const name = ref('');
const error = ref('');

const choose = (value) => {
  adding.value = value === NEW;
  error.value = '';
  emit('update:modelValue', adding.value ? '' : value);
};
const create = () => {
  error.value = addCategory(name.value);
  if (error.value) return;
  emit('update:modelValue', cleanName(name.value));
  adding.value = false;
  name.value = '';
};
</script>
