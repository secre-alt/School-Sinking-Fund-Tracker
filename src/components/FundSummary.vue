<template>
  <aside aria-labelledby="summary-title">
    <h2 id="summary-title" class="text-sm text-muted">Fund total</h2>
    <p class="mt-1 break-words text-3xl font-semibold tabular-nums">₱{{ formatCurrency(total) }}</p>
    <p class="mt-1 text-sm text-muted">
      {{ studentCount }} {{ studentCount === 1 ? 'student' : 'students' }},
      {{ contributions.length }} {{ contributions.length === 1 ? 'entry' : 'entries' }}
    </p>

    <template v-if="breakdown.length">
      <h3 class="mt-6 border-b border-ink pb-2 text-sm font-medium">By category</h3>
      <ul class="divide-y divide-rule">
        <li v-for="item in breakdown" :key="item.name">
          <button
            type="button"
            class="block w-full px-2 py-3 text-left transition-colors duration-200 hover:bg-paper"
            :class="selected === item.name && 'bg-slate-100 font-semibold'"
            :aria-pressed="selected === item.name"
            @click="$emit('select', selected === item.name ? '' : item.name)"
          >
            <span class="flex justify-between gap-3 text-sm">
              <span class="min-w-0 break-words">{{ item.name }}</span>
              <span class="tabular-nums">₱{{ formatCurrency(item.amount) }}</span>
            </span>
            <span class="mt-2 block h-1 bg-rule" aria-hidden="true">
              <span class="block h-1 bg-navy" :style="{ width: item.percent + '%' }" />
            </span>
          </button>
        </li>
      </ul>
      <button v-if="selected" type="button" class="link" @click="$emit('select', '')">Show all categories</button>
    </template>
  </aside>
</template>

<script setup>
import { computed } from 'vue';
import { formatCurrency } from '../utils/formatters';

const props = defineProps({
  total: Number,
  studentCount: Number,
  contributions: Array,
  selected: String
});
defineEmits(['select']);

const breakdown = computed(() => {
  const totals = {};
  props.contributions.forEach((c) => { totals[c.fundCategory] = (totals[c.fundCategory] || 0) + c.amount; });
  return Object.entries(totals)
    .sort((a, b) => b[1] - a[1])
    .map(([name, amount]) => ({ name, amount, percent: props.total ? (amount / props.total) * 100 : 0 }));
});
</script>
