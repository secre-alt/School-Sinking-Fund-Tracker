<template>
  <div>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h2 class="panel-title">Class list <span class="text-sm font-normal text-muted">({{ students.length }})</span></h2>
      <div class="flex flex-wrap gap-2">
        <button v-if="students.length" class="btn-secondary gap-2 sm:hidden max-[480px]:hidden" @click="$emit('batch')"><UsersRound class="size-4" />Batch entry</button>
        <button class="btn-secondary gap-2" @click="showClassList = true"><ListPlus class="size-4" />{{ students.length ? 'Edit class list' : 'Add class list' }}</button>
      </div>
    </div>
    <div class="my-4 grid gap-2 sm:grid-cols-2">
      <label class="min-w-0">
        <span class="label">Payment status for</span>
        <select v-model="category" class="field">
          <option value="">All funds</option>
          <option v-for="name in categories" :key="name">{{ name }}</option>
        </select>
      </label>
      <label class="min-w-0">
        <span class="label max-sm:sr-only">Find a student</span>
        <input v-model="search" class="field" type="search" placeholder="Search by name" />
      </label>
    </div>

    <div v-if="!students.length" class="border-t border-rule py-12 text-center text-muted">
      Add names to your class list to start tracking payments.
    </div>
    <template v-else>
      <dl class="grid gap-2 rounded-xl bg-paper p-3 text-sm sm:grid-cols-3 sm:p-4">
        <div class="max-sm:flex max-sm:flex-wrap max-sm:items-center max-sm:justify-between">
          <dt class="text-muted">{{ category ? 'Target per student' : 'Students with payments' }}</dt>
          <dd class="money sm:mt-1 sm:text-lg font-semibold">{{ category ? (target ? peso(target) : 'No target') : contributors }}</dd>
        </div>
        <div class="max-sm:flex max-sm:flex-wrap max-sm:items-center max-sm:justify-between">
          <dt class="text-muted">{{ category ? 'Fund collected' : 'Collected across all funds' }}</dt>
          <dd class="money sm:mt-1 sm:text-lg font-semibold text-paid">{{ peso(collected) }}</dd>
        </div>
        <div v-if="target" class="max-sm:flex max-sm:flex-wrap max-sm:items-center max-sm:justify-between">
          <dt class="text-muted">Outstanding</dt>
          <dd class="money sm:mt-1 sm:text-lg font-semibold">{{ peso(totalDue(rows)) }}</dd>
        </div>
        <div v-else class="self-center text-muted">
          <dt class="sr-only">Payment guidance</dt>
          <dd>{{ category ? 'Any payment counts as paid. Set a target in Funds to track balances.' : 'Choose a fund to see payment status and balances.' }}</dd>
        </div>
      </dl>
      <div v-if="category" role="group" aria-label="Payment status" class="mt-3 flex flex-wrap gap-1.5">
        <button v-for="tab in tabs" :key="tab.id" :aria-pressed="filter === tab.id"
          class="min-h-11 rounded-lg border px-2 text-xs font-medium sm:px-3 sm:text-sm"
          :class="filter === tab.id ? 'border-navy bg-navy text-white' : 'border-rule text-muted hover:bg-paper'"
          @click="filter = tab.id">{{ tab.label }} · {{ tab.count }}</button>
      </div>
      <div class="sm:my-3 flex min-h-11 flex-wrap items-center justify-between gap-2 text-sm text-muted">
        <p aria-live="polite">Showing {{ visible.length }} of {{ rows.length }} students</p>
        <button v-if="search || filter" class="link text-paid" @click="resetFilters">Clear filters</button>
      </div>
      <p v-if="!visible.length" class="border-t border-rule py-10 text-center text-muted">No students match these filters.</p>
      <ul v-else class="divide-y divide-rule border-y border-rule" aria-label="Student payments">
        <li v-for="row in visible" :key="row.name" class="flex flex-wrap items-center gap-x-4 gap-y-2 py-3 text-sm max-sm:grid max-sm:grid-cols-[1fr_auto]">
          <div class="min-w-0 flex-[1_1_11rem]">
            <button class="flex min-h-11 max-w-full items-center gap-2 text-left font-semibold hover:underline"
              :aria-label="'Payment history for ' + row.name" @click="$emit('history', row.name)">
              <span class="min-w-0 [overflow-wrap:anywhere]">{{ row.name }}</span><ChevronRight class="size-4 shrink-0 text-muted" />
            </button>
            <span v-if="category" class="inline-block rounded-full px-2 py-1 text-xs font-medium" :class="statusClass[row.status]">{{ labels[row.status] }}</span>
          </div>
          <div class="flex min-w-0 max-sm:col-span-2 max-sm:row-start-2 flex-[1_1_12rem] justify-between gap-3 sm:justify-end sm:gap-8 sm:text-right">
            <p class="money"><span class="block text-xs text-muted">{{ category ? 'Paid' : 'Total paid' }}</span>{{ peso(row.paid) }}</p>
            <p v-if="target" class="money sm:basis-24" :class="row.owed && 'font-semibold'"><span class="block text-xs font-normal text-muted">Due</span>{{ peso(row.owed) }}</p>
          </div>
          <button class="btn-secondary gap-1 !px-3 max-sm:col-start-2 max-sm:row-start-1" :aria-label="'Record payment for ' + row.name"
            @click="$emit('payment', { studentName: row.name, fundCategory: category })"><Plus class="size-4" />Payment</button>
        </li>
      </ul>
    </template>
    <ClassListDialog :show="showClassList" @close="showClassList = false" />
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import { ChevronRight, ListPlus, Plus, UsersRound } from 'lucide-vue-next';
import ClassListDialog from './ClassListDialog.vue';
import { categories, data, ledger, students } from '../store';
import { peso } from '../utils/formatters';
import { sum } from '../utils/ledger';
import { filterStudents, studentRows, totalDue } from '../utils/students';

defineEmits(['history', 'payment', 'batch']);
const category = defineModel('category', { default: '' });
const filter = ref('');
const search = ref('');
const showClassList = ref(false);
const labels = { paid: 'Paid', partial: 'Partly paid', unpaid: 'Unpaid' };
const statusClass = { paid: 'bg-emerald-50 text-paid', partial: 'bg-amber-50 text-amber-900', unpaid: 'bg-rose-50 text-danger' };
const target = computed(() => category.value && data.targets[category.value]);
const rows = computed(() => studentRows(students.value, ledger.value, category.value, target.value));
const collected = computed(() => sum(ledger.value.filter(c => !category.value || c.fundCategory === category.value)));
const contributors = computed(() => rows.value.filter(row => row.paid > 0).length);
const visible = computed(() => filterStudents(rows.value, search.value, filter.value));
const tabs = computed(() => [
  { id: '', label: 'Everyone', count: rows.value.length },
  ...Object.keys(labels).filter(id => id !== 'partial' || target.value).map(id => ({
    id, label: labels[id], count: rows.value.filter(row => row.status === id).length
  }))
]);
const resetFilters = () => { search.value = ''; filter.value = ''; };
defineExpose({ resetFilters });
watch([category, target], () => { filter.value = ''; });
watch(categories, names => { if (category.value && !names.includes(category.value)) category.value = ''; });
</script>
