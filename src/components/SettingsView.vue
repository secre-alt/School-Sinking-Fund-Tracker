<template>
  <div class="space-y-10">
    <section aria-labelledby="categories-title">
      <h2 id="categories-title" class="border-b border-ink pb-2 text-sm font-semibold">Categories and targets</h2>
      <p class="mt-2 text-sm text-muted">A target is what each student should pay. Leave it empty if there is none.</p>
      <p aria-live="polite" class="text-sm text-danger">{{ error }}</p>
      <ul class="divide-y divide-rule">
        <li v-for="name in categories" :key="name" class="py-2">
          <form v-if="editing === name" class="flex flex-wrap gap-2" @submit.prevent="rename(name)">
            <input v-model="newName" type="text" class="field flex-1" :aria-label="`New name for ${name}`" />
            <button type="submit" class="btn-secondary">Save</button>
            <button type="button" class="link" @click="editing = ''">Cancel</button>
          </form>
          <div v-else class="flex flex-wrap items-center justify-between gap-2">
            <span class="min-w-0 break-words">{{ name }}</span>
            <span class="flex items-center gap-3">
              <label class="flex items-center gap-2 text-sm text-muted">
                Target ₱
                <input
                  :value="data.targets[name] ?? ''"
                  type="number" inputmode="decimal" min="0" step="any"
                  class="field !w-24 tabular-nums"
                  :aria-label="`Target per student for ${name}`"
                  @change="setTarget(name, $event.target.value)"
                />
              </label>
              <button type="button" class="link" :aria-label="`Rename ${name}`" @click="startRename(name)">Rename</button>
              <button v-if="!categoryInUse(name)" type="button" class="link !text-danger" :aria-label="`Remove ${name}`" @click="removeCategory(name)">Remove</button>
            </span>
          </div>
        </li>
      </ul>
      <form class="mt-2 flex gap-2" @submit.prevent="add">
        <input v-model="added" type="text" class="field" aria-label="New category name" placeholder="New category name" />
        <button type="submit" class="btn-secondary">Add</button>
      </form>
      <p class="mt-2 text-sm text-muted">Categories with records can be renamed but not removed.</p>
    </section>

    <section aria-labelledby="report-title">
      <h2 id="report-title" class="border-b border-ink pb-2 text-sm font-semibold">Fund report</h2>
      <p class="mt-2 text-sm text-muted">A printable summary of collections, expenses and progress toward targets.</p>
      <label class="flex min-h-[44px] items-center gap-3 text-sm">
        <input v-model="includeNames" type="checkbox" class="h-5 w-5 accent-navy" />
        List the students who still owe
      </label>
      <button type="button" class="btn-primary" @click="printReport">Print report</button>
    </section>

    <section aria-labelledby="backup-title">
      <h2 id="backup-title" class="border-b border-ink pb-2 text-sm font-semibold">Backup</h2>
      <p class="mt-2 text-sm text-muted">Records stay in this browser only. Keep a backup file somewhere safe, such as your email or Drive.</p>
      <div class="mt-3 flex flex-wrap gap-2">
        <button type="button" class="btn-primary" @click="saveBackup">Download backup</button>
        <button type="button" class="btn-secondary" @click="fileInput.click()">Restore from backup</button>
        <button type="button" class="btn-secondary" @click="saveCsv">Export CSV for spreadsheets</button>
        <input ref="fileInput" type="file" accept=".json,application/json" class="sr-only" tabindex="-1" aria-label="Backup file" @change="readFile" />
      </div>
      <p v-if="fileError" role="alert" class="mt-2 text-sm text-danger">{{ fileError }}</p>
    </section>

    <BaseDialog :show="!!pending" title="Replace all records?" @close="pending = null">
      <template v-if="pending">
        <p class="mb-3">The backup has {{ pending.contributions.length }} contributions, {{ pending.expenses.length }} expenses and {{ pending.students.length }} students on the class list.</p>
        <p class="mb-4 text-muted">It will replace the {{ data.contributions.length }} contributions and {{ data.expenses.length }} expenses now in this browser.</p>
        <button type="button" class="link mb-3" @click="saveBackup">Download current records first</button>
        <div class="flex justify-end gap-2">
          <button type="button" class="btn-secondary" autofocus @click="pending = null">Cancel</button>
          <button type="button" class="btn-danger" @click="confirmRestore">Replace records</button>
        </div>
      </template>
    </BaseDialog>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import BaseDialog from './BaseDialog.vue';
import {
  addCategory, backupJson, cashOnHand, categories, categoryInUse, collected, data, ledger, notify,
  removeCategory, renameCategory, restore, setTarget, spent, students, summary
} from '../store';
import { today } from '../utils/formatters';
import { download, printDocument } from '../utils/files';
import { parseBackup, toCsv } from '../utils/ledger';
import { fundReport } from '../utils/report';

const editing = ref('');
const newName = ref('');
const added = ref('');
const error = ref('');
const includeNames = ref(false);
const fileInput = ref(null);
const fileError = ref('');
const pending = ref(null);

const startRename = (name) => {
  editing.value = name;
  newName.value = name;
  error.value = '';
};
const rename = (name) => {
  error.value = renameCategory(name, newName.value);
  if (!error.value) editing.value = '';
};
const add = () => {
  error.value = addCategory(added.value);
  if (!error.value) added.value = '';
};

const printReport = () => {
  const opened = printDocument('School Sinking Fund Report', fundReport({
    summary: summary.value,
    expenses: data.expenses,
    students: students.value,
    ledger: ledger.value,
    targets: data.targets,
    collected: collected.value,
    spent: spent.value,
    cash: cashOnHand.value,
    includeNames: includeNames.value
  }));
  if (!opened) notify('Allow pop-ups for this site to print.');
};

const saveBackup = () => download(`sinking-fund-backup-${today()}.json`, backupJson(), 'application/json');
// The leading byte-order mark makes Excel read ₱ and ñ correctly.
const saveCsv = () => download(`sinking-fund-${today()}.csv`, `\uFEFF${toCsv(ledger.value, data.expenses)}`, 'text/csv;charset=utf-8');

const readFile = async (event) => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  fileError.value = '';
  try {
    pending.value = parseBackup(await file.text());
  } catch (problem) {
    fileError.value = problem.message;
  }
};
const confirmRestore = () => {
  restore(pending.value);
  pending.value = null;
  notify('Backup restored');
};
</script>
