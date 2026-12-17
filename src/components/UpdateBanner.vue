<template>
  <Transition name="update">
    <div v-if="updateReady" class="pointer-events-none fixed inset-x-0 top-0 z-[60] flex justify-center px-3 pt-[calc(0.75rem+env(safe-area-inset-top))]">
      <Notice tone="info" class="pointer-events-auto w-full max-w-lg shadow-lg">
        <strong class="font-semibold">A new version is ready.</strong> Update to get the latest changes.
        <template #actions>
          <button type="button" class="link min-h-[44px] font-semibold" :disabled="busy" @click="update">{{ busy ? 'Updating…' : 'Update now' }}</button>
          <button type="button" class="link min-h-[44px]" :disabled="busy" @click="later">Not now</button>
        </template>
      </Notice>
    </div>
  </Transition>
</template>

<script setup>
import { ref } from 'vue';
import Notice from './Notice.vue';
import { applyUpdate, later, updateReady } from '../updates';

const busy = ref(false);
const update = () => { busy.value = true; applyUpdate(); };
</script>

<style scoped>
@media (prefers-reduced-motion: no-preference) {
  .update-enter-active, .update-leave-active { transition: transform 0.35s cubic-bezier(0.32, 0.72, 0, 1), opacity 0.25s; }
  .update-enter-from, .update-leave-to { transform: translateY(-1rem); opacity: 0; }
}
</style>
