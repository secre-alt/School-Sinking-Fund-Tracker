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
          <div class="rounded-xl border border-rule bg-white p-3.5">
            <svg aria-hidden="true" width="150" height="150" viewBox="0 0 25 25" shape-rendering="crispEdges"><path fill="#14213d" d="M0 0h1v1h-1zM1 0h1v1h-1zM2 0h1v1h-1zM3 0h1v1h-1zM4 0h1v1h-1zM5 0h1v1h-1zM6 0h1v1h-1zM10 0h1v1h-1zM11 0h1v1h-1zM12 0h1v1h-1zM18 0h1v1h-1zM19 0h1v1h-1zM20 0h1v1h-1zM21 0h1v1h-1zM22 0h1v1h-1zM23 0h1v1h-1zM24 0h1v1h-1zM0 1h1v1h-1zM6 1h1v1h-1zM8 1h1v1h-1zM15 1h1v1h-1zM16 1h1v1h-1zM18 1h1v1h-1zM24 1h1v1h-1zM0 2h1v1h-1zM2 2h1v1h-1zM3 2h1v1h-1zM4 2h1v1h-1zM6 2h1v1h-1zM10 2h1v1h-1zM12 2h1v1h-1zM14 2h1v1h-1zM16 2h1v1h-1zM18 2h1v1h-1zM20 2h1v1h-1zM21 2h1v1h-1zM22 2h1v1h-1zM24 2h1v1h-1zM0 3h1v1h-1zM2 3h1v1h-1zM3 3h1v1h-1zM4 3h1v1h-1zM6 3h1v1h-1zM9 3h1v1h-1zM10 3h1v1h-1zM12 3h1v1h-1zM13 3h1v1h-1zM15 3h1v1h-1zM16 3h1v1h-1zM18 3h1v1h-1zM20 3h1v1h-1zM21 3h1v1h-1zM22 3h1v1h-1zM24 3h1v1h-1zM0 4h1v1h-1zM2 4h1v1h-1zM3 4h1v1h-1zM4 4h1v1h-1zM6 4h1v1h-1zM8 4h1v1h-1zM9 4h1v1h-1zM11 4h1v1h-1zM13 4h1v1h-1zM14 4h1v1h-1zM18 4h1v1h-1zM20 4h1v1h-1zM21 4h1v1h-1zM22 4h1v1h-1zM24 4h1v1h-1zM0 5h1v1h-1zM6 5h1v1h-1zM9 5h1v1h-1zM12 5h1v1h-1zM14 5h1v1h-1zM15 5h1v1h-1zM18 5h1v1h-1zM24 5h1v1h-1zM0 6h1v1h-1zM1 6h1v1h-1zM2 6h1v1h-1zM3 6h1v1h-1zM4 6h1v1h-1zM5 6h1v1h-1zM6 6h1v1h-1zM8 6h1v1h-1zM10 6h1v1h-1zM12 6h1v1h-1zM14 6h1v1h-1zM16 6h1v1h-1zM18 6h1v1h-1zM19 6h1v1h-1zM20 6h1v1h-1zM21 6h1v1h-1zM22 6h1v1h-1zM23 6h1v1h-1zM24 6h1v1h-1zM9 7h1v1h-1zM10 7h1v1h-1zM12 7h1v1h-1zM15 7h1v1h-1zM0 8h1v1h-1zM2 8h1v1h-1zM4 8h1v1h-1zM6 8h1v1h-1zM9 8h1v1h-1zM16 8h1v1h-1zM20 8h1v1h-1zM23 8h1v1h-1zM1 9h1v1h-1zM2 9h1v1h-1zM3 9h1v1h-1zM5 9h1v1h-1zM7 9h1v1h-1zM8 9h1v1h-1zM13 9h1v1h-1zM17 9h1v1h-1zM18 9h1v1h-1zM22 9h1v1h-1zM23 9h1v1h-1zM24 9h1v1h-1zM2 10h1v1h-1zM6 10h1v1h-1zM10 10h1v1h-1zM11 10h1v1h-1zM12 10h1v1h-1zM14 10h1v1h-1zM18 10h1v1h-1zM19 10h1v1h-1zM20 10h1v1h-1zM21 10h1v1h-1zM22 10h1v1h-1zM23 10h1v1h-1zM24 10h1v1h-1zM3 11h1v1h-1zM4 11h1v1h-1zM5 11h1v1h-1zM9 11h1v1h-1zM10 11h1v1h-1zM12 11h1v1h-1zM13 11h1v1h-1zM14 11h1v1h-1zM15 11h1v1h-1zM18 11h1v1h-1zM0 12h1v1h-1zM2 12h1v1h-1zM3 12h1v1h-1zM4 12h1v1h-1zM6 12h1v1h-1zM8 12h1v1h-1zM9 12h1v1h-1zM10 12h1v1h-1zM14 12h1v1h-1zM15 12h1v1h-1zM17 12h1v1h-1zM18 12h1v1h-1zM21 12h1v1h-1zM24 12h1v1h-1zM1 13h1v1h-1zM4 13h1v1h-1zM7 13h1v1h-1zM11 13h1v1h-1zM14 13h1v1h-1zM16 13h1v1h-1zM17 13h1v1h-1zM18 13h1v1h-1zM21 13h1v1h-1zM23 13h1v1h-1zM24 13h1v1h-1zM0 14h1v1h-1zM2 14h1v1h-1zM5 14h1v1h-1zM6 14h1v1h-1zM7 14h1v1h-1zM9 14h1v1h-1zM13 14h1v1h-1zM16 14h1v1h-1zM17 14h1v1h-1zM22 14h1v1h-1zM23 14h1v1h-1zM24 14h1v1h-1zM1 15h1v1h-1zM4 15h1v1h-1zM8 15h1v1h-1zM9 15h1v1h-1zM11 15h1v1h-1zM18 15h1v1h-1zM19 15h1v1h-1zM24 15h1v1h-1zM0 16h1v1h-1zM2 16h1v1h-1zM3 16h1v1h-1zM5 16h1v1h-1zM6 16h1v1h-1zM12 16h1v1h-1zM16 16h1v1h-1zM17 16h1v1h-1zM18 16h1v1h-1zM19 16h1v1h-1zM20 16h1v1h-1zM24 16h1v1h-1zM8 17h1v1h-1zM9 17h1v1h-1zM11 17h1v1h-1zM12 17h1v1h-1zM13 17h1v1h-1zM16 17h1v1h-1zM20 17h1v1h-1zM22 17h1v1h-1zM0 18h1v1h-1zM1 18h1v1h-1zM2 18h1v1h-1zM3 18h1v1h-1zM4 18h1v1h-1zM5 18h1v1h-1zM6 18h1v1h-1zM10 18h1v1h-1zM11 18h1v1h-1zM12 18h1v1h-1zM14 18h1v1h-1zM15 18h1v1h-1zM16 18h1v1h-1zM18 18h1v1h-1zM20 18h1v1h-1zM22 18h1v1h-1zM23 18h1v1h-1zM24 18h1v1h-1zM0 19h1v1h-1zM6 19h1v1h-1zM9 19h1v1h-1zM12 19h1v1h-1zM13 19h1v1h-1zM14 19h1v1h-1zM16 19h1v1h-1zM20 19h1v1h-1zM23 19h1v1h-1zM24 19h1v1h-1zM0 20h1v1h-1zM2 20h1v1h-1zM3 20h1v1h-1zM4 20h1v1h-1zM6 20h1v1h-1zM8 20h1v1h-1zM9 20h1v1h-1zM10 20h1v1h-1zM11 20h1v1h-1zM14 20h1v1h-1zM16 20h1v1h-1zM17 20h1v1h-1zM18 20h1v1h-1zM19 20h1v1h-1zM20 20h1v1h-1zM24 20h1v1h-1zM0 21h1v1h-1zM2 21h1v1h-1zM3 21h1v1h-1zM4 21h1v1h-1zM6 21h1v1h-1zM11 21h1v1h-1zM14 21h1v1h-1zM20 21h1v1h-1zM0 22h1v1h-1zM2 22h1v1h-1zM3 22h1v1h-1zM4 22h1v1h-1zM6 22h1v1h-1zM8 22h1v1h-1zM9 22h1v1h-1zM10 22h1v1h-1zM13 22h1v1h-1zM15 22h1v1h-1zM16 22h1v1h-1zM17 22h1v1h-1zM19 22h1v1h-1zM20 22h1v1h-1zM21 22h1v1h-1zM22 22h1v1h-1zM24 22h1v1h-1zM0 23h1v1h-1zM6 23h1v1h-1zM9 23h1v1h-1zM10 23h1v1h-1zM11 23h1v1h-1zM15 23h1v1h-1zM16 23h1v1h-1zM19 23h1v1h-1zM21 23h1v1h-1zM23 23h1v1h-1zM0 24h1v1h-1zM1 24h1v1h-1zM2 24h1v1h-1zM3 24h1v1h-1zM4 24h1v1h-1zM5 24h1v1h-1zM6 24h1v1h-1zM8 24h1v1h-1zM9 24h1v1h-1zM12 24h1v1h-1zM15 24h1v1h-1zM16 24h1v1h-1zM20 24h1v1h-1zM23 24h1v1h-1zM24 24h1v1h-1z" /></svg>
          </div>
          <p class="mt-4 font-semibold">Classroom recovery QR</p>
          <p class="mt-1 text-[13px] text-muted">Keep it private</p>
        </div>
        <figcaption class="mt-3 text-center text-xs text-muted">Example</figcaption>
      </figure>
    </div>

    <div class="body">
    <h1 ref="heading" tabindex="-1" class="headline font-semibold leading-tight outline-none">{{ slide.title }}</h1>
    <p class="copy leading-relaxed text-muted">{{ slide.text }}</p>

    <p v-if="error" role="alert" class="mb-4 text-sm text-danger">{{ error }}</p>

    <div class="flex min-h-16 items-center justify-between gap-4">
      <div role="img" :aria-label="`Step ${step + 1} of ${slides.length}`" class="flex gap-1.5">
        <span v-for="(_, index) in slides" :key="index" class="h-1.5 rounded-full" :class="index === step ? 'bar w-7' : 'w-2 bg-line'"></span>
      </div>
      <button v-if="step < last" type="button" class="btn-primary !h-16 !w-16 !rounded-full !p-0" aria-label="Next" @click="go(step + 1)">
        <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16M14 6l6 6-6 6" /></svg>
      </button>
      <!-- A classroom is already linked but couldn't be opened: retry before offering a new one. -->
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
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';

const props = defineProps({ busy: Boolean, error: String, hasLegacy: Boolean, canReopen: Boolean });
const emit = defineEmits(['create', 'reopen']);

const slides = [
  { title: 'Keep your class fund in one place', text: 'Record payments and expenses, and always know the cash on hand.' },
  { title: 'See who has paid', text: 'Set a target and spot who still owes at a glance.' },
  { title: 'Your way back in', text: 'Save the recovery QR to reopen your classroom on another device.' }
];
const last = slides.length - 1;
// Made-up figures that illustrate each screen; never the user's records.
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

// Go straight to the last step when there is something to act on there.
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

// Scale the example card to the space left over, so it fits any screen.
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
const createNew = () => {
  if (window.confirm('This browser will switch to a new, separate classroom. Continue only if you have the old recovery QR or no longer need those records.')) {
    start(props.hasLegacy);
  }
};
</script>

<style scoped>
.intro { display: flex; align-items: center; justify-content: center; min-height: 100vh; min-height: 100dvh; background: var(--surface, #fff); }

/* Phones and portrait screens: navigation, graphic, then text. */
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
.headline { font-family: 'Source Serif 4', Georgia, serif; font-size: clamp(1.625rem, 7.5vw, 2.125rem); line-height: 1.2; font-weight: 600; text-wrap: balance; outline: none; }
.copy { margin: .625rem 0 1.25rem; min-height: 3.25rem; }
.foot { min-height: 2.5rem; }

.card { @apply w-full rounded-2xl border border-rule bg-surface p-5 shadow-lg shadow-slate-900/5; }
.bar { background: var(--action, #14213d); }
.due { color: #92400e; }
:global([data-theme="dark"] .due) { color: #ffda8a; }

/* Tablets held upright. */
@media (min-width: 700px) and (orientation: portrait) {
  .shell { max-width: 38rem; row-gap: 1.5rem; }
  .headline { font-size: 2.75rem; }
  .copy { font-size: 1.125rem; }
}

/* Landscape phones, tablets, laptops and desktops: graphic beside the text. */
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

/* Short screens: tighten the text so the button stays in view. */
@media (max-height: 700px) {
  .shell { row-gap: .5rem; }
  .headline { font-size: 1.625rem; }
  .copy { margin: .375rem 0 .875rem; min-height: 0; font-size: .9375rem; }
}
@media (max-height: 480px) {
  .shell { padding-top: .25rem; padding-bottom: .25rem; }
  .headline { font-size: 1.375rem; }
  .copy { font-size: .875rem; }
  .foot { padding-top: .25rem; }
  .foot .link { min-height: 2rem; }
}

/* Large monitors: scale the whole screen up so it doesn't look lost. */
@media (min-width: 1800px) and (min-height: 950px) { .shell { zoom: 1.3; } }
@media (min-width: 2400px) and (min-height: 1250px) { .shell { zoom: 1.65; } }
</style>
