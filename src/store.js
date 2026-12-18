import { supabaseConfigured } from './supabase';
import { computed, reactive, ref, watch } from 'vue';
import {
  BACKUP_APP, buildLedger, categorySummary, cleanName, nameKey, newId, sum, tidyCategories, tidyRecords, tidyTargets, uniqueNames
} from './utils/ledger';
import { today, peso } from './utils/formatters';

const DEFAULT_CATEGORIES = ['Building Maintenance', 'Equipment', 'School Events'];
// "contributions" and "fundCategories" are the keys earlier versions used; keep them.
const KEYS = {
  contributions: 'contributions',
  categories: 'fundCategories',
  students: 'students',
  targets: 'categoryTargets',
  expenses: 'expenses'
};

// Status messages and undo offers are separate, so a later save can't take an undo away.
export const toast = ref(null);
let toastTimer;
export const dismiss = () => {
  clearTimeout(toastTimer);
  toast.value = null;
};
// Errors stay until closed; confirmations leave on their own.
export const notify = (message, type = 'success') => {
  dismiss();
  toast.value = { message, type };
  if (type === 'success') toastTimer = setTimeout(dismiss, 3500);
};

export const undos = ref([]);
const offerUndo = (message, run) => {
  const offer = { message };
  const close = () => {
    clearTimeout(timer);
    undos.value = undos.value.filter((u) => u.message !== offer.message || u.run !== offer.run);
  };
  offer.run = () => { run(); close(); };
  const timer = setTimeout(close, 10000);
  undos.value = [...undos.value, offer];
};
// Call before anything that would make an old record inconsistent if it came back.
const clearUndos = () => { undos.value = []; };

export const storageWarning = ref('');

const keepCopy = (key, raw) => {
  localStorage.setItem(`${key}.unreadable`, raw);
  storageWarning.value = 'Some saved records could not be read. A copy was kept in this browser; restore a backup if records are missing.';
};

const read = (field) => {
  const key = KEYS[field];
  const fallback = field === 'categories' ? [...DEFAULT_CATEGORIES] : field === 'targets' ? {} : [];
  const raw = localStorage.getItem(key);
  if (raw === null) return fallback;
  let value;
  try {
    value = JSON.parse(raw);
  } catch { /* handled below */ }
  if (!value || typeof value !== 'object' || Array.isArray(value) !== Array.isArray(fallback)) {
    keepCopy(key, raw);
    return fallback;
  }
  if (field === 'categories') return tidyCategories(value);
  if (field === 'targets') return tidyTargets(value);
  if (field === 'students') return uniqueNames(value.filter((n) => typeof n === 'string'));
  const { items, damaged } = tidyRecords(value, field === 'contributions'
    ? { nameField: 'studentName', categoryField: 'fundCategory', fallbackName: 'Unnamed student', today: today() }
    : { nameField: 'description', categoryField: 'category', fallbackName: 'Expense', today: today() });
  if (damaged) keepCopy(key, raw);
  return items;
};

const emptyField = (field) => field === 'categories' ? [...DEFAULT_CATEGORIES] : field === 'targets' ? {} : [];
export const data = reactive(Object.fromEntries(Object.keys(KEYS).map((field) =>
  [field, supabaseConfigured ? emptyField(field) : read(field)]
)));

// Legacy browser records remain untouched until the user explicitly imports them.
export const readLegacyBackup = () => {
  if (localStorage.getItem('school-sinking-fund-cloud-owner')) return null;
  const fields = Object.fromEntries(Object.keys(KEYS).map((field) => [field, read(field)]));
  const hasRecords = fields.contributions.length || fields.students.length || fields.expenses.length ||
    Object.keys(fields.targets).length || fields.categories.some((name) => !DEFAULT_CATEGORIES.includes(name));
  return hasRecords ? { app: BACKUP_APP, version: 1, ...fields } : null;
};

Object.entries(KEYS).forEach(([field, key]) => {
  watch(() => data[field], (value) => {
    if (supabaseConfigured) return;
    try {
      const next = JSON.stringify(value);
      if (localStorage.getItem(key) !== next) localStorage.setItem(key, next);
    } catch {
      storageWarning.value = 'This browser could not save the last change. Download a backup now.';
    }
  }, { deep: true, flush: 'sync' });
});

// Another tab or the installed app saved something: take it, so this one can't overwrite it.
window.addEventListener('storage', (event) => {
  if (supabaseConfigured) return;
  const fields = Object.keys(KEYS).filter((field) => event.key === null || event.key === KEYS[field]);
  if (!fields.length) return;
  clearUndos();
  fields.forEach((field) => { data[field] = read(field); });
});

export const ledger = computed(() => buildLedger(data.contributions, data.students));
export const students = computed(() =>
  uniqueNames([...data.students, ...ledger.value.map((c) => c.studentName)]).sort((a, b) => a.localeCompare(b))
);
export const categories = computed(() => [...new Set([
  ...data.categories,
  ...data.contributions.map((c) => c.fundCategory),
  ...data.expenses.map((e) => e.category)
])]);
export const summary = computed(() => categorySummary(categories.value, ledger.value, data.expenses));
export const collected = computed(() => sum(data.contributions));
export const spent = computed(() => sum(data.expenses));
export const cashOnHand = computed(() => Math.round((collected.value - spent.value) * 100) / 100);

const removeWithUndo = (field, id, message) => {
  const index = data[field].findIndex((item) => item.id === id);
  if (index === -1) return;
  const [removed] = data[field].splice(index, 1);
  offerUndo(message, () => {
    if (!data[field].some((item) => item.id === removed.id)) data[field].splice(index, 0, removed);
  });
};

const upsert = (field, item) => {
  const index = data[field].findIndex((existing) => existing.id === item.id);
  if (index === -1) data[field].push({ ...item, id: newId() });
  else data[field][index] = item;
};

export const saveContribution = ({ totalPaid, ...entry }) => {
  const studentName = cleanName(entry.studentName);
  const before = ledger.value.find((c) => c.id === entry.id);
  // Changing only capitals or spacing is a spelling fix, so apply it to all of that student's records.
  if (before && before.studentName !== studentName && nameKey(before.studentName) === nameKey(studentName)) {
    renameStudent(before.studentName, studentName);
  }
  upsert('contributions', { ...entry, studentName });
  notify(entry.id ? `Changes saved for ${studentName}` : `${peso(entry.amount)} added for ${studentName}`);
};
export const addBatch = (names, { fundCategory, amount, date }) => {
  names.forEach((studentName) => data.contributions.push({ id: newId(), studentName, fundCategory, amount, date: date || today() }));
  notify(`${peso(amount)} added for ${names.length} ${names.length === 1 ? 'student' : 'students'}`);
};
export const deleteContribution = (entry) =>
  removeWithUndo('contributions', entry.id, `Deleted ${entry.studentName}'s contribution`);

export const saveExpense = (expense) => {
  upsert('expenses', expense);
  notify(expense.id ? `Changes saved for ${expense.description}` : `${peso(expense.amount)} expense recorded: ${expense.description}`);
};
export const deleteExpense = (expense) => removeWithUndo('expenses', expense.id, `Deleted "${expense.description}"`);

export const addStudents = (names) => {
  const before = data.students.length;
  data.students = uniqueNames([...data.students, ...names]);
  return data.students.length - before;
};
export const removeStudent = (name) => {
  const index = data.students.findIndex((n) => nameKey(n) === nameKey(name));
  data.students = data.students.filter((n) => nameKey(n) !== nameKey(name));
  return index;
};
// Puts a removed student back where they were, unless the name has been added again since.
export const restoreStudent = (name, index) => {
  if (data.students.some((n) => nameKey(n) === nameKey(name))) return;
  const next = [...data.students];
  next.splice(Math.min(index, next.length), 0, name);
  data.students = next;
};
export const renameStudent = (from, to) => {
  const next = cleanName(to);
  if (!next) return 'Enter a name.';
  if (nameKey(next) !== nameKey(from) && students.value.some((n) => nameKey(n) === nameKey(next))) {
    return 'Another student already has that name.';
  }
  clearUndos();
  data.students = data.students.map((n) => (nameKey(n) === nameKey(from) ? next : n));
  data.contributions.forEach((c) => { if (nameKey(c.studentName) === nameKey(from)) c.studentName = next; });
  return '';
};

const categoryTaken = (name, except) =>
  categories.value.some((c) => c !== except && c.toLocaleLowerCase() === name.toLocaleLowerCase());

export const addCategory = (name) => {
  const next = cleanName(name);
  if (!next) return 'Enter a category name.';
  if (categoryTaken(next)) return 'That category already exists.';
  data.categories.push(next);
  return '';
};
export const renameCategory = (from, to) => {
  const next = cleanName(to);
  if (!next) return 'Enter a category name.';
  if (categoryTaken(next, from)) return 'That category already exists.';
  if (next === from) return '';
  clearUndos();
  data.categories = categories.value.map((c) => (c === from ? next : c));
  data.contributions.forEach((c) => { if (c.fundCategory === from) c.fundCategory = next; });
  data.expenses.forEach((e) => { if (e.category === from) e.category = next; });
  if (from in data.targets) {
    data.targets[next] = data.targets[from];
    delete data.targets[from];
  }
  return '';
};
export const categoryInUse = (name) =>
  data.contributions.some((c) => c.fundCategory === name) || data.expenses.some((e) => e.category === name);
export const removeCategory = (name) => {
  if (categoryInUse(name)) return;
  clearUndos();
  data.categories = data.categories.filter((c) => c !== name);
  delete data.targets[name];
};
export const setTarget = (name, value) => {
  if (Number(value) > 0) data.targets[name] = Number(value);
  else delete data.targets[name];
};

export const backupJson = () => JSON.stringify({
  app: BACKUP_APP,
  version: 1,
  exportedAt: new Date().toISOString(),
  contributions: data.contributions,
  categories: categories.value,
  students: data.students,
  targets: data.targets,
  expenses: data.expenses
}, null, 2);

export const restore = (backup) => {
  clearUndos();
  Object.assign(data, backup);
  storageWarning.value = '';
};

