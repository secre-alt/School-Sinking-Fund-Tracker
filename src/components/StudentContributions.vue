<template>
  <div>
    <div class="mb-4 flex flex-col gap-2 sm:flex-row">
      <label class="flex-1">
        <span class="sr-only">Search students</span>
        <input v-model="search" type="search" placeholder="Search students" class="field" />
      </label>
      <label>
        <span class="sr-only">Category</span>
        <select :value="category" class="field sm:w-60" @change="$emit('update:category', $event.target.value)">
          <option value="">All categories</option>
          <option v-for="name in fundCategories" :key="name" :value="name">{{ name }}</option>
        </select>
      </label>
    </div>

    <ContributionTable
      v-if="filtered.length"
      :contributions="paginated"
      :sort-column="sortColumn"
      :sort-direction="sortDirection"
      @sort="sortBy"
      @edit-contribution="$emit('edit-contribution', $event)"
      @add-funds="$emit('add-funds', $event)"
      @delete-contribution="$emit('delete-contribution', $event)"
    />

    <div v-else class="border-t border-ink py-12 text-center">
      <p class="font-semibold">{{ contributions.length ? 'No matching records' : 'No contributions yet' }}</p>
      <p class="mb-4 mt-1 text-muted">
        {{ contributions.length ? 'Try another name or category.' : 'Record the first payment to start the fund.' }}
      </p>
      <button v-if="contributions.length" type="button" class="btn-secondary" @click="clearFilters">Clear filters</button>
      <button v-else type="button" class="btn-primary" @click="$emit('add-contribution')">Add contribution</button>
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
import ContributionTable from './ContributionTable.vue';

const props = defineProps({ contributions: Array, fundCategories: Array, category: String });
const emit = defineEmits(['update:category', 'add-contribution', 'edit-contribution', 'add-funds', 'delete-contribution']);

const search = ref('');
const sortColumn = ref('date');
const sortDirection = ref('desc');
const perPage = ref(10);
const currentPage = ref(1);

const filtered = computed(() => {
  const query = search.value.trim().toLowerCase();
  const direction = sortDirection.value === 'asc' ? 1 : -1;
  const key = sortColumn.value;
  return props.contributions
    .filter((c) => (!query || c.studentName.toLowerCase().includes(query)) && (!props.category || c.fundCategory === props.category))
    .sort((a, b) => (a[key] < b[key] ? -direction : a[key] > b[key] ? direction : 0));
});

const totalPages = computed(() => (perPage.value === -1 ? 1 : Math.max(1, Math.ceil(filtered.value.length / perPage.value))));
// Clamp so deleting the last row on a page doesn't leave an empty page.
const page = computed(() => Math.min(currentPage.value, totalPages.value));
const rangeStart = computed(() => (perPage.value === -1 ? 1 : (page.value - 1) * perPage.value + 1));
const rangeEnd = computed(() => (perPage.value === -1 ? filtered.value.length : Math.min(page.value * perPage.value, filtered.value.length)));
const paginated = computed(() => filtered.value.slice(rangeStart.value - 1, rangeEnd.value));

watch([search, () => props.category, perPage], () => { currentPage.value = 1; });

const sortBy = (column) => {
  if (sortColumn.value === column) {
    sortDirection.value = sortDirection.value === 'asc' ? 'desc' : 'asc';
  } else {
    sortColumn.value = column;
    sortDirection.value = 'asc';
  }
};
const clearFilters = () => {
  search.value = '';
  emit('update:category', '');
};
</script>
