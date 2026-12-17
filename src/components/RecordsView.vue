<template>
  <div>
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex max-w-full rounded-xl bg-paper p-1 max-sm:w-full" role="group" aria-label="Transaction type">
        <button v-for="tab in tabs" :key="tab.id" :aria-pressed="type === tab.id"
          class="min-h-11 rounded-lg px-1.5 text-xs font-medium max-sm:flex-1 max-sm:text-sm sm:px-4 sm:text-sm"
          :class="type === tab.id ? 'bg-surface text-action shadow-sm ring-1 ring-rule' : 'text-muted'"
          @click="type = tab.id">{{ tab.label }}</button>
      </div>
      <button class="btn-secondary gap-2 max-sm:hidden" @click="$emit('expense', { category })"><ArrowUpRight class="size-4" />Record expense</button>
    </div>

    <div class="my-4 grid grid-cols-[1fr_auto] items-end gap-3 sm:grid-cols-2 xl:grid-cols-[2fr_1.3fr_1fr_1fr]">
      <label class="min-w-0"><span class="label max-sm:sr-only">Search</span>
        <input v-model="search" class="field" type="search" placeholder="Student or expense" />
      </label>
      <button class="btn-secondary gap-1 !px-3 sm:hidden" :aria-expanded="expanded" @click="expanded = !expanded">
        <SlidersHorizontal class="size-4" />Filters<span v-if="filterCount">({{ filterCount }})</span>
      </button>
      <label class="min-w-0 max-sm:col-span-2" :class="{ 'max-sm:hidden': !expanded }"><span class="label">Fund</span>
        <select v-model="category" class="field">
          <option value="">All funds</option>
          <option v-for="name in categories" :key="name">{{ name }}</option>
        </select>
      </label>
      <label class="min-w-0 max-sm:col-span-2" :class="{ 'max-sm:hidden': !expanded }"><span class="label">From</span><input v-model="from" type="date" class="field" /></label>
      <label class="min-w-0 max-sm:col-span-2" :class="{ 'max-sm:hidden': !expanded }"><span class="label">Through</span><input v-model="to" type="date" class="field" /></label>
    </div>
    <p v-if="!expanded && filterCount" class="mb-2 text-sm text-muted [overflow-wrap:anywhere] sm:hidden">
      {{ [category, from && 'From ' + from, to && 'Through ' + to].filter(Boolean).join(' · ') }}
    </p>
    <p v-if="invalidRange" role="alert" class="text-sm text-danger">Choose an end date on or after the start date.</p>
    <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-3">
        <span class="text-sm text-muted" aria-live="polite">{{ filtered.length }} {{ filtered.length === 1 ? 'transaction' : 'transactions' }}</span>
        <button v-if="search || category || from || to || type" class="link text-paid" @click="resetFilters()">Clear filters</button>
      </div>
      <div class="flex gap-1">
        <select v-model="sort" class="field !w-auto !text-sm" aria-label="Sort by">
          <option value="date">Date</option>
          <option value="name">Name</option>
          <option value="amount">Amount</option>
          <option v-if="type === 'contribution'" value="total">Total paid</option>
        </select>
        <button class="btn-secondary !px-3" :aria-label="descending ? 'Sort ascending' : 'Sort descending'" @click="descending = !descending">
          <component :is="descending ? ArrowDown : ArrowUp" class="size-4" />
        </button>
      </div>
    </div>

    <ContributionTable v-if="filtered.length" :rows="paginated" @edit="edit" @add-funds="$emit('add-funds', $event)" />
    <div v-else-if="!invalidRange" class="border-t border-rule py-12 text-center">
      <p class="mb-3 font-semibold">{{ all.length ? 'No matching transactions' : 'No transactions yet' }}</p>
      <button v-if="!all.length && type !== 'expense'" class="btn-primary" @click="$emit('add')">Add contribution</button>
      <button v-else-if="type === 'expense'" class="btn-secondary sm:hidden" @click="$emit('expense', { category })">Record expense</button>
      <p v-else class="text-sm text-muted">Try another filter or record a new transaction.</p>
    </div>
    <div v-if="filtered.length" class="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
      <label class="flex items-center gap-2">
        Rows
        <select v-model.number="perPage" class="field !w-24">
          <option v-for="n in [10, 25, 50, 100]" :key="n" :value="n">{{ n }}</option>
          <option :value="-1">All</option>
        </select>
      </label>
      <span aria-live="polite">{{ rangeStart }}–{{ rangeEnd }} of {{ filtered.length }}</span>
      <div class="flex gap-2">
        <button type="button" class="btn-secondary" :disabled="page === 1" @click="currentPage = page - 1">Previous</button>
        <button type="button" class="btn-secondary" :disabled="page === totalPages" @click="currentPage = page + 1">Next</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import { ArrowDown, ArrowUp, ArrowUpRight, SlidersHorizontal } from 'lucide-vue-next';
import ContributionTable from './ContributionTable.vue';
import { categories, data, ledger } from '../store';
import { filterRows, transactions } from '../utils/transactions';

const category = defineModel('category', { default: '' });
const emit = defineEmits(['add', 'edit', 'add-funds', 'expense']);
const edit = row => emit(row.type === 'expense' ? 'expense' : 'edit', row.entry);
const tabs = [
  { id: '', label: 'All' },
  { id: 'contribution', label: 'Contributions' },
  { id: 'expense', label: 'Expenses' }
];
const type = ref('');
const search = ref('');
const from = ref('');
const to = ref('');
const expanded = ref(false);
const filterCount = computed(() => [category.value, from.value, to.value].filter(Boolean).length);
const sort = ref('date');
const descending = ref(true);
const perPage = ref(10);
const currentPage = ref(1);
const invalidRange = computed(() => from.value && to.value && from.value > to.value);
const all = computed(() => transactions(ledger.value, data.expenses));
const filtered = computed(() => filterRows(all.value, {
  type: type.value, category: category.value, search: search.value, from: from.value, to: to.value,
  sort: sort.value, descending: descending.value
}));
const totalPages = computed(() => (perPage.value === -1 ? 1 : Math.max(1, Math.ceil(filtered.value.length / perPage.value))));
// Clamp so deleting the last row on a page doesn't leave an empty page.
const page = computed(() => Math.min(currentPage.value, totalPages.value));
const rangeStart = computed(() => (perPage.value === -1 ? 1 : (page.value - 1) * perPage.value + 1));
const rangeEnd = computed(() => (perPage.value === -1 ? filtered.value.length : Math.min(page.value * perPage.value, filtered.value.length)));
const paginated = computed(() => filtered.value.slice(rangeStart.value - 1, rangeEnd.value));

watch([type, search, category, from, to, perPage, sort, descending], () => { currentPage.value = 1; });
watch(type, () => { if (sort.value === 'total') sort.value = 'date'; });
const resetFilters = (kind = '') => {
  type.value = kind;
  search.value = category.value = from.value = to.value = '';
  currentPage.value = 1;
};
defineExpose({ resetFilters });
</script>
