import { ref } from 'vue';
import { changelog, currentVersion } from './changelog';

const seenKey = 'sinkingFundSeenVersion';
const recordKeys = ['contributions', 'students', 'expenses', 'sinkingFundPreferences', 'school-fund-vault-code-v1'];

export const showWhatsNew = ref(false);
export const notes = ref(changelog);

const newer = (a, b) => {
  const [x, y] = [a, b].map(v => v.split('.').map(Number));
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
  return false;
};

const read = () => { try { return localStorage.getItem(seenKey); } catch { return currentVersion; } };
const write = () => { try { localStorage.setItem(seenKey, currentVersion); } catch { /* ignore */ } };

// People who already use the app see the notes once per version; brand-new installs do not.
export function checkWhatsNew() {
  const seen = read();
  if (seen === currentVersion) return;
  let existing = false;
  try { existing = recordKeys.some(key => localStorage.getItem(key) !== null); } catch { /* ignore */ }
  if (seen || existing) {
    // Only what changed since the version they last saw; people who never saw any notes get everything.
    notes.value = seen ? changelog.filter(entry => newer(entry.version, seen)) : changelog;
    showWhatsNew.value = true;
  }
  else write();
}
export const openWhatsNew = () => { notes.value = changelog; showWhatsNew.value = true; };
export const closeWhatsNew = () => { showWhatsNew.value = false; write(); };
