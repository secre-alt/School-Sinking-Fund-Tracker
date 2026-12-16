<template>
  <div class="flex min-h-screen flex-col">
    <Header @add="openAdd" />

    <main class="mx-auto grid w-full max-w-6xl gap-8 px-4 py-6 lg:grid-cols-[16rem_minmax(0,1fr)]">
      <FundSummary
        :total="total"
        :student-count="students.length"
        :contributions="ledger"
        :selected="category"
        @select="selectCategory"
      />

      <section aria-label="Records and students" class="min-w-0">
        <div role="group" aria-label="View" class="mb-4 flex gap-6 border-b border-rule">
          <button
            v-for="tab in tabs"
            :key="tab.id"
            type="button"
            class="-mb-px min-h-[44px] border-b-2 text-sm font-medium"
            :class="view === tab.id ? 'border-navy text-ink' : 'border-transparent text-muted hover:text-ink'"
            :aria-pressed="view === tab.id"
            @click="view = tab.id"
          >
            {{ tab.label }}
          </button>
        </div>

        <!-- v-show keeps search, sort and page when switching views -->
        <StudentContributions
          v-show="view === 'records'"
          v-model:category="category"
          :contributions="ledger"
          :fund-categories="fundCategories"
          @add-contribution="openAdd"
          @edit-contribution="editContribution"
          @add-funds="addFunds"
          @delete-contribution="pendingDelete = $event"
        />
        <StudentBalances v-show="view === 'students'" :contributions="ledger" @show-student-history="selectedStudent = $event" />
      </section>
    </main>

    <Footer />

    <div aria-live="polite" class="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
      <p v-if="toast" class="rounded bg-ink px-4 py-3 text-sm text-white shadow-lg">{{ toast }}</p>
    </div>

    <AddEditContributionModal
      :show="showForm"
      :editing-contribution="editing"
      :contribution="current"
      :fund-categories="fundCategories"
      :students="students"
      @close="showForm = false"
      @save="saveContribution"
      @add-category="addCategory"
    />
    <DeleteConfirmationModal :contribution="pendingDelete" @close="pendingDelete = null" @confirm="deleteContribution" />
    <StudentHistoryModal
      :show="!!selectedStudent"
      :student="selectedStudent"
      :contributions="ledger"
      @close="selectedStudent = ''"
    />
  </div>
</template>

<script setup>
import { computed, ref } from 'vue';
import Header from './components/Header.vue';
import Footer from './components/Footer.vue';
import FundSummary from './components/FundSummary.vue';
import StudentContributions from './components/StudentContributions.vue';
import StudentBalances from './components/StudentBalances.vue';
import AddEditContributionModal from './components/AddEditContributionModal.vue';
import StudentHistoryModal from './components/StudentHistoryModal.vue';
import DeleteConfirmationModal from './components/DeleteConfirmationModal.vue';
import { today } from './utils/formatters';

const load = (key, fallback) => JSON.parse(localStorage.getItem(key)) || fallback;

const contributions = ref(load('contributions', []).map((c) => ({ ...c, amount: Number(c.amount) })));
const fundCategories = ref(load('fundCategories', ['Building Maintenance', 'Equipment', 'School Events']));

const tabs = [{ id: 'records', label: 'Records' }, { id: 'students', label: 'Students' }];
const view = ref('records');
const category = ref('');
const showForm = ref(false);
const editing = ref(false);
const current = ref(null);
const pendingDelete = ref(null);
const selectedStudent = ref('');
const toast = ref('');
let toastTimer;

// Balances are worked out from the entries, so edits and deletes can't leave them out of date.
const ledger = computed(() => {
  const balances = {};
  return [...contributions.value]
    .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id))
    .map((c) => {
      balances[c.studentName] = (balances[c.studentName] || 0) + c.amount;
      return { ...c, balance: balances[c.studentName] };
    });
});
const total = computed(() => contributions.value.reduce((sum, c) => sum + c.amount, 0));
const students = computed(() => [...new Set(contributions.value.map((c) => c.studentName))].sort());

const notify = (message) => {
  toast.value = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.value = ''; }, 3000);
};
const persist = () => localStorage.setItem('contributions', JSON.stringify(contributions.value));

const openForm = (entry, isEdit = false) => {
  current.value = entry;
  editing.value = isEdit;
  showForm.value = true;
};
const openAdd = () => openForm(null);
const addFunds = ({ studentName, fundCategory }) => openForm({ studentName, fundCategory, amount: '', date: today() });
const editContribution = (entry) => openForm(entry, true);

const saveContribution = ({ balance, ...data }) => {
  if (editing.value) {
    const index = contributions.value.findIndex((c) => c.id === data.id);
    if (index !== -1) contributions.value[index] = data;
    notify('Changes saved');
  } else {
    contributions.value.push({ ...data, id: Date.now().toString() });
    notify(`Added contribution for ${data.studentName}`);
  }
  persist();
  showForm.value = false;
};

const deleteContribution = () => {
  contributions.value = contributions.value.filter((c) => c.id !== pendingDelete.value.id);
  persist();
  pendingDelete.value = null;
  notify('Contribution deleted');
};

const addCategory = (name) => {
  if (!fundCategories.value.includes(name)) {
    fundCategories.value.push(name);
    localStorage.setItem('fundCategories', JSON.stringify(fundCategories.value));
  }
};

const selectCategory = (name) => {
  category.value = name;
  view.value = 'records';
};
</script>
