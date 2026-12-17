<template>
  <div v-if="supabaseConfigIncomplete" class="flex min-h-screen items-center justify-center bg-paper p-6">
    <p role="alert" class="max-w-md rounded-xl border border-danger bg-surface p-5 text-sm text-danger">
      Supabase is only partly configured. Set both VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY, or remove both to use local-only mode.
    </p>
  </div>
  <div v-else-if="cloudConfigured && !authReady" class="flex min-h-screen items-center justify-center bg-paper p-6 text-muted">
    Connecting to your account…
  </div>
  <CloudAuth v-else-if="cloudConfigured && !session" :busy="authBusy" :error="authError"
    :message="authMessage" @authenticate="authenticate" @clear-message="authMessage = ''" />
  <CloudSetup v-else-if="cloudConfigured && cloudSetupRequired" :can-import-local="canImportLocal"
    :busy="setupBusy" :error="cloudError" @initialize="initializeCloud" @sign-out="signOut" />
  <div v-else-if="cloudConfigured && !cloudReady" class="flex min-h-screen flex-col items-center justify-center gap-4 bg-paper p-6 text-center">
    <p role="alert" class="max-w-md text-sm text-danger">{{ cloudError || 'Unable to load your cloud records.' }}</p>
    <div class="flex gap-2">
      <button type="button" class="btn-secondary" @click="loadCloud(session.user.id)">Retry</button>
      <button type="button" class="btn-secondary" @click="signOut">Sign out</button>
    </div>
  </div>
  <div v-else class="flex min-h-screen flex-col pb-[calc(7rem+env(safe-area-inset-bottom))] lg:pb-0 lg:pl-60">
    <div class="mx-auto w-full max-w-7xl px-4 py-5 sm:px-7 sm:py-8 xl:px-10">
      <a href="#workspace" class="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-surface focus:p-3">Skip to content</a>
      <Header :view="view" @navigate="navigate" @add="openAdd" @batch="openBatch" @expense="newExpense" />
      <p v-if="cloudConfigured && cloudError" role="alert" class="mb-4 rounded-lg border border-danger bg-red-50 px-4 py-3 text-sm text-danger">
        {{ cloudError }}
        <button type="button" class="ml-2 font-semibold underline" @click="cloudStatus === 'conflict' ? reloadCloud() : retrySync()">
          {{ cloudStatus === 'conflict' ? 'Reload cloud copy' : 'Retry' }}
        </button>
      </p>
      <p v-if="storageWarning" role="alert" class="mb-4 rounded-lg border border-danger bg-red-50 px-4 py-3 text-sm text-danger">{{ storageWarning }}</p>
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
          <SettingsView class="page-view" v-show="view === 'settings'"
            :cloud-configured="cloudConfigured" :cloud-status="cloudStatus" :cloud-error="cloudError"
            :user-email="session && session.user.email" @sign-out="signOut" @retry-sync="retrySync"
            @reload-cloud="reloadCloud" />
        </div>
      </main>
    </div>
    <div aria-live="polite" class="pointer-events-none fixed inset-x-0 bottom-[calc(7.5rem+env(safe-area-inset-bottom))] lg:bottom-6 z-50 flex flex-col items-center gap-2 px-4">
      <p v-if="toast" class="max-w-full [overflow-wrap:anywhere] rounded bg-slate-800 px-4 py-3 text-sm text-white shadow-lg">{{ toast }}</p>
      <div v-if="undo" class="pointer-events-auto flex max-w-full items-center gap-4 rounded bg-slate-800 px-4 py-1 text-sm text-white shadow-lg">
        <p class="min-w-0 [overflow-wrap:anywhere] py-1">{{ undo.message }}</p>
        <button type="button" class="min-h-[44px] shrink-0 px-2 font-semibold underline" @click="undo.run()">Undo</button>
      </div>
    </div>

    <ExpensesView ref="expenses" />
    <ContributionForm :show="showForm" :contribution="current" @close="showForm = false" />
    <BatchForm :show="showBatch" :initial-category="activeFund" @close="showBatch = false" />
    <StudentHistoryModal :initial-category="studentCategory" @payment="addFunds" :show="!!selectedStudent" :student="selectedStudent" @close="selectedStudent = ''" />
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import Header from './components/Header.vue';
import CloudAuth from './components/CloudAuth.vue';
import CloudSetup from './components/CloudSetup.vue';
import DashboardView from './components/DashboardView.vue';
import RecordsView from './components/RecordsView.vue';
import StudentsView from './components/StudentsView.vue';
import ExpensesView from './components/ExpensesView.vue';
import FundsView from './components/FundsView.vue';
import ReportsView from './components/ReportsView.vue';
import SettingsView from './components/SettingsView.vue';
import ContributionForm from './components/ContributionForm.vue';
import BatchForm from './components/BatchForm.vue';
import StudentHistoryModal from './components/StudentHistoryModal.vue';
import { categories, data, restore, storageWarning, toast, undos } from './store';
import { today } from './utils/formatters';
import { parseBackup, BACKUP_APP } from './utils/ledger';
import { supabase, supabaseConfigIncomplete as supabaseConfigIsIncomplete, supabaseConfigured } from './supabase';

const view = ref('dashboard');
const cloudConfigured = supabaseConfigured;
const supabaseConfigIncomplete = supabaseConfigIsIncomplete;
const authReady = ref(!cloudConfigured);
const authBusy = ref(false);
const authError = ref('');
const authMessage = ref('');
const session = ref(null);
const cloudReady = ref(false);
const cloudSetupRequired = ref(false);
const setupBusy = ref(false);
const cloudStatus = ref(cloudConfigured ? 'loading' : 'local');
const cloudError = ref('');
const cloudRevision = ref(0);
const usingOfflineCache = ref(false);
const lastSyncedPayload = ref('');
const ownerKey = 'school-sinking-fund-cloud-owner';
const defaultCategories = ['Building Maintenance', 'Equipment', 'School Events'];
const syncTimer = ref(null);
let authSubscription;
let writing = false;
let queuedPayload = '';
let queuedUserId = '';

const currentPayload = () => ({
  app: BACKUP_APP,
  version: 1,
  contributions: data.contributions,
  categories: categories.value,
  students: data.students,
  targets: data.targets,
  expenses: data.expenses
});
const serializePayload = () => JSON.stringify(currentPayload());
const hasLocalData = computed(() =>
  data.contributions.length > 0 || data.expenses.length > 0 || data.students.length > 0 ||
  Object.keys(data.targets).length > 0 || data.categories.some((name) => !defaultCategories.includes(name))
);
const canImportLocal = computed(() => {
  const savedOwner = localStorage.getItem(ownerKey);
  return hasLocalData.value && (!savedOwner || savedOwner === session.value?.user.id);
});

const loadCloud = async (userId) => {
  if (!supabase || !userId) return;
  cloudReady.value = false;
  cloudSetupRequired.value = false;
  cloudStatus.value = 'loading';
  cloudError.value = '';
  const { data: row, error } = await supabase.from('fund_data')
    .select('payload, revision').eq('user_id', userId).maybeSingle();
  if (session.value?.user.id !== userId) return;
  if (error) {
    cloudStatus.value = 'error';
    if (localStorage.getItem(ownerKey) === userId) {
      cloudRevision.value = Number(localStorage.getItem(`school-fund-cloud-revision-${userId}`)) || 0;
      lastSyncedPayload.value = serializePayload();
      cloudReady.value = true;
      usingOfflineCache.value = true;
      cloudError.value = `Could not load cloud records: ${error.message} Using this account's browser copy; changes will sync when the connection is restored.`;
    } else {
      cloudError.value = `Could not load cloud records: ${error.message}`;
    }
    return;
  }
  if (!row) {
    cloudSetupRequired.value = true;
    cloudStatus.value = 'setup';
    return;
  }
  try {
    const parsed = parseBackup(JSON.stringify(row.payload));
    restore(parsed);
    cloudRevision.value = Number(row.revision);
    lastSyncedPayload.value = serializePayload();
    localStorage.setItem(ownerKey, userId);
    localStorage.setItem(`school-fund-cloud-revision-${userId}`, String(cloudRevision.value));
    usingOfflineCache.value = false;
    cloudReady.value = true;
    cloudStatus.value = 'synced';
  } catch (error) {
    cloudStatus.value = 'error';
    cloudError.value = `Cloud records could not be read: ${error.message}`;
  }
};

const initializeCloud = async (mode) => {
  if (!supabase || !session.value || setupBusy.value) return;
  setupBusy.value = true;
  cloudError.value = '';
  const userId = session.value.user.id;
  try {
    const importing = mode === 'import' && canImportLocal.value;
    const payload = importing
      ? currentPayload()
      : { app: BACKUP_APP, version: 1, contributions: [], categories: defaultCategories, students: [], targets: {}, expenses: [] };
    if (mode === 'empty' && hasLocalData.value) {
      const savedOwner = localStorage.getItem(ownerKey) || 'unassigned';
      localStorage.setItem(`school-fund-local-backup-${savedOwner}`, serializePayload());
    }
    const { data: row, error } = await supabase.from('fund_data')
      .insert({ user_id: userId, payload, revision: 1 })
      .select('revision').single();
    if (error) throw error;
    if (session.value?.user.id !== userId) return;
    if (!importing) restore(parseBackup(JSON.stringify(payload)));
    cloudRevision.value = Number(row.revision);
    lastSyncedPayload.value = serializePayload();
    localStorage.setItem(ownerKey, userId);
    localStorage.setItem(`school-fund-cloud-revision-${userId}`, String(cloudRevision.value));
    usingOfflineCache.value = false;
    cloudSetupRequired.value = false;
    cloudReady.value = true;
    cloudStatus.value = 'synced';
  } catch (error) {
    cloudError.value = `Could not create cloud records: ${error.message}`;
  } finally {
    setupBusy.value = false;
  }
};

const saveCloudPayload = async (payloadText) => {
  if (!supabase || !session.value || !cloudReady.value || writing) {
    queuedPayload = payloadText;
    queuedUserId = session.value?.user.id || '';
    return;
  }
  writing = true;
  cloudStatus.value = 'saving';
  const userId = session.value.user.id;
  const nextRevision = cloudRevision.value + 1;
  try {
    const { data: row, error } = await supabase.from('fund_data')
      .update({ payload: JSON.parse(payloadText), revision: nextRevision, updated_at: new Date().toISOString() })
      .eq('user_id', userId).eq('revision', cloudRevision.value)
      .select('revision').maybeSingle();
    if (session.value?.user.id !== userId) return;
    if (error) throw error;
    if (!row) {
      cloudStatus.value = 'conflict';
      cloudError.value = 'These records changed on another device. Reload the cloud copy before continuing to avoid overwriting those changes.';
      return;
    }
    cloudRevision.value = Number(row.revision);
    lastSyncedPayload.value = payloadText;
    localStorage.setItem(ownerKey, userId);
    localStorage.setItem(`school-fund-cloud-revision-${userId}`, String(cloudRevision.value));
    usingOfflineCache.value = false;
    cloudStatus.value = 'synced';
  } catch (error) {
    cloudStatus.value = 'error';
    cloudError.value = `Could not sync changes. They remain saved in this browser. ${error.message}`;
  } finally {
    writing = false;
    if (queuedPayload && queuedUserId === session.value?.user.id && cloudReady.value && cloudStatus.value !== 'conflict') {
      const next = queuedPayload;
      queuedPayload = '';
      queuedUserId = '';
      if (next !== lastSyncedPayload.value) scheduleSync(next);
    } else {
      queuedPayload = '';
      queuedUserId = '';
    }
  }
};

const scheduleSync = (payloadText) => {
  if (!cloudReady.value || payloadText === lastSyncedPayload.value || cloudStatus.value === 'conflict') return;
  cloudStatus.value = 'pending';
  clearTimeout(syncTimer.value);
  syncTimer.value = setTimeout(() => saveCloudPayload(payloadText), 500);
};
const retrySync = () => usingOfflineCache.value ? reloadCloud() : scheduleSync(serializePayload());
const reloadCloud = () => session.value && loadCloud(session.value.user.id);

watch(data, () => {
  if (cloudReady.value) scheduleSync(serializePayload());
}, { deep: true });

watch(() => session.value?.user.id, async (userId) => {
  cloudReady.value = false;
  cloudSetupRequired.value = false;
  cloudError.value = '';
  usingOfflineCache.value = false;
  clearTimeout(syncTimer.value);
  if (queuedUserId !== userId) {
    queuedPayload = '';
    queuedUserId = '';
  }
  if (userId) await loadCloud(userId);
  else cloudStatus.value = cloudConfigured ? 'signed-out' : 'local';
});

const authenticate = async ({ mode, email, password }) => {
  if (!supabase) return;
  authBusy.value = true;
  authError.value = '';
  authMessage.value = '';
  try {
    const result = mode === 'sign-up'
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });
    if (result.error) throw result.error;
    if (mode === 'sign-up' && !result.data.session) {
      authMessage.value = 'Account created. Check your email to confirm it, then sign in.';
    }
  } catch (error) {
    authError.value = error.message;
  } finally {
    authBusy.value = false;
  }
};
const signOut = async () => {
  if (!supabase) return;
  const { error } = await supabase.auth.signOut();
  if (error) cloudError.value = `Could not sign out: ${error.message}`;
};

onMounted(async () => {
  if (!supabase) return;
  const { data: authListener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
    session.value = nextSession;
  });
  authSubscription = authListener.subscription;
  const { data: authData, error } = await supabase.auth.getSession();
  if (error) authError.value = `Could not check sign-in status: ${error.message}`;
  if (!session.value) session.value = authData.session;
  authReady.value = true;
});
onBeforeUnmount(() => {
  clearTimeout(syncTimer.value);
  authSubscription?.unsubscribe();
});
const studentList = ref(null);
const studentCategory = ref('');
const expenses = ref(null);
const records = ref(null);
const reportFund = ref('');
const showReport = name => {
  navigate('reports');
  reportFund.value = name;
};
const navigate = (id) => {
  reportFund.value = '';
  if (id === 'expenses') {
    records.value.resetFilters('expense');
    id = 'records';
  }
  view.value = id;
  nextTick(() => document.getElementById('page-title')?.focus({ preventScroll: true }));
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
const undo = computed(() => undos.value.at(-1));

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
</script>
