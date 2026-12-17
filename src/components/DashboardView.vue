<template>
  <div class="grid min-w-0 gap-5">
    <FundSummary />
    <div class="grid min-w-0 items-start gap-5 md:grid-cols-[1.45fr_minmax(18rem,1fr)]">
      <section class="panel">
        <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h2 class="panel-title">Recent activity</h2>
          <button class="link gap-1 text-paid" @click="$emit('expense')"><Plus class="size-4" />Record expense</button>
        </div>
        <ul v-if="recent.length" class="divide-y divide-rule">
          <li v-for="item in recent" :key="item.expense + ':' + item.id">
            <button class="flex w-full flex-wrap items-center gap-3 py-4 text-left text-sm hover:bg-paper"
              @click="item.expense ? $emit('navigate', 'expenses') : $emit('select', item.category)">
              <span class="hidden rounded-full p-2 sm:block" :class="item.expense ? 'bg-rose-50 text-danger' : 'bg-emerald-50 text-paid'">
                <component :is="item.expense ? ArrowUpRight : ArrowDownLeft" class="size-5" />
              </span>
              <span class="min-w-0 flex-[1_1_7rem] [overflow-wrap:anywhere]">
                <span class="block font-semibold">{{ item.title }}</span>
                <span class="text-xs text-muted">{{ item.category }} · {{ formatDate(item.date) }}</span>
              </span>
              <span class="money ml-auto font-semibold" :class="item.expense ? 'text-danger' : 'text-paid'">
                <span class="sr-only">{{ item.expense ? 'Expense' : 'Contribution' }}</span>
                {{ item.expense ? '−' : '+' }}{{ peso(item.amount) }}
              </span>
            </button>
          </li>
        </ul>
        <div v-else class="flex flex-col items-center border-t border-rule py-12 text-center">
          <ReceiptText class="mb-4 size-10 text-muted" />
          <p class="font-semibold">No transactions yet</p>
          <p class="mb-3 mt-1 text-sm text-muted">Your latest contributions and expenses will appear here.</p>
          <button class="btn-secondary" @click="$emit('add')">Record first contribution</button>
        </div>
      </section>

      <section class="panel">
        <h2 class="panel-title mb-4">Collection progress</h2>
        <select v-if="categories.length" v-model="selected" aria-label="Fund for collection progress" class="field">
          <option v-for="name in categories" :key="name">{{ name }}</option>
        </select>
        <div v-if="selected && students.length" class="mt-5 text-sm" aria-live="polite">
          <template v-if="target">
            <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span class="money text-muted">{{ peso(target) }} per student</span>
              <strong class="text-lg">{{ progress.percent }}%</strong>
            </div>
            <div class="h-2 overflow-hidden rounded-full bg-slate-100">
              <div class="h-full bg-emerald-600" :style="{ width: progress.percent + '%' }" />
            </div>
          </template>
          <p v-else class="text-muted">No target set. Any contribution counts as paid.</p>
          <dl class="mt-4 space-y-3">
            <div v-for="status in statuses" :key="status.id" class="flex justify-between">
              <dt class="flex items-center gap-2"><span class="size-2 rounded-full" :class="status.color" />{{ status.label }}</dt>
              <dd class="font-semibold tabular-nums">{{ progress[status.id] }}</dd>
            </div>
          </dl>
        </div>
        <p v-else class="mt-4 text-sm text-muted">{{ selected ? 'Add your class list to track who has paid.' : 'Add a fund in Settings to track payments.' }}</p>
        <button v-if="selected" class="link mt-3 gap-2 text-paid" @click="$emit('students', selected)">
          {{ students.length ? 'View students' : 'Set up class list' }}<ArrowRight class="size-4" />
        </button>
        <button v-else class="link" @click="$emit('navigate', 'settings')">Add a fund</button>
      </section>
    </div>

    <section class="panel">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="panel-title">Fund balances</h2>
        <button class="link gap-1 text-paid" @click="$emit('navigate', 'settings')">Manage funds<ArrowRight class="size-4" /></button>
      </div>
      <div class="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <button v-for="fund in summary" :key="fund.name" class="min-w-0 rounded-xl border border-rule p-4 text-left hover:bg-paper" @click="$emit('select', fund.name)">
          <span class="flex justify-between gap-2 text-sm text-muted [overflow-wrap:anywhere]">{{ fund.name }}<ChevronRight class="size-4 shrink-0" /></span>
          <span class="money mt-1 block text-xl font-semibold" :class="fund.left < 0 && 'text-danger'">{{ peso(fund.left) }}</span>
        </button>
      </div>
    </section>
    <button class="flex min-h-11 items-center gap-2 text-left text-sm text-muted hover:text-paid" @click="$emit('navigate', 'settings')">
      <HardDriveDownload class="size-4 shrink-0" />Records stay in this browser. Download a backup in Settings.
    </button>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import { ArrowDownLeft, ArrowUpRight, ArrowRight, ChevronRight, HardDriveDownload, Plus, ReceiptText } from 'lucide-vue-next';
import FundSummary from './FundSummary.vue';
import { categories, data, ledger, students, summary } from '../store';
import { formatDate, peso } from '../utils/formatters';
import { collectionProgress, recentActivity } from '../utils/dashboard';

defineEmits(['select', 'navigate', 'students', 'expense', 'add']);
const selected = ref('');
watch(categories, names => {
  if (!names.includes(selected.value)) selected.value = names.find(name => data.targets[name]) || names[0] || '';
}, { immediate: true });
const target = computed(() => data.targets[selected.value]);
const progress = computed(() => collectionProgress(students.value, ledger.value, selected.value, target.value));
const recent = computed(() => recentActivity(ledger.value, data.expenses));
const statuses = [
  { id: 'paid', label: 'Paid', color: 'bg-emerald-600' },
  { id: 'partial', label: 'Partly paid', color: 'bg-amber-500' },
  { id: 'unpaid', label: 'Unpaid', color: 'bg-slate-400' }
];
</script>
