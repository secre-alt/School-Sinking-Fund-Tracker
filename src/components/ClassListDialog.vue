<template>
  <BaseDialog :show="show" title="Class list" @close="$emit('close')">
    <form class="mb-4" @submit.prevent="add">
      <label class="block">
        <span class="label">Add students, one name per line</span>
        <textarea v-model="draft" rows="4" class="field py-2" />
      </label>
      <button type="submit" class="btn-primary mt-2" :disabled="!draft.trim()">Add to list</button>
    </form>

    <p aria-live="polite" class="text-sm" :class="error ? 'text-danger' : 'text-muted'">{{ error || message }}</p>

    <ul class="divide-y divide-rule border-t border-ink">
      <li v-for="name in students" :key="name" class="py-1">
        <form v-if="editing === name" class="flex gap-2" @submit.prevent="rename(name)">
          <input v-model="newName" type="text" class="field" :aria-label="`New name for ${name}`" />
          <button type="submit" class="btn-secondary">Save</button>
          <button type="button" class="link" @click="editing = ''">Cancel</button>
        </form>
        <div v-else class="flex items-center justify-between gap-2">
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
import { ref, watch } from 'vue';
import BaseDialog from './BaseDialog.vue';
import { addStudents, data, removeStudent, renameStudent, students } from '../store';
import { nameKey } from '../utils/ledger';

const props = defineProps({ show: Boolean });
defineEmits(['close']);
const draft = ref('');
const editing = ref('');
const newName = ref('');
const error = ref('');
const message = ref('');

watch(() => props.show, () => { draft.value = ''; editing.value = ''; error.value = ''; message.value = ''; });

const hasPayments = (name) => data.contributions.some((c) => nameKey(c.studentName) === nameKey(name));
const add = () => {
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
