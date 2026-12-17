<template>
  <div>
    <ProfileAvatar />
    <h2 v-if="!compact" class="panel-title mt-6" tabindex="-1">Report details</h2>
    <form ref="form" @submit.prevent>
      <fieldset v-for="group in groups" :key="group.title" class="mt-5">
        <legend class="mb-2 px-4 text-sm font-semibold text-muted">{{ group.title }}</legend>
        <div class="divide-y divide-line overflow-hidden rounded-2xl bg-paper">
          <div v-for="id in group.ids" :key="id" class="px-4">
            <div class="flex min-h-[48px] items-center gap-3">
              <label class="w-28 shrink-0 text-sm font-medium" :for="'detail-' + id">{{ fields[id] }}</label>
              <input :id="'detail-' + id" v-model="profile[id]" class="min-h-[44px] w-full min-w-0 bg-transparent text-base focus-visible:outline focus-visible:outline-2" maxlength="120" autocomplete="off"
                :placeholder="hints[id]" :autocapitalize="id === 'year' ? 'off' : 'words'"
                :enterkeyhint="id === last ? 'done' : 'next'"
                @focus="before = profile[id]" @blur="commit(id)" @keydown.enter.prevent="next($event.target)" />
              <span role="status" class="text-xs font-medium text-paid">{{ saved === id && !preferenceError ? 'Saved' : '' }}</span>
            </div>
            <button v-if="id === 'year' && profile.year !== academicYear" type="button" class="link !text-[#0066cc] dark-accent" @click="useYear">Use {{ academicYear }}</button>
          </div>
        </div>
      </fieldset>
      <p class="mt-2 px-4 text-sm text-muted">Shown on printed reports. Saved on this device only.</p>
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
  school: 'Full school name', organization: 'Student council', section: 'BSIT 2-A',
  year: 'School year', treasurer: 'Full name', auditor: 'Full name'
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
