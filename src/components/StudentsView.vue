<template>
  <div>
    <div class="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end">
      <label class="flex-1">
        <span class="label">Payment status for</span>
        <select v-model="category" class="field">
          <option value="">All categories (totals only)</option>
          <option v-for="name in categories" :key="name" :value="name">{{ name }}</option>
        </select>
      </label>
      <label v-if="category" class="sm:w-44">
        <span class="label">Show</span>
        <select v-model="filter" class="field">
          <option value="">Everyone</option>
          <option value="unpaid">Unpaid</option>
          <option v-if="target" value="partial">Partly paid</option>
          <option value="paid">Paid</option>
        </select>
      </label>
      <button type="button" class="btn-secondary" @click="showClassList = true">Edit class list</button>
    </div>

    <p v-if="category && students.length" class="mb-3 text-sm text-muted" aria-live="polite">
      <template v-if="target">Target {{ peso(target) }} each. </template>
      <template v-else>No target set (add one in Settings). </template>
      {{ count('paid') }} paid<template v-if="target">, {{ count('partial') }} partly paid</template>, {{ count('unpaid') }} unpaid.
    </p>

    <div v-if="!students.length" class="border-t border-ink py-12 text-center">
      <p class="mb-4 text-muted">Add your class list to see who has and hasn't paid.</p>
      <button type="button" class="btn-primary" @click="showClassList = true">Add class list</button>
    </div>
    <p v-else-if="!visible.length" class="border-t border-ink py-12 text-center text-muted">No students match.</p>
    <table v-else class="w-full text-left text-sm">
      <thead class="border-b border-ink">
        <tr>
          <th scope="col" class="th">Student</th>
          <th v-if="category" scope="col" class="th">Status</th>
          <th scope="col" class="th !pr-0 text-right">{{ category ? 'Paid' : 'Total paid' }}</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-rule border-b border-rule">
        <tr v-for="row in visible" :key="row.name" class="hover:bg-paper">
          <td class="py-2 pr-4">
            <button type="button" class="link !justify-start break-all text-left underline" @click="$emit('history', row.name)">{{ row.name }}</button>
          </td>
          <td v-if="category" class="py-2 pr-4" :class="statusClass[row.status]">
            {{ statusLabel[row.status] }}<span v-if="row.status === 'partial'" class="block whitespace-nowrap text-muted">{{ peso(row.owed) }} due</span>
          </td>
          <td class="whitespace-nowrap py-2 text-right font-medium tabular-nums">{{ peso(row.paid) }}</td>
        </tr>
      </tbody>
    </table>

    <ClassListDialog :show="showClassList" @close="showClassList = false" />
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import ClassListDialog from './ClassListDialog.vue';
import { categories, data, ledger, students } from '../store';
import { peso } from '../utils/formatters';
import { nameKey, paymentStatus, sum } from '../utils/ledger';

defineEmits(['history']);
const category = defineModel('category', { default: '' });
const filter = ref('');
const showClassList = ref(false);
const statusLabel = { paid: 'Paid', partial: 'Partly paid', unpaid: 'Unpaid' };
const statusClass = { paid: 'text-paid', partial: 'text-amber-800', unpaid: 'text-danger' };

watch(category, () => { filter.value = ''; });
watch(categories, (names) => { if (category.value && !names.includes(category.value)) category.value = ''; });

const target = computed(() => data.targets[category.value]);
const rows = computed(() => (category.value
  ? paymentStatus(students.value, ledger.value, category.value, target.value)
  : students.value.map((name) => ({ name, paid: sum(ledger.value.filter((c) => nameKey(c.studentName) === nameKey(name))) }))));
const visible = computed(() => rows.value.filter((r) => !filter.value || r.status === filter.value));
const count = (status) => rows.value.filter((r) => r.status === status).length;
</script>
