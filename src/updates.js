import { ref } from 'vue';
import { registerSW } from 'virtual:pwa-register';

// True once a newer version has been downloaded and is waiting to take over.
export const updateReady = ref(false);

const CHECK_EVERY = 30 * 60 * 1000;
let apply = async () => {};

export function watchForUpdates() {
  if (!('serviceWorker' in navigator)) return;
  apply = registerSW({
    immediate: true,
    onNeedRefresh() { updateReady.value = true; },
    onRegisteredSW(_url, registration) {
      if (!registration) return;
      const check = () => { if (navigator.onLine) registration.update().catch(() => {}); };
      setInterval(check, CHECK_EVERY);
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
      window.addEventListener('online', check);
    }
  });
}

// Activates the waiting version and reloads. Records are saved as they change, so nothing is lost.
export async function applyUpdate() {
  await apply(true);
  // A page the worker never controlled (first visit) gets no automatic reload, so make sure it happens.
  setTimeout(() => window.location.reload(), 1000);
}
export const later = () => { updateReady.value = false; };
