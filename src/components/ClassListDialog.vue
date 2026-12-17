<template>
  <BaseDialog wide bottom :show="show" title="Class list" @close="$emit('close')">
    <form class="mb-4" @submit.prevent="add">
      <label class="block">
        <span class="label">Add students, one name per line</span>
        <textarea v-model="draft" rows="4" class="field py-2" />
      </label>
      <button type="submit" class="btn-primary mt-2" :disabled="!draft.trim()">Add to list</button>
    </form>

    <p aria-live="polite" class="text-sm" :class="error ? 'text-danger' : 'text-muted'">{{ error || message }}</p>

    <input v-if="students.length" v-model="query" class="field my-3" type="search" aria-label="Search class list" placeholder="Search class list" />
    <p v-if="query && !matches.length" class="py-3 text-muted">No matching students.</p>
    <ul class="divide-y divide-rule border-t border-rule">
      <li v-for="name in matches" :key="name" class="py-1">
        <form v-if="editing === name" class="flex flex-wrap gap-2" @submit.prevent="rename(name)">
          <input v-model="newName" type="text" class="field sm:flex-1" :aria-label="`New name for ${name}`" />
          <button type="submit" class="btn-secondary">Save</button>
          <button type="button" class="link" @click="editing = ''">Cancel</button>
        </form>
        <div v-else class="flex flex-wrap items-center justify-between gap-2">
          <span class="min-w-0 break-words">{{ name }}</span>
          <span class="flex shrink-0 gap-3">
            <button type="button" class="link" :aria-label="`Rename ${name}`" @click="startRename(name)">Rename</button>
            <button v-if="!hasPayments(name)" type="button" class="link !text-danger" :aria-label="`Remove ${name}`" @click="removeStudent(name)">Remove</button>
          </span>
        </div>
      </li>
    </ul>
    <p class="mt-3 text-sm text-muted">Students with recorded payments can be renamed but not removed.</p>
  </BaseDialog>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import BaseDialog from './BaseDialog.vue';
import { addStudents, data, removeStudent, renameStudent, students } from '../store';
import { nameKey } from '../utils/ledger';

const props = defineProps({ show: Boolean });
defineEmits(['close']);
const query = ref('');
const matches = computed(() => students.value.filter(name => nameKey(name).includes(nameKey(query.value))));
const draft = ref('');
const editing = ref('');
const newName = ref('');
const error = ref('');
const message = ref('');

watch(() => props.show, () => { query.value = ''; draft.value = ''; editing.value = ''; error.value = ''; message.value = ''; });

const paidNames = computed(() => new Set(data.contributions.map(c => nameKey(c.studentName))));
const hasPayments = name => paidNames.value.has(nameKey(name));
const add = () => {
  query.value = '';
  const added = addStudents(draft.value.split('\n'));
  error.value = '';
  message.value = `Added ${added} ${added === 1 ? 'student' : 'students'}.`;
  draft.value = '';
};
const startRename = (name) => {
  editing.value = name;
  newName.value = name;
  error.value = '';
};
const rename = (name) => {
  error.value = renameStudent(name, newName.value);
  if (!error.value) editing.value = '';
};
</script>
