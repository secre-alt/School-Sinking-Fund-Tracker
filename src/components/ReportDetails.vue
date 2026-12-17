<template>
  <div>
    <ProfileAvatar />
    <h2 v-if="!compact" class="panel-title mt-6" tabindex="-1">Report details</h2>
    <p v-if="!compact" class="mt-1 text-sm text-muted">Shown on printed reports. Saved on this device only.</p>
    <form ref="form" @submit.prevent>
      <fieldset v-for="group in groups" :key="group.title" class="mt-5">
        <legend class="mb-3 text-sm font-semibold text-muted">{{ group.title }}</legend>
        <div class="grid gap-4 sm:grid-cols-2">
          <div v-for="id in group.ids" :key="id" class="min-w-0">
            <div class="mb-1 flex items-center justify-between gap-2">
              <label class="text-sm font-medium" :for="'detail-' + id">{{ fields[id] }}</label>
              <span role="status" class="text-xs font-medium text-paid">{{ saved === id && !preferenceError ? 'Saved' : '' }}</span>
            </div>
            <input :id="'detail-' + id" v-model="profile[id]" class="field" maxlength="120" autocomplete="off"
              :placeholder="hints[id]" :autocapitalize="id === 'year' ? 'off' : 'words'"
              :enterkeyhint="id === last ? 'done' : 'next'"
              @focus="before = profile[id]" @blur="commit(id)" @keydown.enter.prevent="next($event.target)" />
            <button v-if="id === 'year' && profile.year !== academicYear" type="button" class="link mt-1 text-paid" @click="useYear">
              Use {{ academicYear }}
            </button>
          </div>
        </div>
      </fieldset>
    </form>
    <p v-if="preferenceError" role="alert" class="mt-2 text-sm text-danger">{{ preferenceError }}</p>
  </div>
</template>

<script setup>
import { onBeforeUnmount, ref } from 'vue';
import { profile, fields, preferenceError } from '../preferences';
import ProfileAvatar from './ProfileAvatar.vue';

const groups = [
  { title: 'School details', ids: ['school', 'organization', 'section', 'year'] },
  { title: 'Signatures', ids: ['treasurer', 'auditor'] }
];
const hints = {
  school: 'e.g. your school’s full name', organization: 'e.g. Supreme Student Council', section: 'e.g. BSIT 2-A',
  year: 'e.g. 2026–2027', treasurer: 'Full name', auditor: 'Full name'
};
const last = 'auditor';
defineProps({ compact: Boolean });

// The school year turns over in June.
const now = new Date();
const start = now.getMonth() >= 5 ? now.getFullYear() : now.getFullYear() - 1;
const academicYear = `${start}–${start + 1}`;

const form = ref(null);
const saved = ref('');
let before = '';
let timer;
const flash = (id) => {
  saved.value = id;
  clearTimeout(timer);
  timer = setTimeout(() => { saved.value = ''; }, 2500);
};
const commit = (id) => {
  profile[id] = profile[id].trim();
  if (profile[id] !== before) flash(id);
};
const useYear = () => {
  profile.year = academicYear;
  flash('year');
};
const next = (input) => {
  const inputs = [...form.value.querySelectorAll('input')];
  const following = inputs[inputs.indexOf(input) + 1];
  if (following) following.focus();
  else input.blur();
};
onBeforeUnmount(() => clearTimeout(timer));
</script>
