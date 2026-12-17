<template>
  <aside class="sidebar-glass fixed inset-y-0 left-0 hidden w-60 flex-col overflow-y-auto border-r border-rule px-4 py-7 lg:flex">
    <div class="mb-10 flex items-center gap-3 px-2">
      <span class="rounded-xl bg-navy p-2.5 text-emerald-300"><Wallet /></span>
      <div class="font-semibold leading-5">Sinking Fund<br><span class="text-sm font-normal text-muted">Tracker</span></div>
    </div>
    <nav aria-label="Main">
      <p class="mb-3 px-3 text-xs font-semibold uppercase tracking-widest text-muted">Workspace</p>
      <button v-for="item in pages" :key="item.id" class="nav-item mb-1"
        :aria-current="view === item.id ? 'page' : undefined" @click="go(item.id)">
        <component :is="item.icon" />{{ item.label }}
      </button>
      <button class="nav-item" @click="sheet = 'About'"><Info />About</button>
    </nav>
    <div class="mt-auto pt-10">
      <button class="w-full rounded-xl bg-paper p-4 text-left text-sm hover:bg-slate-100" @click="go('settings')">
        <span class="flex items-center gap-2 font-semibold"><HardDrive class="size-4" />{{ supabaseConfigured ? 'Private cloud' : 'Browser storage' }}</span>
        <span class="mt-2 block text-muted">{{ supabaseConfigured ? 'Records sync with your private access code.' : 'Records stay on this device. Download a backup regularly.' }}</span>
      </button>
    </div>
  </aside>

  <nav v-show="!typing" aria-label="Mobile" class="mobile-nav lg:hidden">
    <div class="mobile-nav-pill">
      <!-- One highlight that glides to the current tab. -->
      <span aria-hidden="true" class="mobile-indicator" :style="{ transform: `translateX(${activeTab * 100}%)` }"><span></span></span>
      <button v-for="item in mobile" :key="item.id" class="mobile-tab"
        :class="item.id === 'add' && 'mobile-tab-action'"
        :aria-current="item.active ? 'page' : undefined" @click="item.sheet ? sheet = item.sheet : go(item.id)">
        <span v-if="item.id === 'add'" class="mobile-add-button"><Plus /><span class="sr-only">Quick actions</span></span>
        <template v-else><component :is="item.icon" />{{ item.label }}</template>
      </button>
    </div>
  </nav>

  <header class="mb-5 flex items-center justify-between gap-2 sm:mb-7">
    <div>
      <h1 id="page-title" tabindex="-1" class="text-2xl font-semibold tracking-tight sm:text-3xl">{{ pages.find(p => p.id === view).label }}</h1>
    </div>
    <div class="hidden gap-2 sm:flex">
      <button class="btn-secondary !size-11 overflow-hidden !rounded-full !px-0 ring-1 ring-line" aria-label="Open user profile" @click="sheet = 'Profile'">
        <img v-if="profileAvatar" :src="avatarSrc" alt="" class="size-full object-cover" />
        <CircleUserRound v-else class="size-4" />
      </button>
      <button class="btn-secondary gap-2" @click="$emit('batch')"><UsersRound class="size-4" />Batch entry</button>
      <button class="btn-primary gap-2" @click="$emit('add')"><Plus class="size-4" />Add contribution</button>
    </div>
    <button class="btn-secondary !w-12 overflow-hidden !rounded-full !px-0 ring-1 ring-line sm:hidden" aria-label="Open user profile" @click="sheet = 'Profile'">
      <img v-if="profileAvatar" :src="avatarSrc" alt="" class="size-full object-cover" />
      <CircleUserRound v-else class="size-4" />
    </button>
  </header>

  <BaseDialog :show="!!sheet" :title="sheet" bottom @close="sheet = ''">
    <template v-if="sheet === 'Profile'">
      <ReportDetails compact />
    </template>
    <template v-else-if="sheet === 'Quick actions'">
      <button class="nav-item" @click="action('add')"><Plus />Add contribution</button>
      <button class="nav-item" @click="action('expense')"><ArrowUpRight />Record expense</button>
      <button class="nav-item" @click="action('batch')"><UsersRound />Batch entry</button>
    </template>
    <template v-else-if="sheet === 'More'">
      <button class="nav-item" @click="go('expenses')"><Receipt />Expenses</button>
      <button v-for="item in pages.slice(3)" :key="item.id" class="nav-item" @click="go(item.id)">
        <component :is="item.icon" />{{ item.label }}
      </button>
      <button class="nav-item" @click="sheet = 'About'"><Info />About</button>
    </template>
    <p v-else class="text-muted">Track student contributions, payments and expenses. {{ supabaseConfigured ? 'Records sync using your private access code.' : 'Records are stored only in this browser.' }} Download a backup from Settings regularly.</p>
  </BaseDialog>
</template>

<script setup>
import { computed, nextTick, ref } from 'vue';
import { useKeyboardOpen } from '../keyboard';
import { ArrowUpRight, CircleUserRound, FileText, Layers, HardDrive, Info, LayoutDashboard, ListFilter, Menu, Plus, Receipt, Settings, UsersRound, Wallet } from 'lucide-vue-next';
import BaseDialog from './BaseDialog.vue';
import ReportDetails from './ReportDetails.vue';
import { supabaseConfigured } from '../supabase';
import { avatarSrc, profileAvatar } from '../preferences';

const props = defineProps({ view: String });
const emit = defineEmits(['navigate', 'add', 'batch', 'expense']);
const sheet = ref('');
const typing = useKeyboardOpen();
const pages = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'records', label: 'Transactions', icon: ListFilter },
  { id: 'students', label: 'Students', icon: UsersRound },
  { id: 'funds', label: 'Funds', icon: Layers },
  { id: 'reports', label: 'Reports', icon: FileText },
  { id: 'settings', label: 'Settings', icon: Settings }
];
const mobile = computed(() => [
  { ...pages[0], label: 'Home', active: props.view === 'dashboard' },
  { ...pages[1], label: 'Records', active: props.view === 'records' },
  { id: 'add', sheet: 'Quick actions' },
  { ...pages[2], active: props.view === 'students' },
  { id: 'more', sheet: 'More', label: 'More', icon: Menu, active: ['settings', 'reports', 'funds'].includes(props.view) }
]);
const activeTab = computed(() => mobile.value.findIndex((item) => item.active));
const go = (id) => {
  // A short tick on phones that support it, only when the page actually changes.
  if (window.matchMedia('(max-width: 1023px)').matches && id !== props.view) navigator.vibrate?.(8);
  sheet.value = '';
  emit('navigate', id);
};
const action = async (name) => {
  sheet.value = '';
  await nextTick();
  emit(name);
};
</script>

