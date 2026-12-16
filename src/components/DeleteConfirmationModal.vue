<template>
  <BaseDialog :show="!!contribution" title="Delete this contribution?" @close="$emit('close')">
    <p v-if="contribution" class="mb-6 text-muted">
      ₱{{ formatCurrency(contribution.amount) }} from <strong class="text-ink">{{ contribution.studentName }}</strong>
      on {{ formatDate(contribution.date) }}. This can't be undone.
    </p>
    <div class="flex justify-end gap-2">
      <button type="button" class="btn-secondary" autofocus @click="$emit('close')">Keep it</button>
      <button type="button" class="btn-danger" @click="$emit('confirm')">Delete</button>
    </div>
  </BaseDialog>
</template>

<script setup>
import BaseDialog from './BaseDialog.vue';
import { formatCurrency, formatDate } from '../utils/formatters';

defineProps({ contribution: Object });
defineEmits(['close', 'confirm']);
</script>
