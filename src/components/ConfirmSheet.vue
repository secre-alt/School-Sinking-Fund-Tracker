<template>
  <BaseDialog :show="!!question" :title="question?.title" bottom @close="answer(false)">
    <template v-if="question">
      <p class="mb-5 text-muted">{{ question.message }}</p>
      <div class="grid gap-2 sm:flex sm:flex-row-reverse">
        <button type="button" :class="question.danger ? 'btn-danger' : 'btn-primary'" @click="answer(true)">{{ question.action }}</button>
        <button type="button" class="btn-secondary" autofocus @click="answer(false)">Cancel</button>
      </div>
    </template>
  </BaseDialog>
</template>

<script setup>
import BaseDialog from './BaseDialog.vue';
import { answer, question } from '../confirm';
</script>
