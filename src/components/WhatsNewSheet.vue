<template>
  <BaseDialog :show="showWhatsNew" title="What's new" bottom @close="closeWhatsNew">
    <div class="max-h-[60dvh] space-y-6 overflow-y-auto pr-1">
      <section v-for="entry in changelog" :key="entry.version" :aria-label="`Version ${entry.version}`">
        <p class="text-xs font-semibold uppercase tracking-wide text-muted">Version {{ entry.version }} · {{ entry.date }}</p>
        <ul class="mt-2 space-y-3">
          <li v-for="item in entry.items" :key="item.title" class="flex gap-3">
            <Sparkles class="mt-0.5 size-5 shrink-0 text-action" aria-hidden="true" />
            <p class="text-sm"><strong class="font-semibold">{{ item.title }}.</strong> <span class="text-muted">{{ item.text }}</span></p>
          </li>
        </ul>
      </section>
    </div>
    <button type="button" class="btn-primary mt-5 w-full" @click="closeWhatsNew">Got it</button>
  </BaseDialog>
</template>

<script setup>
import { Sparkles } from 'lucide-vue-next';
import BaseDialog from './BaseDialog.vue';
import { changelog } from '../changelog';
import { closeWhatsNew, showWhatsNew } from '../whatsNew';
</script>
