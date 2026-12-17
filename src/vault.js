import { ref, watch, onMounted, onBeforeUnmount } from 'vue';
import { ask } from './confirm';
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
  const legacyAvailable = ref(Boolean(readLegacyBackup()));
  const accessCode = ref('');
  // Set when a saved or scanned classroom could not be reached, so it can be retried.
  const canReopen = ref(false);
  let pending = null;
  // A classroom from the recovery link or remembered on this device, to open on load.
  const startingCode = () => {
    const qrCode = new URLSearchParams(window.location.hash.slice(1)).get('vault');
    if (validCode(qrCode)) return qrCode;
    try { return localStorage.getItem(rememberedKey); } catch { return null; }
  };
  // Known before the first render, so the get started screens never flash on reload.
  const restoring = ref(Boolean(supabase && startingCode()));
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
      error.value = 'That recovery link is incomplete. Scan the recovery QR again.';
      return;
    }
    busy.value = true;
    canReopen.value = false;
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
        error.value = 'That recovery link did not match a classroom. Scan the recovery QR again.';
        return;
      }
      const cloudPayload = parseBackup(JSON.stringify(row.payload));
      const localPayload = saved?.dirty ? parseBackup(JSON.stringify(saved.payload)) : null;
      initializing = true;
      code = candidate;
      accessCode.value = candidate;
      cacheKey = key;
      remember = input.remember;
      revision = localPayload ? Number(saved.revision) : Number(row.revision);
      restore(localPayload || cloudPayload);
      synced = canonical(cloudPayload);
      ready.value = true;
      status.value = localPayload && !offline && revision !== Number(row.revision) ? 'conflict' : offline ? 'offline' : 'synced';
      if (status.value === 'conflict') error.value = 'Another device changed these records. Back up your changes before reloading.';
      if (offline) error.value = 'Offline browser copy opened. Retry sync when connected.';
      const linkCode = new URLSearchParams(window.location.hash.slice(1)).get('vault');
      if (linkCode === candidate) window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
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
      pending = input;
      canReopen.value = true;
      error.value = 'Could not open your classroom. Check your connection and try again.';
    } finally {
      initializing = false;
      busy.value = false;
    }
  };
  const create = async (importExisting = false) => {
    if (!supabase || busy.value || ready.value) return;
    if (!window.isSecureContext || !crypto?.getRandomValues) {
      error.value = 'Create a classroom code over HTTPS so it is generated securely.';
      return;
    }
    busy.value = true;
    error.value = '';
    canReopen.value = false;
    try {
      const legacy = importExisting ? readLegacyBackup() : null;
      if (importExisting && !legacy) throw new Error('No old browser records are available to import.');
      const payload = legacy ? parseBackup(JSON.stringify(legacy)) : empty();
      const bytes = crypto.getRandomValues(new Uint8Array(32));
      const candidate = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
      const { data: nextRevision, error: problem } = await supabase.rpc('fund_vault_create', {
        p_code: candidate, p_payload: payload
      });
      if (problem) throw problem;
      if (!Number.isSafeInteger(Number(nextRevision)) || Number(nextRevision) < 1) {
        throw new Error('The database did not return a valid revision.');
      }
      code = candidate;
      accessCode.value = candidate;
      cacheKey = cachePrefix + await fingerprint(candidate);
      remember = true;
      revision = Number(nextRevision);
      restore(payload);
      synced = canonical(payload);
      ready.value = true;
      status.value = 'synced';
      canImport.value = false;
      legacyAvailable.value = false;
      try {
        localStorage.setItem(rememberedKey, candidate);
      } catch {
        error.value = 'Classroom created, but this browser could not remember its code. Save the recovery QR now.';
      }
      cache();
    } catch (problem) {
      error.value = `Could not create a classroom code: ${problem.message}`;
    } finally {
      busy.value = false;
    }
  };
  const reopen = () => pending && unlock(pending);
  const reload = async () => {
    if (!ready.value || writing) return;
    if (serialize() !== synced && !await ask({ title: 'Reload cloud copy?', action: 'Replace my changes', danger: true,
      message: 'Changes on this device will be replaced. Download a backup first.' })) return;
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
  const importLegacy = async () => {
    const legacy = readLegacyBackup();
    if (!legacy || !canImport.value) return;
    if (!await ask({ title: 'Import old records?', action: 'Import records',
      message: 'The records saved in this browser will be added to this shared classroom.' })) return;
    restore(parseBackup(JSON.stringify(legacy)));
    canImport.value = false;
  };
  const lock = async () => {
    if (writing) { error.value = 'Wait for the current save to finish.'; return; }
    const unsynced = serialize() !== synced;
    if (!await ask({ title: 'Lock records?', action: 'Lock records', danger: unsynced, message: unsynced
      ? 'Unsynced changes will be discarded on this device. Download a backup first.'
      : 'You will need the recovery QR to open this classroom again. Make sure you have saved it.' })) return;
    if (writing || !ready.value) return;
    clearTimeout(timer);
    try {
      localStorage.removeItem(rememberedKey);
      if (cacheKey) localStorage.removeItem(cacheKey);
    } catch { /* Storage may be disabled. */ }
    ready.value = false;
    initializing = true;
    restore(empty());
    initializing = false;
    code = ''; accessCode.value = ''; cacheKey = ''; remember = false; revision = 0; synced = '';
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
    const saved = startingCode();
    if (saved && supabase) unlock({ code: saved, remember: true }).finally(() => { restoring.value = false; });
  });
  onBeforeUnmount(() => {
    clearTimeout(timer);
    window.removeEventListener('beforeunload', beforeUnload);
    window.removeEventListener('online', onOnline);
  });
  return { ready, restoring, busy, status, error, canImport, legacyAvailable, accessCode, canReopen, reopen, unlock, create, retry, reload, lock, importLegacy };
}
