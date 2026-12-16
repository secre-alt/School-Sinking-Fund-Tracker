<template>
  <div class="flex min-h-screen flex-col">
    <Header @add="openAdd" @batch="openBatch" />

    <p v-if="storageWarning" role="alert" class="border-b border-danger bg-red-50 px-4 py-3 text-center text-sm text-danger">{{ storageWarning }}</p>

    <main class="mx-auto grid w-full max-w-6xl content-start gap-6 px-4 py-6 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-8">
      <FundSummary :selected="category" @select="selectCategory" />

      <div class="min-w-0">
        <nav aria-label="Sections" class="mb-4 flex gap-5 overflow-x-auto border-b border-rule sm:gap-6">
          <button
            v-for="tab in tabs"
            :key="tab.id"
            type="button"
            class="min-h-[44px] shrink-0 border-b-2 text-sm font-medium"
            :class="view === tab.id ? 'border-navy text-ink' : 'border-transparent text-muted hover:text-ink'"
            :aria-current="view === tab.id ? 'page' : undefined"
            @click="view = tab.id"
          >
            {{ tab.label }}
          </button>
        </nav>

        <!-- v-show keeps search, sort and page when switching sections -->
        <RecordsView
          v-show="view === 'records'"
          v-model:category="category"
          @add="openAdd"
          @add-funds="addFunds"
          @edit="editContribution"
        />
        <StudentsView v-show="view === 'students'" @history="selectedStudent = $event" @batch="openBatch" />
        <ExpensesView v-show="view === 'expenses'" />
        <SettingsView v-show="view === 'settings'" />
      </div>
    </main>

    <Footer />

    <div aria-live="polite" class="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex flex-col items-center gap-2 px-4">
      <p v-if="toast" class="rounded bg-ink px-4 py-3 text-sm text-white shadow-lg">{{ toast }}</p>
      <div v-if="undo" class="pointer-events-auto flex max-w-full items-center gap-4 rounded bg-ink px-4 py-1 text-sm text-white shadow-lg">
        <p class="min-w-0 break-words py-1">{{ undo.message }}</p>
        <button type="button" class="min-h-[44px] shrink-0 px-2 font-semibold underline" @click="undo.run()">Undo</button>
      </div>
    </div>

    <ContributionForm :show="showForm" :contribution="current" @close="showForm = false" />
    <BatchForm :show="showBatch" :initial-category="category" @close="showBatch = false" />
    <StudentHistoryModal :show="!!selectedStudent" :student="selectedStudent" @close="selectedStudent = ''" />
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import Header from './components/Header.vue';
import Footer from './components/Footer.vue';
import FundSummary from './components/FundSummary.vue';
import RecordsView from './components/RecordsView.vue';
import StudentsView from './components/StudentsView.vue';
import ExpensesView from './components/ExpensesView.vue';
import SettingsView from './components/SettingsView.vue';
import ContributionForm from './components/ContributionForm.vue';
import BatchForm from './components/BatchForm.vue';
import StudentHistoryModal from './components/StudentHistoryModal.vue';
import { categories, storageWarning, toast, undos } from './store';
import { today } from './utils/formatters';

const tabs = [
  { id: 'records', label: 'Records' },
  { id: 'students', label: 'Students' },
  { id: 'expenses', label: 'Expenses' },
  { id: 'settings', label: 'Settings' }
];
const view = ref('records');
const category = ref('');
const showForm = ref(false);
const showBatch = ref(false);
const current = ref(null);
const selectedStudent = ref('');
const undo = computed(() => undos.value.at(-1));

// A renamed or removed category must not stay selected as a filter.
watch(categories, (names) => { if (category.value && !names.includes(category.value)) category.value = ''; });

const openForm = (entry) => {
  current.value = entry;
  showForm.value = true;
};
const openAdd = () => openForm(null);
const openBatch = () => { showBatch.value = true; };
const addFunds = ({ studentName, fundCategory }) => openForm({ studentName, fundCategory, amount: '', date: today() });
const editContribution = (entry) => openForm(entry);
const selectCategory = (name) => {
  category.value = name;
  view.value = 'records';
};
</script>
