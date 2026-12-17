<template>
  <!-- Native <dialog> provides the focus trap, Esc to close and focus restore. -->
  <dialog
    ref="dialog"
    :aria-label="title"
    class="m-auto bg-surface max-h-[90dvh] w-[calc(100%-1.5rem)] rounded-2xl border border-line p-0 text-ink shadow-xl backdrop:bg-slate-900/50"
    :class="[wide ? 'max-w-2xl' : 'max-w-md', bottom && 'sheet max-lg:mb-0 max-lg:w-full max-lg:rounded-t-2xl max-lg:pb-[env(safe-area-inset-bottom)]']"
    @cancel.prevent="$emit('close')"
    @click.self="$emit('close')"
  >
    <div v-if="show" class="p-5 sm:p-6">
      <div class="mb-4 flex items-start justify-between gap-3">
        <h2 class="min-w-0 [overflow-wrap:anywhere] pt-1 text-lg font-semibold">{{ title }}</h2>
        <button type="button" class="sheet-close inline-flex h-11 w-11 shrink-0 items-center justify-center rounded text-muted hover:bg-paper" aria-label="Close" @click="$emit('close')">
          <X class="h-5 w-5" />
        </button>
      </div>
      <slot />
    </div>
  </dialog>
</template>

<script setup>
import { onMounted, ref, watch } from 'vue';
import { X } from 'lucide-vue-next';

const props = defineProps({ show: Boolean, title: String, wide: Boolean, bottom: Boolean });
defineEmits(['close']);
const dialog = ref(null);

const sync = () => {
  if (props.show && !dialog.value.open) dialog.value.showModal();
  if (!props.show && dialog.value.open) dialog.value.close();
};
onMounted(sync);
watch(() => props.show, sync, { flush: 'post' });
</script>
