<template>
  <div v-if="supabaseConfigIncomplete" class="flex min-h-screen items-center justify-center bg-paper p-6">
    <p role="alert" class="max-w-md rounded-xl border border-danger bg-surface p-5 text-sm text-danger">
      Supabase is only partly configured. Set both VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY, or remove both to use local-only mode.
    </p>
  </div>
  <AppSkeleton v-else-if="cloudConfigured && restoring" />
  <CloudAccess v-else-if="cloudConfigured && !vaultReady" :busy="vaultBusy" :error="cloudError"
    :has-legacy="legacyAvailable" :can-reopen="canReopen" @reopen="reopen" @create="createClassroom" @unlock="unlockClassroom" />
  <div v-else class="flex min-h-screen flex-col pb-[calc(7rem+env(safe-area-inset-bottom))] lg:pb-0 lg:pl-60">
    <div class="mx-auto w-full max-w-7xl overflow-x-clip px-4 pb-5 pt-[calc(1.25rem+env(safe-area-inset-top))] sm:px-7 sm:py-8 xl:px-10">
      <a href="#workspace" class="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-surface focus:p-3">Skip to content</a>
      <Header :view="view" @navigate="navigate" @add="openAdd" @batch="openBatch" @expense="newExpense" />
      <Notice v-if="cloudConfigured && cloudError" :tone="cloudStatus === 'offline' || cloudStatus === 'conflict' ? 'warning' : 'error'" class="mb-4">
        {{ cloudError }}
        <template #actions>
          <button type="button" class="link font-semibold" @click="cloudStatus === 'conflict' ? reloadCloud() : retrySync()">
            {{ cloudStatus === 'conflict' ? 'Reload cloud copy' : 'Retry' }}
          </button>
          <button v-if="cloudStatus === 'conflict'" type="button" class="link font-semibold" @click="downloadBackup">Download backup</button>
        </template>
      </Notice>
      <Notice v-if="cloudConfigured && canImport" tone="info" class="mb-4">
        Old records were found in this browser.
        <template #actions><button type="button" class="link font-semibold" @click="importLegacy">Import old records</button></template>
      </Notice>
      <Notice v-if="storageWarning" :tone="storageWarning.startsWith('This browser') ? 'error' : 'warning'" class="mb-4">{{ storageWarning }}</Notice>
      <main id="workspace" tabindex="-1" aria-labelledby="page-title">
        <DashboardView class="page-view" v-show="view === 'dashboard'" @select="selectCategory" @navigate="navigate"
          @students="showStudents" @expense="newExpense" @add="openAdd" />
        <!-- Preserve search, pagination and filters when leaving a section. -->
        <div v-show="view !== 'dashboard'" class="panel">
          <RecordsView class="page-view" ref="records" v-show="view === 'records'" v-model:category="category"
            @add="openAdd" @expense="openExpense" @add-funds="addFunds" @edit="editContribution" />
          <StudentsView class="page-view" ref="studentList" @payment="addFunds" @batch="openBatch" v-show="view === 'students'" v-model:category="studentCategory" @history="selectedStudent = $event" />
          <FundsView class="page-view" v-if="view === 'funds'" @transactions="selectCategory" @students="showStudents" @report="showReport" />
          <ReportsView class="page-view" v-if="view === 'reports'" :initial-fund="reportFund" />
          <SettingsView class="page-view" ref="settings" v-show="view === 'settings'" :active="view === 'settings'"
            :cloud-configured="cloudConfigured" :cloud-status="cloudStatus" :cloud-error="cloudError"
            :access-code="accessCode" :access-qr-url="accessQrUrl"
            @sign-out="lock" @retry-sync="retry"
            @reload-cloud="reloadCloud" />
        </div>
      </main>
    </div>
    <AppMessages />
    <WhatsNewSheet />

    <ExpensesView ref="expenses" />
    <ContributionForm :show="showForm" :contribution="current" @close="showForm = false" />
    <BatchForm :show="showBatch" :initial-category="activeFund" @close="showBatch = false" />
    <StudentHistoryModal :initial-category="studentCategory" @payment="addFunds" :show="!!selectedStudent" :student="selectedStudent" @close="selectedStudent = ''" />
  </div>
  <ConfirmSheet />
  <UpdateBanner />
</template>

<script setup>
import { computed, nextTick, ref, watch } from 'vue';
import Header from './components/Header.vue';
import CloudAccess from './components/CloudAccess.vue';
import { useVault } from './vault';
import DashboardView from './components/DashboardView.vue';
import RecordsView from './components/RecordsView.vue';
import StudentsView from './components/StudentsView.vue';
import ExpensesView from './components/ExpensesView.vue';
import FundsView from './components/FundsView.vue';
import ReportsView from './components/ReportsView.vue';
import SettingsView from './components/SettingsView.vue';
import ContributionForm from './components/ContributionForm.vue';
import AppMessages from './components/AppMessages.vue';
import ConfirmSheet from './components/ConfirmSheet.vue';
import UpdateBanner from './components/UpdateBanner.vue';
import WhatsNewSheet from './components/WhatsNewSheet.vue';
import Notice from './components/Notice.vue';
import { download } from './utils/files';
import AppSkeleton from './components/AppSkeleton.vue';
import BatchForm from './components/BatchForm.vue';
import StudentHistoryModal from './components/StudentHistoryModal.vue';
import { backupJson, categories, storageWarning } from './store';
import { today } from './utils/formatters';
import { supabaseConfigIncomplete as supabaseConfigIsIncomplete, supabaseConfigured } from './supabase';

const view = ref('dashboard');
const cloudConfigured = supabaseConfigured;
const supabaseConfigIncomplete = supabaseConfigIsIncomplete;
const {
  ready: vaultReady, restoring, busy: vaultBusy, status: cloudStatus, error: cloudError,
  canImport, legacyAvailable, accessCode, canReopen, reopen, unlock, create, retry, reload: reloadCloud, lock, importLegacy
} = useVault();
const retrySync = retry;
const signOut = lock;
const studentList = ref(null);
const settings = ref(null);
const studentCategory = ref('');
const expenses = ref(null);
const records = ref(null);
const reportFund = ref('');
const showReport = name => {
  navigate('reports');
  reportFund.value = name;
};
// Order of the sections, used to slide the next page in from the matching side.
const order = ['dashboard', 'records', 'students', 'funds', 'reports', 'settings'];
const slideIn = (direction) => {
  if (!window.matchMedia('(max-width: 1023px) and (prefers-reduced-motion: no-preference)').matches) return;
  const options = { duration: 360, easing: 'cubic-bezier(.32, .72, 0, 1)' };
  document.getElementById('workspace')?.animate(
    [{ opacity: 0, transform: `translateX(${direction * 28}px)` }, { opacity: 1, transform: 'none' }], options);
  document.getElementById('page-title')?.animate(
    [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], options);
};
const navigate = (id) => {
  const from = order.indexOf(view.value);
  reportFund.value = '';
  if (id === 'expenses') {
    records.value.resetFilters('expense');
    id = 'records';
  }
  view.value = id;
  const direction = Math.sign(order.indexOf(id) - from);
  nextTick(() => {
    document.getElementById('page-title')?.focus({ preventScroll: true });
    if (direction) slideIn(direction);
  });
  window.scrollTo(0, 0);
};
const showStudents = (name) => {
  studentList.value.resetFilters();
  studentCategory.value = name;
  navigate('students');
};
const activeFund = computed(() => view.value === 'records' ? category.value : view.value === 'students' ? studentCategory.value : '');
const openExpense = (entry) => expenses.value.open(entry);
const newExpense = () => openExpense({ category: activeFund.value });
const category = ref('');
const showForm = ref(false);
const showBatch = ref(false);
const current = ref(null);
const selectedStudent = ref('');
const downloadBackup = () => download(`sinking-fund-backup-${today()}.json`, backupJson(), 'application/json');

// A renamed or removed category must not stay selected as a filter.
watch(categories, (names) => { if (category.value && !names.includes(category.value)) category.value = ''; });

const openForm = (entry) => {
  current.value = entry;
  showForm.value = true;
};
const openAdd = () => openForm({ fundCategory: activeFund.value });
const openBatch = () => { showBatch.value = true; };
const addFunds = ({ studentName, fundCategory }) => openForm({ studentName, fundCategory, amount: '', date: today() });
const editContribution = (entry) => openForm(entry);
const selectCategory = (name) => {
  records.value.resetFilters();
  category.value = name;
  navigate('records');
};
const accessQrUrl = computed(() => accessCode.value
  ? `${window.location.origin}${window.location.pathname}#vault=${accessCode.value}`
  : '');
const unlockClassroom = async ({ code, remember }) => {
  await unlock({ code, remember });
};
const createClassroom = async (importExisting) => {
  await create(importExisting);
  if (!vaultReady.value) return;
  navigate('settings');
  // A new classroom goes straight to its recovery QR.
  await nextTick();
  settings.value.open('cloud');
};
</script>

