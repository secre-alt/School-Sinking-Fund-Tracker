import { ref, watch, onMounted, onBeforeUnmount } from 'vue';
import { supabase } from './supabase';
import { data, restore, readLegacyBackup } from './store';
import { BACKUP_APP, parseBackup } from './utils/ledger';

const rememberedKey = 'school-fund-vault-code-v1';
const cachePrefix = 'school-fund-vault-cache-v1-';
const empty = () => ({
  app: BACKUP_APP, version: 1, contributions: [],
  categories: ['Building Maintenance', 'Equipment', 'School Events'],
  students: [], targets: {}, expenses: []
});
export const validCode = (code) => typeof code === 'string' && /^[0-9a-f]{64}$/.test(code);
const canonical = (value) => JSON.stringify({
  app: BACKUP_APP, version: 1, contributions: value.contributions,
  categories: value.categories, students: value.students, targets: value.targets, expenses: value.expenses
});
const serialize = () => canonical(data);
const fingerprint = async (code) => {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('');
};
const readCache = (key) => {
  try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; }
};

export function useVault() {
  const ready = ref(false);
  const busy = ref(false);
  const status = ref('locked');
  const error = ref('');
  const canImport = ref(false);
  let code = '', cacheKey = '', remember = false, revision = 0, synced = '';
  let timer, writing = false, initializing = false;
  const cache = () => {
    if (!remember || !cacheKey || !ready.value) return;
    try {
      localStorage.setItem(cacheKey, JSON.stringify({ payload: JSON.parse(serialize()), revision, dirty: serialize() !== synced }));
    } catch {
      error.value = 'Browser storage is unavailable. Keep this tab open until changes sync.';
    }
  };
  const save = async () => {
    if (!ready.value || writing || status.value === 'conflict') return;
    const payload = serialize();
    if (payload === synced) return;
    writing = true;
    status.value = 'saving';
    error.value = '';
    try {
      const { data: next, error: problem } = await supabase.rpc('fund_vault_write', {
        p_code: code, p_revision: revision, p_payload: JSON.parse(payload)
      });
      if (problem) throw problem;
      if (next == null) {
        status.value = 'conflict';
        error.value = 'Another device changed these records. Download a backup of your changes before reloading the cloud copy.';
      } else {
        revision = Number(next);
        synced = payload;
        status.value = 'synced';
      }
    } catch {
      status.value = 'error';
      error.value = 'Could not sync. Keep this tab open or remember this trusted device to retain the browser copy.';
    } finally {
      writing = false;
      cache();
      if (status.value === 'synced' && serialize() !== synced) schedule();
    }
  };
  const schedule = () => {
    if (!ready.value || initializing) return;
    cache();
    if (serialize() === synced || status.value === 'conflict') return;
    clearTimeout(timer);
    if (!writing) status.value = 'pending';
    timer = setTimeout(save, 500);
  };
  const unlock = async (input) => {
    if (!supabase || busy.value || ready.value) return;
    const candidate = input.code.trim().toLowerCase();
    error.value = '';
    if (!validCode(candidate)) {
      error.value = 'Enter the 64-character private access code.';
      return;
    }
    busy.value = true;
    try {
      const key = cachePrefix + await fingerprint(candidate);
      const saved = input.remember ? readCache(key) : null;
      let row, offline = false;
      try {
        const response = await supabase.rpc('fund_vault_read', { p_code: candidate });
        if (response.error) throw response.error;
        row = response.data;
      } catch (problem) {
        if (!saved?.payload || !Number.isSafeInteger(saved.revision)) throw problem;
        offline = true;
        row = { payload: saved.payload, revision: saved.revision };
      }
      if (!row) {
        error.value = 'That code was not found. Check it and try again.';
        return;
      }
      const cloudPayload = parseBackup(JSON.stringify(row.payload));
      const localPayload = saved?.dirty ? parseBackup(JSON.stringify(saved.payload)) : null;
      initializing = true;
      code = candidate;
      cacheKey = key;
      remember = input.remember;
      revision = localPayload ? Number(saved.revision) : Number(row.revision);
      restore(localPayload || cloudPayload);
      synced = canonical(cloudPayload);
      ready.value = true;
      status.value = localPayload && !offline && revision !== Number(row.revision) ? 'conflict' : offline ? 'offline' : 'synced';
      if (status.value === 'conflict') error.value = 'Another device changed these records. Back up your changes before reloading.';
      if (offline) error.value = 'Offline browser copy opened. Retry sync when connected.';
      try {
        if (remember) localStorage.setItem(rememberedKey, candidate);
        else localStorage.removeItem(rememberedKey);
      } catch { error.value = 'This browser could not remember the code.'; }
      canImport.value = !offline && !localPayload && !cloudPayload.contributions.length &&
        !cloudPayload.expenses.length && !cloudPayload.students.length &&
        !Object.keys(cloudPayload.targets).length && Boolean(readLegacyBackup());
      initializing = false;
      cache();
      if (localPayload && status.value === 'synced') schedule();
    } catch {
      error.value = 'Could not open the ledger. Check your connection and the code.';
    } finally {
      initializing = false;
      busy.value = false;
    }
  };
  const reload = async () => {
    if (!ready.value || writing) return;
    if (serialize() !== synced && !window.confirm('Replace local changes with the cloud copy? Download a backup first.')) return;
    try {
      const { data: row, error: problem } = await supabase.rpc('fund_vault_read', { p_code: code });
      if (problem || !row) throw problem || new Error('Unavailable');
      clearTimeout(timer);
      initializing = true;
      const parsed = parseBackup(JSON.stringify(row.payload));
      restore(parsed);
      revision = Number(row.revision);
      synced = serialize();
      status.value = 'synced';
      error.value = '';
      canImport.value = false;
      cache();
    } catch { error.value = 'Could not reload the cloud copy.'; }
    finally { initializing = false; }
  };
  const retry = async () => {
    if (status.value === 'conflict') return;
    if (status.value === 'offline' && serialize() === synced) return reload();
    await save();
  };
  const importLegacy = () => {
    const legacy = readLegacyBackup();
    if (!legacy || !canImport.value) return;
    if (!window.confirm('Import the old browser records into this shared ledger?')) return;
    restore(parseBackup(JSON.stringify(legacy)));
    canImport.value = false;
  };
  const lock = () => {
    if (writing) { error.value = 'Wait for the current save to finish.'; return; }
    if (serialize() !== synced && !window.confirm('Unsynced changes will be discarded on this device. Download a backup first. Lock anyway?')) return;
    clearTimeout(timer);
    try {
      localStorage.removeItem(rememberedKey);
      if (cacheKey) localStorage.removeItem(cacheKey);
    } catch { /* Storage may be disabled. */ }
    ready.value = false;
    initializing = true;
    restore(empty());
    initializing = false;
    code = ''; cacheKey = ''; remember = false; revision = 0; synced = '';
    canImport.value = false;
    status.value = 'locked';
    error.value = '';
  };
  const beforeUnload = (event) => {
    if (ready.value && serialize() !== synced) { event.preventDefault(); event.returnValue = ''; }
  };
  watch(data, schedule, { deep: true });
  const onOnline = () => {
    if (ready.value && status.value !== 'conflict') retry();
  };
  onMounted(() => {
    window.addEventListener('beforeunload', beforeUnload);
    window.addEventListener('online', onOnline);
    let saved;
    try { saved = localStorage.getItem(rememberedKey); } catch { return; }
    if (saved && supabase) unlock({ code: saved, remember: true });
  });
  onBeforeUnmount(() => {
    clearTimeout(timer);
    window.removeEventListener('beforeunload', beforeUnload);
    window.removeEventListener('online', onOnline);
  });
  return { ready, busy, status, error, canImport, unlock, retry, reload, lock, importLegacy };
}
