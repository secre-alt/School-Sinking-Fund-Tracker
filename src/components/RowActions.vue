<template>
  <BaseDialog :show="!!row" :title="confirming ? 'Delete transaction?' : 'Transaction details'" bottom @close="close">
    <template v-if="row">
      <div class="receipt mb-4">
        <p><strong>{{ row.name }}</strong><strong class="money">{{ peso(row.entry.amount) }}</strong></p>
        <div>{{ row.fund }} · {{ formatDate(row.entry.date) }}</div>
      </div>
      <div v-if="confirming" class="flex justify-end gap-2">
        <button class="btn-secondary" @click="close">Cancel</button>
        <button class="btn-danger" @click="remove">Delete transaction</button>
      </div>
      <template v-else>
        <button v-if="row.type === 'contribution'" class="nav-item" @click="act('add-funds')"><Plus />Add another contribution</button>
        <button class="nav-item" @click="act('edit')"><Pencil />Edit transaction</button>
        <button class="nav-item !text-danger" @click="confirming = true"><Trash2 />Delete</button>
      </template>
    </template>
  </BaseDialog>
</template>

<script setup>
import { ref, nextTick } from 'vue';
import { Pencil, Plus, Trash2 } from 'lucide-vue-next';
import BaseDialog from './BaseDialog.vue';
import { deleteContribution, deleteExpense } from '../store';
import { formatDate, peso } from '../utils/formatters';

const props = defineProps({ row: Object });
const emit = defineEmits(['close', 'edit', 'add-funds']);
const confirming = ref(false);
const close = () => {
  confirming.value = false;
  emit('close');
};
const act = async action => {
  const row = props.row;
  close();
  await nextTick();
  emit(action, action === 'edit' ? row : row.entry);
};
const remove = () => {
  const { type, entry } = props.row;
  close();
  if (type === 'expense') deleteExpense(entry);
  else deleteContribution(entry);
};
</script>
