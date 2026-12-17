<template>
  <div ref="root" class="lg:space-y-10">
    <!-- Phones and tablets: a menu that opens one group at a time. -->
    <nav v-if="compact && !section" aria-label="Settings" class="-my-2 divide-y divide-rule">
      <button v-for="item in menu" :key="item.id" type="button" class="flex min-h-[4rem] w-full items-center gap-3 py-2 text-left"
        :data-section="item.id" @click="open(item.id)">
        <span class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-paper text-action"><component :is="item.icon" class="size-5" aria-hidden="true" /></span>
        <span class="min-w-0 flex-1">
          <span class="block font-semibold">{{ item.label }}</span>
          <span class="block text-sm text-muted">{{ item.hint }}</span>
        </span>
        <ChevronRight class="size-5 shrink-0 text-muted" aria-hidden="true" />
      </button>
    </nav>
    <button v-if="compact && section" type="button" class="link -ml-1 mb-2 gap-1" @click="back"><ChevronLeft class="size-4" />All settings</button>
    <section v-show="shows('cloud')" aria-labelledby="account-title">
      <h2 id="account-title" class="panel-title" tabindex="-1">Private cloud access</h2>
      <template v-if="cloudConfigured">
        <p class="mt-2 text-sm text-muted">No account is needed. Anyone with this classroom's private QR or code can view and edit its ledger.</p>
        <ClassroomQr v-if="accessCode" :url="accessQrUrl" />
        <p v-if="cloudStatus === 'synced'" role="status" class="mt-2 text-sm text-paid">All changes are synced.</p>
        <p v-else-if="cloudStatus === 'pending' || cloudStatus === 'saving'" role="status" class="mt-2 text-sm text-muted">Syncing changes…</p>
        <Notice v-if="cloudError" :tone="cloudStatus === 'error' ? 'error' : 'warning'" class="mt-3">{{ cloudError }}</Notice>
        <div class="mt-3 flex flex-wrap gap-2">
          <button v-if="cloudStatus === 'conflict'" type="button" class="btn-secondary" @click="$emit('reload-cloud')">Reload cloud copy</button>
          <button v-else-if="cloudStatus === 'error' || cloudStatus === 'offline'" type="button" class="btn-secondary" @click="$emit('retry-sync')">Retry sync</button>
          <button v-else-if="cloudStatus === 'synced'" type="button" class="btn-secondary" @click="$emit('reload-cloud')">Refresh from cloud</button>
          <button type="button" class="btn-secondary" @click="$emit('sign-out')">Lock records</button>
        </div>
      </template>
      <p v-else class="mt-2 text-sm text-muted">
        Local-only mode: records are saved in this browser. Add your Supabase project settings to enable private cloud sync.
      </p>
    </section>

    <section v-show="shows('appearance')">
      <h2 class="panel-title" tabindex="-1">Appearance</h2>
      <div class="mt-3 flex flex-wrap gap-2" role="group" aria-label="Theme">
        <button v-for="item in themes" :key="item.id" :aria-pressed="theme === item.id" class="gap-2"
          :class="theme === item.id ? 'btn-primary' : 'btn-secondary'" @click="theme = item.id">
          <component :is="item.icon" class="size-4" />{{ item.label }}
        </button>
      </div>
      <p v-if="preferenceError" role="alert" class="mt-2 text-sm text-danger">{{ preferenceError }}</p>
    </section>
    <section v-show="shows('details')">
      <ReportDetails />
    </section>
    <section v-show="shows('backup')" aria-labelledby="backup-title">
      <h2 id="backup-title" class="panel-title" tabindex="-1">Backup</h2>
      <p class="mt-2 text-sm text-muted">
        {{ cloudConfigured ? 'Records sync automatically to the classroom cloud ledger. Download a JSON backup for an additional copy.' : 'Records stay in this browser only. Keep a backup file somewhere safe, such as your email or Drive.' }}
      </p>
      <div class="mt-3 flex flex-wrap gap-2">
        <button type="button" class="btn-primary" @click="saveBackup">Download backup</button>
        <button type="button" class="btn-secondary" @click="fileInput.click()">Restore from backup</button>
        <button type="button" class="btn-secondary" @click="saveCsv">Export CSV for spreadsheets</button>
        <input ref="fileInput" type="file" accept=".json,application/json" class="sr-only" tabindex="-1" aria-label="Backup file" @change="readFile" />
      </div>
      <Notice v-if="fileError" class="mt-3">{{ fileError }}</Notice>
    </section>

    <section v-show="shows('about')">
      <h2 class="panel-title" tabindex="-1">About</h2>
      <p class="mt-1 text-sm text-muted">School Sinking Fund Tracker · v{{ version }} · {{ cloudConfigured ? 'Financial records are synced to a private classroom ledger.' : 'Financial records are stored locally.' }}</p>
      <button type="button" class="link mt-2 min-h-[44px] font-semibold" @click="openWhatsNew">What's new in v{{ version }}</button>
      <nav aria-label="Social media" class="mt-2 flex gap-2">
        <a v-for="social in socials" :key="social.label" :href="social.href" :aria-label="social.label" :title="social.label"
          target="_blank" rel="noopener noreferrer"
          class="flex size-11 items-center justify-center rounded-full border border-line text-muted transition-colors hover:border-action hover:bg-paper hover:text-action">
          <component :is="social.icon" class="size-5" aria-hidden="true" />
        </a>
      </nav>
      <p class="mt-4 text-xs text-muted">© {{ new Date().getFullYear() }} secre-alt. All rights reserved.</p>
    </section>
    <BaseDialog :show="!!pending" title="Replace all records?" @close="pending = null">
      <template v-if="pending">
        <p class="mb-3">The backup has {{ pending.contributions.length }} contributions, {{ pending.expenses.length }} expenses and {{ pending.students.length }} students on the class list.</p>
        <p class="mb-4 text-muted">It will replace the {{ data.contributions.length }} contributions and {{ data.expenses.length }} expenses now in this browser.</p>
        <button type="button" class="link mb-3" @click="saveBackup">Download current records first</button>
        <div class="flex justify-end gap-2">
          <button type="button" class="btn-secondary" autofocus @click="pending = null">Cancel</button>
          <button type="button" class="btn-danger" @click="confirmRestore">Replace records</button>
        </div>
      </template>
    </BaseDialog>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import BaseDialog from './BaseDialog.vue';
import ClassroomQr from './ClassroomQr.vue';
import Notice from './Notice.vue';
import ReportDetails from './ReportDetails.vue';
import { ChevronLeft, ChevronRight, Cloud, DatabaseBackup, Facebook, FileSignature, Github, Info, Instagram, Linkedin, Monitor, Moon, Sun } from 'lucide-vue-next';
import { currentVersion as version } from '../changelog';
import { openWhatsNew } from '../whatsNew';
import { theme, preferenceError } from '../preferences';
import { backupJson, data, ledger, notify, restore } from '../store';
import { today } from '../utils/formatters';
import { download } from '../utils/files';
import { parseBackup, toCsv } from '../utils/ledger';

const props = defineProps({
  active: Boolean,
  cloudConfigured: Boolean,
  cloudStatus: String,
  cloudError: String,
  accessCode: String,
  accessQrUrl: String
});
defineEmits(['sign-out', 'retry-sync', 'reload-cloud']);

const menu = computed(() => [
  { id: 'cloud', label: 'Cloud access', hint: props.cloudConfigured ? 'Recovery QR, sync and lock' : 'Saved in this browser only', icon: Cloud },
  { id: 'appearance', label: 'Appearance', hint: 'System, light or dark', icon: Sun },
  { id: 'details', label: 'Report details', hint: 'School, organization and signatures', icon: FileSignature },
  { id: 'backup', label: 'Backup', hint: 'Download, restore or export', icon: DatabaseBackup },
  { id: 'about', label: 'About', hint: 'Version and links', icon: Info }
]);
const media = window.matchMedia('(max-width: 1023px)');
const compact = ref(media.matches);
const section = ref('');
const root = ref(null);
const shows = (id) => !compact.value || section.value === id;
// Each opened group gets a history entry, so the phone's Back button returns to the menu.
const open = async (id) => {
  if (!compact.value) return;
  if (section.value !== id) window.history.pushState({ settings: id }, '');
  section.value = id;
  window.scrollTo(0, 0);
  await nextTick();
  [...root.value.querySelectorAll('section h2')].find((el) => el.offsetParent)?.focus({ preventScroll: true });
};
const back = () => {
  if (window.history.state?.settings) window.history.back();
  else section.value = '';
};
const onPop = () => { section.value = window.history.state?.settings || ''; };
const onResize = (event) => { compact.value = event.matches; };
window.addEventListener('popstate', onPop);
media.addEventListener('change', onResize);
onBeforeUnmount(() => {
  window.removeEventListener('popstate', onPop);
  media.removeEventListener('change', onResize);
});
watch(() => props.active, (active) => {
  if (!active && section.value) { back(); section.value = ''; }
});
defineExpose({ open });

const themes = [
  { id: 'system', label: 'System', icon: Monitor },
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon }
];
const socials = [
  { label: 'Facebook', href: 'https://facebook.com/rencruxx', icon: Facebook },
  { label: 'Instagram', href: 'https://www.instagram.com/secre_official', icon: Instagram },
  { label: 'GitHub', href: 'https://github.com/secre-alt', icon: Github },
  { label: 'LinkedIn', href: 'https://linkedin.com/in/eldren-dela-cruz-8a0858335', icon: Linkedin }
];
const fileInput = ref(null);
const fileError = ref('');
const pending = ref(null);

const saveBackup = () => download(`sinking-fund-backup-${today()}.json`, backupJson(), 'application/json');
// The leading byte-order mark makes Excel read ₱ and ñ correctly.
const saveCsv = () => download(`sinking-fund-${today()}.csv`, `\uFEFF${toCsv(ledger.value, data.expenses)}`, 'text/csv;charset=utf-8');

const readFile = async (event) => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  fileError.value = '';
  try {
    pending.value = parseBackup(await file.text());
  } catch (problem) {
    fileError.value = problem.message;
  }
};
const confirmRestore = () => {
  restore(pending.value);
  pending.value = null;
  notify('Backup restored');
};
</script>

