<template>
  <main class="intro flex min-h-screen w-full flex-col">
    <div class="shell">
      <div class="top flex h-11 items-center justify-between text-sm font-medium text-muted">
        <button v-if="step > 0" type="button" class="link !text-muted" @click="go(step - 1)">Back</button>
        <span v-else></span>
        <button v-if="step < last" type="button" class="link !text-muted" @click="go(last)">Skip</button>
      </div>

      <div ref="stage" class="stage relative overflow-hidden rounded-[2rem]">
        <figure ref="art" class="art" :style="{ transform: `translate(-50%, -50%) scale(${scale})` }">
          <div v-if="step === 0" class="card">
            <p class="text-[13px] text-muted">Cash on hand</p>
            <p class="money text-4xl font-semibold">₱4,250.00</p>
            <div v-for="fund in funds" :key="fund.name" class="mt-4 text-sm">
              <p class="flex justify-between gap-3"><span>{{ fund.name }}</span><span class="tabular-nums">{{ fund.amount }}</span></p>
              <div class="mt-2 h-1 bg-rule"><div class="bar h-1" :style="{ width: fund.width }"></div></div>
            </div>
          </div>
          <div v-else-if="step === 1" class="card">
            <p class="mb-2 flex items-baseline justify-between"><span class="font-semibold">Equipment</span><span class="text-[13px] text-muted">₱100 each</span></p>
            <ul>
              <li v-for="row in rows" :key="row.name" class="flex h-12 items-center justify-between gap-3 border-t border-rule text-sm">
                <span>{{ row.name }}</span><span class="font-semibold" :class="row.tone">{{ row.status }}</span>
              </li>
            </ul>
          </div>
          <div v-else class="card flex flex-col items-center text-center">
            <div class="grid size-36 place-items-center rounded-xl border border-rule bg-white">
              <QrCode class="size-24 text-navy" aria-hidden="true" />
            </div>
            <p class="mt-4 font-semibold">Classroom recovery QR</p>
            <p class="mt-1 text-[13px] text-muted">Keep it private</p>
          </div>
        </figure>
      </div>

      <div class="body">
        <h1 ref="heading" tabindex="-1" class="headline font-semibold leading-tight outline-none">{{ slide.title }}</h1>
        <p class="copy leading-relaxed text-muted">{{ slide.text }}</p>
        <Notice v-if="error" class="mb-4">{{ error }}</Notice>

        <div class="flex min-h-16 items-center justify-between gap-4">
          <div role="img" :aria-label="`Step ${step + 1} of ${slides.length}`" class="flex gap-1.5">
            <span v-for="(_, index) in slides" :key="index" class="h-1.5 rounded-full"
              :class="index === step ? 'bar w-7' : 'w-2 bg-line'"></span>
          </div>
          <button v-if="step < last" type="button" class="btn-primary !h-16 !w-16 !rounded-full !p-0" aria-label="Next" @click="go(step + 1)">
            <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16M14 6l6 6-6 6" /></svg>
          </button>
          <button v-else-if="canReopen" type="button" class="btn-primary !h-14 !rounded-full px-6" :disabled="busy" @click="$emit('reopen')">
            {{ busy ? 'Opening…' : 'Open my classroom' }}
          </button>
          <button v-else type="button" class="btn-primary !h-14 !rounded-full px-8 !text-base" :disabled="busy" @click="start(hasLegacy)">
            {{ busy ? 'Please wait…' : 'Get started' }}
          </button>
        </div>

        <div class="foot min-h-[2.5rem] pt-2 text-right text-[13px] text-muted">
          <template v-if="step === last">
            <template v-if="canReopen">
              <button type="button" class="link" :disabled="busy" @click="createNew">Set up a new classroom instead</button>
            </template>
            <template v-else-if="hasLegacy">
              <p>Records already in this browser will come with you.</p>
              <button type="button" class="link" :disabled="busy" @click="start(false)">Start with an empty classroom</button>
            </template>
            <p class="mt-1">Have a classroom? Scan its QR.</p>
          </template>
        </div>
      </div>
    </div>
  </main>
</template>

<script setup>
import Notice from './Notice.vue';
import { ask } from '../confirm';
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { QrCode } from 'lucide-vue-next';

const props = defineProps({ busy: Boolean, error: String, hasLegacy: Boolean, canReopen: Boolean });
const emit = defineEmits(['create', 'reopen']);
const slides = [
  { title: 'Keep your class fund in one place', text: 'Record payments and expenses, and always know the cash on hand.' },
  { title: 'See who has paid', text: 'Set a target and spot who still owes at a glance.' },
  { title: 'Your way back in', text: 'Save the recovery QR to reopen your classroom on another device.' }
];
const last = slides.length - 1;
const funds = [
  { name: 'Equipment', amount: '₱2,100.00', width: '70%' },
  { name: 'School Events', amount: '₱1,400.00', width: '46%' },
  { name: 'Building Maintenance', amount: '₱750.00', width: '25%' }
];
const rows = [
  { name: 'Angela Reyes', status: 'Paid', tone: 'text-paid' },
  { name: 'Juan Dela Cruz', status: 'Paid', tone: 'text-paid' },
  { name: 'Maria Santos', status: '₱50 due', tone: 'due' },
  { name: 'Mark Bautista', status: 'Unpaid', tone: 'text-danger' },
  { name: 'Paolo Garcia', status: 'Paid', tone: 'text-paid' }
];
const step = ref(props.error || props.canReopen ? last : 0);
const slide = computed(() => slides[step.value]);
const heading = ref(null);
const go = async (index) => {
  step.value = index;
  await nextTick();
  heading.value.focus({ preventScroll: true });
};
watch(() => props.error || props.canReopen, (needsAction) => {
  if (needsAction) step.value = last;
});
const stage = ref(null);
const art = ref(null);
const scale = ref(1);
const fit = () => {
  if (!stage.value || !art.value?.offsetHeight) return;
  const { clientWidth, clientHeight } = stage.value;
  scale.value = Math.min((clientWidth - 24) / art.value.offsetWidth, (clientHeight - 24) / art.value.offsetHeight, 1.4);
};
let observer;
onMounted(() => {
  observer = new ResizeObserver(fit);
  observer.observe(stage.value);
  observer.observe(art.value);
});
onBeforeUnmount(() => observer.disconnect());
const start = (importExisting) => emit('create', importExisting);
const createNew = async () => {
  if (await ask({ title: 'Set up a new classroom?', action: 'Set up new classroom', danger: true,
    message: 'This browser will switch to a separate classroom. Continue only if you have the old recovery QR or no longer need those records.' })) {
    start(props.hasLegacy);
  }
};
</script>

<style scoped>
.intro { align-items: center; justify-content: center; min-height: 100vh; min-height: 100dvh; background: var(--surface, #fff); }
.shell {
  display: grid;
  grid-template-areas: 'top' 'art' 'body';
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: auto minmax(9rem, 1fr) auto;
  row-gap: .75rem;
  width: 100%;
  max-width: 30rem;
  min-height: min(100vh, 58rem);
  min-height: min(100dvh, 58rem);
  padding: .75rem 1.5rem 1rem;
}
.top { grid-area: top; }
.stage { grid-area: art; background: #edf1f7; }
:global([data-theme="dark"] .stage) { background: var(--paper); }
.art { position: absolute; left: 50%; top: 50%; width: 20rem; }
.body { grid-area: body; min-width: 0; }
.headline { font-family: 'Source Serif 4', Georgia, serif; font-size: clamp(1.625rem, 7.5vw, 2.125rem); line-height: 1.2; font-weight: 600; text-wrap: balance; }
.copy { margin: .625rem 0 1.25rem; min-height: 3.25rem; }
.card { @apply w-full rounded-2xl border border-rule bg-surface p-5 shadow-lg shadow-slate-900/5; }
.bar { background: var(--action, #14213d); }
.due { color: #92400e; }
:global([data-theme="dark"] .due) { color: #ffda8a; }
@media (min-width: 700px) and (orientation: portrait) {
  .shell { max-width: 38rem; row-gap: 1.5rem; }
  .headline { font-size: 2.75rem; }
  .copy { font-size: 1.125rem; }
}
@media (orientation: landscape) and (min-width: 560px) {
  .shell {
    grid-template-areas: 'art top' 'art body';
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    grid-template-rows: auto minmax(0, 1fr);
    column-gap: clamp(1.5rem, 5vw, 4rem);
    max-width: 68rem;
    min-height: min(100vh, 40rem);
    min-height: min(100dvh, 40rem);
    padding: 1rem clamp(1rem, 4vw, 2.5rem);
  }
  .body { align-self: center; }
  .headline { font-size: clamp(1.5rem, 3.6vw, 2.75rem); }
}
</style>
