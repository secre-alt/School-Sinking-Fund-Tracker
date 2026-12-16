<template>
  <aside aria-labelledby="summary-title">
    <h2 id="summary-title" class="text-sm text-muted">Cash on hand</h2>
    <p class="mt-1 break-words text-3xl font-semibold tabular-nums" :class="cashOnHand < 0 && 'text-danger'">{{ peso(cashOnHand) }}</p>
    <dl class="mt-2 text-sm">
      <div class="flex justify-between gap-3"><dt class="text-muted">Collected</dt><dd class="tabular-nums">{{ peso(collected) }}</dd></div>
      <div class="flex justify-between gap-3"><dt class="text-muted">Spent</dt><dd class="tabular-nums">{{ peso(spent) }}</dd></div>
    </dl>

    <template v-if="active.length">
      <button type="button" class="link lg:!hidden" :aria-expanded="open" aria-controls="by-category" @click="open = !open">
        {{ open ? 'Hide categories' : 'Show categories' }}
      </button>
      <div id="by-category" class="lg:block" :class="!open && 'hidden'">
        <h3 class="mt-3 border-b border-ink pb-2 text-sm font-medium lg:mt-6">Left in each category</h3>
        <ul class="divide-y divide-rule">
          <li v-for="item in active" :key="item.name">
            <button
              type="button"
              class="block w-full px-2 py-3 text-left transition-colors duration-200 hover:bg-paper"
              :class="selected === item.name && 'bg-slate-100 font-semibold'"
              :aria-pressed="selected === item.name"
              @click="$emit('select', selected === item.name ? '' : item.name)"
            >
              <span class="flex justify-between gap-3 text-sm">
                <span class="min-w-0 break-words">{{ item.name }}</span>
                <span class="tabular-nums">{{ peso(item.left) }}</span>
              </span>
              <span class="mt-2 block h-1 bg-rule" aria-hidden="true">
                <span class="block h-1 bg-navy" :style="{ width: share(item) + '%' }" />
              </span>
            </button>
          </li>
        </ul>
      </div>
    </template>
    <button v-if="selected" type="button" class="link" @click="$emit('select', '')">Show all categories</button>
  </aside>
</template>

<script setup>
import { computed, ref } from 'vue';
import { cashOnHand, collected, spent, summary } from '../store';
import { peso } from '../utils/formatters';

defineProps({ selected: String });
defineEmits(['select']);

const open = ref(false);
const active = computed(() => summary.value.filter((c) => c.collected || c.spent).sort((a, b) => b.left - a.left));
// Portion of the money collected for this category that is still unspent.
const share = (item) => (item.collected ? Math.max(0, Math.min(100, (item.left / item.collected) * 100)) : 0);
</script>
