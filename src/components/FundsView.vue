<template>
  <section>
    <div class="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 class="panel-title">Fund balances</h2>
        <p class="text-sm text-muted">Targets apply to each student on the class list.</p>
      </div>
      <button class="btn-primary gap-2" @click="edit()"><Plus class="size-4" />New fund</button>
    </div>
    <div class="grid gap-4 md:grid-cols-2">
      <article v-for="fund in funds" :key="fund.name" class="min-w-0 rounded-xl border border-rule p-4 sm:p-5">
        <div class="flex items-center justify-between gap-2">
          <h3 class="min-w-0 font-semibold [overflow-wrap:anywhere]">{{ fund.name }}</h3>
          <button class="link shrink-0 gap-1" :aria-label="'Edit ' + fund.name" @click="edit(fund.name)"><Pencil class="size-4" />Edit</button>
        </div>
        <p class="money text-2xl font-semibold" :class="fund.left < 0 && 'text-danger'">{{ peso(fund.left) }}</p>
        <p class="text-xs text-muted">Available balance</p>
        <dl class="my-4 grid grid-cols-2 gap-2 rounded-lg bg-paper p-3 text-sm">
          <div><dt class="text-muted">Collected</dt><dd class="money font-medium text-paid">{{ peso(fund.collected) }}</dd></div>
          <div><dt class="text-muted">Expenses</dt><dd class="money font-medium">{{ peso(fund.spent) }}</dd></div>
        </dl>
        <div class="space-y-2 text-sm">
          <div v-if="fund.target" class="flex flex-wrap justify-between gap-2">
            <span class="money">{{ peso(fund.target) }} per student</span>
            <strong>{{ fund.progress.percent }}%</strong>
          </div>
          <p v-else class="text-muted">No target set</p>
          <div v-if="fund.target" class="h-2 overflow-hidden rounded-full bg-rule">
            <div class="progress-fill h-full bg-emerald-600" :style="{ width: fund.progress.percent + '%' }" />
          </div>
          <p class="text-muted">{{ fund.progress.paid }} paid · {{ fund.progress.partial }} partly paid · {{ fund.progress.unpaid }} unpaid</p>
        </div>
        <div class="mt-4 flex flex-wrap justify-between gap-x-3 border-t border-rule pt-2">
          <button class="link" @click="$emit('transactions', fund.name)">Transactions</button>
          <button class="link" @click="$emit('students', fund.name)">Students</button>
          <button class="link text-paid" @click="$emit('report', fund.name)">Report</button>
        </div>
      </article>
    </div>
    <p v-if="!funds.length" class="py-10 text-center text-muted">Create your first fund to track collections and expenses.</p>
    <BaseDialog :show="open" :title="removing ? 'Remove fund?' : original ? 'Edit fund' : 'New fund'" bottom @close="open = false">
      <div v-if="removing">
        <p class="mb-5 break-words">Remove {{ original }} and its target from the fund list?</p>
        <div class="flex flex-wrap justify-end gap-2">
          <button class="btn-secondary" @click="removing = false">Cancel</button>
          <button class="btn-danger" :disabled="categoryInUse(original)" @click="removeCategory(original); open = false">Remove fund</button>
        </div>
      </div>
      <form v-else class="space-y-4" @submit.prevent="save">
        <label class="block"><span class="label">Fund name</span><input v-model="name" class="field" required autofocus /></label>
        <label class="block"><span class="label">Target per student (₱)</span>
          <input v-model="amount" type="number" min="0" step="0.01" inputmode="decimal" class="field" placeholder="Optional" />
        </label>
        <p class="text-sm text-muted">Leave the target blank for voluntary payments. Changing it updates balances for the whole class.</p>
        <p v-if="original && categoryInUse(original)" class="text-sm text-muted">Funds with records can be renamed but cannot be removed.</p>
        <p v-if="error" role="alert" class="text-sm text-danger">{{ error }}</p>
        <div class="form-actions">
          <button v-if="original && !categoryInUse(original)" type="button" class="link mr-auto !text-danger" @click="removing = true">Remove</button>
          <button type="button" class="btn-secondary" @click="open = false">Cancel</button>
          <button class="btn-primary">Save fund</button>
        </div>
      </form>
    </BaseDialog>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue';
import { Pencil, Plus } from 'lucide-vue-next';
import BaseDialog from './BaseDialog.vue';
import { summary, categories, data, students, ledger, addCategory, categoryInUse, removeCategory, renameCategory, setTarget } from '../store';
import { collectionProgress } from '../utils/dashboard';
import { cleanName } from '../utils/ledger';
import { peso } from '../utils/formatters';

defineEmits(['transactions', 'students', 'report']);
const funds = computed(() => summary.value.map(item => {
  const target = data.targets[item.name];
  return { ...item, target, progress: collectionProgress(students.value, ledger.value, item.name, target) };
}));
const open = ref(false);
const original = ref('');
const name = ref('');
const amount = ref('');
const removing = ref(false);
const error = ref('');
const edit = (fund = '') => {
  original.value = name.value = fund;
  amount.value = data.targets[fund] || '';
  error.value = '';
  removing.value = false;
  open.value = true;
};
const save = () => {
  const next = cleanName(name.value);
  if (original.value && !categories.value.includes(original.value)) {
    error.value = 'This fund has changed in another tab. Reopen it before editing.';
    return;
  }
  error.value = original.value ? renameCategory(original.value, next) : addCategory(next);
  if (error.value) return;
  setTarget(next, amount.value);
  open.value = false;
};
</script>
