import { ref } from 'vue';
import { currentVersion } from './changelog';

const seenKey = 'sinkingFundSeenVersion';
const recordKeys = ['contributions', 'students', 'expenses', 'sinkingFundPreferences', 'school-fund-vault-code-v1'];

export const showWhatsNew = ref(false);

const read = () => { try { return localStorage.getItem(seenKey); } catch { return currentVersion; } };
const write = () => { try { localStorage.setItem(seenKey, currentVersion); } catch { /* ignore */ } };

// People who already use the app see the notes once per version; brand-new installs do not.
export function checkWhatsNew() {
  const seen = read();
  if (seen === currentVersion) return;
  let existing = false;
  try { existing = recordKeys.some(key => localStorage.getItem(key) !== null); } catch { /* ignore */ }
  if (seen || existing) showWhatsNew.value = true;
  else write();
}
export const openWhatsNew = () => { showWhatsNew.value = true; };
export const closeWhatsNew = () => { showWhatsNew.value = false; write(); };
