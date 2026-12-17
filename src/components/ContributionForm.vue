<template>
  <BaseDialog bottom :show="show" :title="form.id ? 'Edit contribution' : 'Add contribution'" @close="$emit('close')">
    <form class="space-y-4" @submit.prevent="save">
      <label class="block">
        <span class="label">Student name</span>
        <input ref="studentInput" v-model="form.studentName" type="text" class="field" list="known-students" autocomplete="off" required pattern=".*\S.*" autofocus />
        <datalist id="known-students">
          <option v-for="name in students" :key="name" :value="name" />
        </datalist>
      </label>

      <CategorySelect v-model="form.fundCategory" :missing="form.fundCategory ? '' : error" />
      <div>
        <label class="block">
          <span class="label">Amount (₱)</span>
          <input v-model="form.amount" type="number" inputmode="decimal" min="0.01" step="any" class="field tabular-nums" required />
        </label>
        <div class="mt-2 grid grid-cols-5 gap-1 sm:gap-2">
          <button v-for="value in [20, 50, 100, 200, 500]" :key="value" type="button" class="btn-secondary !px-1 tabular-nums" @click="form.amount = value">₱{{ value }}</button>
        </div>
      </div>


      <label class="block">
        <span class="label">Date</span>
        <input v-model="form.date" type="date" class="field" required />
      </label>

      <div v-if="form.studentName.trim() && form.fundCategory" class="receipt" role="status">
        <p>{{ form.id ? 'Other payments' : 'Already paid' }} <strong>{{ peso(preview.paid) }}</strong></p>
        <p v-if="target">{{ preview.remaining < 0 ? 'Above target' : 'Due after payment' }}
          <strong>{{ peso(Math.abs(preview.remaining)) }}</strong>
        </p>
        <button v-if="target && target > preview.paid" type="button" class="link text-paid" @click="form.amount = outstanding">
          Use outstanding amount · {{ peso(outstanding) }}
        </button>
      </div>
      <p v-if="saved" role="status" class="flex items-center gap-2 text-sm font-medium text-paid"><CircleCheck class="size-4 shrink-0" aria-hidden="true" />{{ saved }}</p>
      <div class="form-actions max-sm:grid max-sm:grid-cols-[auto_1fr]">
        <button type="button" class="btn-secondary" @click="$emit('close')">Cancel</button>
        <button type="submit" class="btn-primary">{{ form.id ? 'Save changes' : 'Add contribution' }}</button>
        <button v-if="!form.id" type="submit" value="another" class="btn-secondary max-sm:col-span-2">Save &amp; add another</button>
      </div>
    </form>
  </BaseDialog>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import { CircleCheck } from 'lucide-vue-next';
import BaseDialog from './BaseDialog.vue';
import CategorySelect from './CategorySelect.vue';
import { data, ledger, saveContribution, students, storageWarning } from '../store';
import { paymentPreview } from '../utils/transactions';
import { peso, today } from '../utils/formatters';

const props = defineProps({ show: Boolean, contribution: Object });
const emit = defineEmits(['close']);

const form = ref({});
const studentInput = ref(null);
const saved = ref('');
const target = computed(() => data.targets[form.value.fundCategory] || 0);
const preview = computed(() => paymentPreview(ledger.value, form.value, target.value));
const outstanding = computed(() => Math.round((target.value - preview.value.paid) * 100) / 100);
const error = ref('');

watch(() => props.show, (show) => {
  if (!show) return;
  saved.value = '';
  form.value = { id: null, studentName: '', fundCategory: '', date: today(), amount: '', ...props.contribution };
  error.value = '';
}, { immediate: true });

const save = (event) => {
  if (!form.value.fundCategory) {
    error.value = 'Choose or add a category.';
    return;
  }
  saveContribution({ ...form.value, amount: Number(form.value.amount) });
  if (!form.value.id && event.submitter?.value === 'another') {
    saved.value = storageWarning.value || ('Saved ' + peso(form.value.amount) + ' for ' + form.value.studentName);
    error.value = '';
    form.value = { ...form.value, studentName: '', amount: '' };
    studentInput.value.focus();
    return;
  }
  emit('close');
};
</script>
