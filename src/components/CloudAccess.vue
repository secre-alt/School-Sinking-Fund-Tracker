<template>
  <main class="setup flex min-h-screen items-center justify-center px-4 py-6 sm:py-10">
    <section class="w-full max-w-2xl">
      <div v-if="showProfile" class="rounded-2xl border border-rule bg-surface p-5 shadow-sm sm:p-8">
        <header>
          <p class="eyebrow">Classroom setup</p>
          <h1 class="headline">Set up your profile</h1>
          <p class="copy">Customize the details used in reports and records. You can change these anytime in Settings.</p>
        </header>

        <form class="mt-6 grid gap-4 sm:grid-cols-2" @submit.prevent="continueToClassroom">
          <label v-for="id in ids" :key="id" class="block" :class="{ 'sm:col-span-2': id === 'organization' }">
            <span class="label">{{ fields[id] }}</span>
            <input v-model="profile[id]" :id="'setup-' + id" :placeholder="hints[id]" class="field"
              maxlength="120" autocomplete="off" :enterkeyhint="id === 'auditor' ? 'done' : 'next'"
              :autocapitalize="id === 'year' ? 'off' : 'words'" />
          </label>

          <p v-if="preferenceError" role="alert" class="sm:col-span-2 text-sm text-danger">{{ preferenceError }}</p>
          <div class="mt-2 flex items-center justify-between gap-3 sm:col-span-2">
            <button type="button" class="link" @click="continueToClassroom(true)">Skip for now</button>
            <button type="submit" class="btn-primary min-w-36">Continue</button>
          </div>
        </form>
      </div>

      <div v-else class="rounded-2xl border border-rule bg-surface p-5 shadow-sm sm:p-8">
        <header>
          <p class="eyebrow">One classroom, all your records</p>
          <h1 class="headline">Open or create a classroom</h1>
          <p class="copy">Choose what should happen to this device's records.</p>
        </header>

        <p v-if="error" role="alert" class="mt-4 rounded-lg border border-danger bg-red-50 px-4 py-3 text-sm text-danger">{{ error }}</p>

        <div class="mt-6 space-y-3">
          <button v-if="canReopen" type="button" class="btn-primary w-full" :disabled="busy" @click="$emit('reopen')">
            {{ busy ? 'Opening…' : 'Open my classroom' }}
          </button>
          <button v-if="!canReopen" type="button" class="btn-primary w-full" :disabled="busy" @click="start(hasLegacy)">
            {{ busy ? 'Creating…' : hasLegacy ? 'Create and import browser records' : 'Create a classroom' }}
          </button>
          <button v-if="hasLegacy && !canReopen" type="button" class="btn-secondary w-full" :disabled="busy" @click="start(false)">
            Start with an empty classroom
          </button>
          <button v-if="canReopen" type="button" class="btn-secondary w-full" :disabled="busy" @click="createNew">
            Set up a new classroom
          </button>
        </div>

        <form class="mt-6 space-y-3 border-t border-rule pt-5" @submit.prevent="submitCode">
          <label class="block">
            <span class="label">Access code</span>
            <input v-model.trim="code" type="password" autocomplete="off" autocapitalize="none" spellcheck="false"
              placeholder="Paste the 64-character code" class="field" required minlength="64" maxlength="64" />
          </label>
          <label class="flex items-center gap-2 text-sm">
            <input v-model="remember" type="checkbox" />
            Remember on this device
          </label>
          <button type="submit" class="btn-secondary w-full" :disabled="busy">Open classroom</button>
        </form>

        <button type="button" class="link mt-5" @click="showProfile = true">Edit classroom profile</button>
      </div>
    </section>
  </main>
</template>

<script setup>
import { ref } from 'vue';
import { fields, profile, preferenceError } from '../preferences';

const props = defineProps({ busy: Boolean, error: String, hasLegacy: Boolean, canReopen: Boolean });
const emit = defineEmits(['create', 'reopen', 'unlock', 'profile-done']);

const profileKey = 'schoolFundProfileSetupComplete';
const ids = ['school', 'organization', 'section', 'year', 'treasurer', 'auditor'];
const hints = {
  school: 'e.g. Rizal High School',
  organization: 'e.g. Supreme Student Council',
  section: 'e.g. Grade 10 - Rizal',
  year: 'e.g. 2026–2027',
  treasurer: 'Full name',
  auditor: 'Full name'
};
const showProfile = ref(localStorage.getItem(profileKey) !== 'true');
const code = ref('');
const remember = ref(false);

const continueToClassroom = (skip = false) => {
  if (!skip) ids.forEach(id => { profile[id] = profile[id].trim(); });
  localStorage.setItem(profileKey, 'true');
  showProfile.value = false;
  emit('profile-done');
};
const submitCode = () => emit('unlock', { code: code.value, remember: remember.value });
const start = (importExisting) => emit('create', importExisting);
const createNew = () => {
  if (window.confirm('This browser will switch to a new, separate classroom. Continue only if you have the old recovery QR or no longer need those records.')) {
    start(props.hasLegacy);
  }
};
</script>

<style scoped>
.setup {
  background: var(--paper);
  background-image:
    radial-gradient(circle at 15% 15%, color-mix(in srgb, var(--action) 7%, transparent), transparent 22rem),
    radial-gradient(circle at 85% 85%, color-mix(in srgb, var(--action) 5%, transparent), transparent 20rem);
}
.eyebrow {
  margin-bottom: .5rem;
  color: var(--muted);
  font-size: .75rem;
  font-weight: 700;
  letter-spacing: .12em;
  text-transform: uppercase;
}
.headline {
  font-family: 'Source Serif 4', Georgia, serif;
  font-size: clamp(1.75rem, 6vw, 2.5rem);
  line-height: 1.12;
  font-weight: 600;
  text-wrap: balance;
}
.copy {
  margin-top: .625rem;
  max-width: 38rem;
  color: var(--muted);
  line-height: 1.6;
}
</style>
