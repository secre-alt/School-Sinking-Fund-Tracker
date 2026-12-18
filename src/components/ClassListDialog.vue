<template>
  <BaseDialog wide bottom :show="show" title="Class list" @close="$emit('close')">
    <form class="flex items-end gap-2" @submit.prevent="add">
      <label class="block min-w-0 flex-1">
        <span class="label">Add a student</span>
        <textarea ref="field" v-model="draft" rows="1" enterkeyhint="done" class="field block max-h-40 resize-none py-[.7rem]"
          placeholder="Type a name, or paste a list" @input="grow" @keydown.enter.exact.prevent="add" />
      </label>
      <button type="submit" class="btn-primary h-12 shrink-0 gap-1.5 px-4" :disabled="!draft.trim()"><Plus class="size-4" aria-hidden="true" />Add</button>
    </form>
    <p class="mt-1 text-xs text-muted">Paste or press Shift + Enter to add several, one name per line.</p>

    <div aria-live="polite" class="mt-2 flex min-h-[1.5rem] items-center gap-2 text-sm" :class="error ? 'text-danger' : 'text-muted'">
      <span>{{ error || message }}</span>
      <button v-if="removed" type="button" class="link !min-h-[32px] font-semibold" @click="undo">Undo</button>
    </div>

    <div class="mb-1 mt-3 flex items-center justify-between gap-3">
      <h3 class="text-sm font-semibold">{{ students.length }} {{ students.length === 1 ? 'student' : 'students' }}</h3>
    </div>
    <input v-if="students.length > 6" v-model="query" class="field mb-2" type="search" aria-label="Search class list" placeholder="Search class list" />
    <p v-if="!students.length" class="py-6 text-center text-sm text-muted">No students yet. Add your first one above.</p>
    <p v-else-if="query && !matches.length" class="py-3 text-muted">No matching students.</p>
    <ul class="max-h-[42dvh] divide-y divide-rule overflow-y-auto overscroll-contain border-t border-rule">
      <li v-for="name in matches" :key="name" class="py-1">
        <form v-if="editing === name" class="flex flex-wrap gap-2 py-1" @submit.prevent="rename(name)">
          <input ref="renameField" v-model="newName" type="text" class="field min-w-0 flex-1" :aria-label="`New name for ${name}`" />
          <button type="submit" class="btn-primary">Save</button>
          <button type="button" class="btn-secondary" @click="editing = ''">Cancel</button>
        </form>
        <div v-else class="flex items-center justify-between gap-2">
          <span class="min-w-0 break-words">{{ name }}</span>
          <span class="flex shrink-0">
            <button type="button" class="icon-action" :aria-label="`Rename ${name}`" @click="startRename(name)"><Pencil class="size-[18px]" aria-hidden="true" /></button>
            <button v-if="!hasPayments(name)" type="button" class="icon-action !text-danger" :aria-label="`Remove ${name}`" @click="remove(name)"><Trash2 class="size-[18px]" aria-hidden="true" /></button>
          </span>
        </div>
      </li>
    </ul>
    <p v-if="students.length" class="mt-3 text-xs text-muted">Students with recorded payments can be renamed but not removed.</p>
  </BaseDialog>
</template>

<script setup>
import { computed, nextTick, ref, watch } from 'vue';
import { Pencil, Plus, Trash2 } from 'lucide-vue-next';
import BaseDialog from './BaseDialog.vue';
import { addStudents, data, removeStudent, renameStudent, restoreStudent, students } from '../store';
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
const removed = ref(null);
const field = ref(null);
const renameField = ref(null);

const grow = () => {
  const el = field.value;
  if (!el) return;
  el.style.height = 'auto';
  el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
};

watch(() => props.show, () => {
  query.value = ''; draft.value = ''; editing.value = ''; error.value = ''; message.value = ''; removed.value = null;
  nextTick(grow);
});

const paidNames = computed(() => new Set(data.contributions.map(c => nameKey(c.studentName))));
const hasPayments = name => paidNames.value.has(nameKey(name));
const add = () => {
  const lines = draft.value.split('\n').map(line => line.trim()).filter(Boolean);
  if (!lines.length) return;
  query.value = '';
  removed.value = null;
  const added = addStudents(lines);
  const skipped = lines.length - added;
  error.value = '';
  message.value = added === 1 && !skipped ? `Added ${lines[0]}.`
    : `Added ${added} ${added === 1 ? 'student' : 'students'}${skipped ? `, skipped ${skipped} already in the list` : ''}.`;
  draft.value = '';
  nextTick(() => { grow(); field.value?.focus(); });
};
const startRename = (name) => {
  editing.value = name;
  newName.value = name;
  error.value = '';
  removed.value = null;
  nextTick(() => { const el = renameField.value?.[0]; el?.focus(); el?.setSelectionRange(el.value.length, el.value.length); });
};
const rename = (name) => {
  error.value = renameStudent(name, newName.value);
  if (!error.value) { message.value = `Renamed to ${newName.value.trim()}.`; editing.value = ''; }
};
const remove = (name) => {
  const index = removeStudent(name);
  removed.value = { name, index };
  error.value = '';
  message.value = `Removed ${name}.`;
};
const undo = () => {
  if (!removed.value) return;
  restoreStudent(removed.value.name, removed.value.index);
  message.value = `Restored ${removed.value.name}.`;
  removed.value = null;
};
</script>
