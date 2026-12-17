<template>
  <section>
    <div class="grid gap-3 sm:grid-cols-2">
      <label class="min-w-0"><span class="label">Report type</span>
        <select v-model="kind" class="field">
          <option v-for="(label, id) in reportTypes" :key="id" :value="id">{{ label }}</option>
        </select>
      </label>
      <label class="min-w-0"><span class="label">Fund</span>
        <select v-model="fund" class="field">
          <option value="">All funds</option>
          <option v-for="name in categories" :key="name">{{ name }}</option>
        </select>
      </label>
    </div>
    <div class="my-3 flex flex-wrap items-center justify-between gap-x-3">
      <label v-if="kind === 'summary' || kind === 'outstanding'" class="flex min-h-11 items-center gap-2 text-sm">
        <input v-model="includeNames" type="checkbox" class="size-5 shrink-0 accent-emerald-700" />List students who still owe
      </label>
      <p v-else-if="kind === 'collections'" class="text-sm text-muted">This report includes student names.</p>
      <div class="flex flex-wrap gap-2">
        <button class="btn-secondary gap-2" @click="exportCsv"><Download class="size-4" />Export CSV</button>
        <button class="btn-primary gap-2" @click="print"><Printer class="size-4" />Print / Save PDF</button>
      </div>
    </div>
    <p class="mb-5 text-sm text-muted">For a PDF, select Save as PDF in the print dialog. Report headings and signatures are optional in Settings.</p>
    <div class="rounded-xl border border-rule p-3 sm:p-6">
      <article ref="preview" class="report-preview">
        <header>
          <p v-for="(line, i) in heading" :key="i">{{ line }}</p>
          <h1>{{ reportTypes[kind] }}</h1>
          <p>{{ fund || 'All funds' }} · {{ formatDate(date) }}</p>
        </header>
        <div class="report-totals">
          <div v-for="[label, amount] in report.totals" :key="label">{{ label }}<strong>{{ peso(amount) }}</strong></div>
        </div>
        <section v-for="table in report.tables" :key="table.title">
          <h2>{{ table.title }}</h2>
          <p v-if="!table.rows.length">{{ table.empty || 'No matching records.' }}</p>
          <table v-else>
            <thead><tr><th v-for="column in table.columns" :key="column">{{ column }}</th></tr></thead>
            <tbody>
              <tr v-for="(row, i) in table.rows" :key="i">
                <td v-for="(cell, j) in row" :key="j" :data-label="table.columns[j]">{{ typeof cell === 'number' ? peso(cell) : cell }}</td>
              </tr>
            </tbody>
          </table>
        </section>
        <footer v-if="profile.treasurer || profile.auditor" class="signatures">
          <div v-if="profile.treasurer">{{ profile.treasurer }}<br />Treasurer</div>
          <div v-if="profile.auditor">{{ profile.auditor }}<br />Auditor</div>
        </footer>
      </article>
    </div>
  </section>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import { Download, Printer } from 'lucide-vue-next';
import { categories, data, ledger, notify, students, summary } from '../store';
import { profile } from '../preferences';
import { fundReport, reportCsv, reportTypes } from '../utils/report';
import { today, formatDate, peso } from '../utils/formatters';
import { download, printDocument } from '../utils/files';

const props = defineProps({ initialFund: String });
const fund = ref(props.initialFund || '');
const kind = ref('summary');
const date = today();
const preview = ref(null);
const includeNames = ref(false);
const heading = computed(() => [profile.school, profile.organization, [profile.section, profile.year].filter(Boolean).join(' · ')].filter(Boolean));
watch(categories, names => { if (!names.includes(fund.value)) fund.value = ''; });
const report = computed(() => fundReport({
  kind: kind.value, fund: fund.value, summary: summary.value, expenses: data.expenses,
  students: students.value, ledger: ledger.value, targets: data.targets, includeNames: includeNames.value
}));
const exportCsv = () => download('fund-' + kind.value + '-' + date + '.csv', '\uFEFF' + reportCsv(report.value), 'text/csv;charset=utf-8');
const print = () => {
  // Only interpolated text from the Vue-rendered preview is used in the print document.
  if (!printDocument(reportTypes[kind.value], preview.value.innerHTML)) notify('Allow pop-ups to print this report.', 'error');
};
</script>
