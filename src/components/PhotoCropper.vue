<template>
  <div class="mt-4">
    <div class="relative mx-auto aspect-square w-full max-w-72 cursor-grab touch-none select-none overflow-hidden rounded-3xl bg-black"
      ref="stage" tabindex="0" role="application" aria-label="Move photo with drag or arrow keys"
      @pointerdown="down" @pointermove="move" @pointerup="up" @pointercancel="up" @keydown="key">
      <img ref="img" :src="src" alt="Photo being cropped" draggable="false" class="absolute max-w-none" :style="style" @load="load" />
      <div class="pointer-events-none absolute inset-0 rounded-full ring-1 ring-white/80 shadow-[0_0_0_999px_rgb(0_0_0/0.55)]"></div>
    </div>
    <label class="mt-3 flex min-h-[44px] items-center gap-3 text-sm text-muted">
      Zoom
      <input v-model.number="zoom" type="range" min="1" max="3" step="0.01" class="w-full accent-[#0066cc]" @input="clamp" />
    </label>
    <div class="mt-2 flex gap-3">
      <button type="button" class="btn-secondary min-h-[48px] flex-1 justify-center !rounded-full" @click="$emit('cancel')">Cancel</button>
      <button type="button" class="min-h-[48px] flex-1 rounded-full bg-[#0066cc] font-semibold text-white active:opacity-80" :disabled="!size.w" @click="done">Use photo</button>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue';

defineProps({ src: String });
const emit = defineEmits(['done', 'cancel']);
const stage = ref(null);
const img = ref(null);
const zoom = ref(1);
const size = reactive({ w: 0, h: 0 }); // image size in stage widths at zoom 1
const pos = reactive({ x: 0, y: 0 });
let last = null;

const style = computed(() => ({
  width: `${size.w * zoom.value * 100}%`, height: `${size.h * zoom.value * 100}%`,
  left: `${(0.5 - size.w * zoom.value / 2 + pos.x) * 100}%`,
  top: `${(0.5 - size.h * zoom.value / 2 + pos.y) * 100}%`
}));
const clamp = () => {
  for (const [axis, side] of [['x', 'w'], ['y', 'h']]) {
    const limit = (size[side] * zoom.value - 1) / 2;
    pos[axis] = Math.min(limit, Math.max(-limit, pos[axis]));
  }
};
const load = () => {
  const { naturalWidth: w, naturalHeight: h } = img.value;
  size.w = w / Math.min(w, h);
  size.h = h / Math.min(w, h);
  zoom.value = 1;
  pos.x = pos.y = 0;
};
const shift = (x, y) => { pos.x += x; pos.y += y; clamp(); };
const down = (e) => { last = e; stage.value.setPointerCapture(e.pointerId); };
const move = (e) => {
  if (!last) return;
  const width = stage.value.clientWidth;
  shift((e.clientX - last.clientX) / width, (e.clientY - last.clientY) / width);
  last = e;
};
const up = () => { last = null; };
const key = (e) => {
  const step = { ArrowLeft: [-0.02, 0], ArrowRight: [0.02, 0], ArrowUp: [0, -0.02], ArrowDown: [0, 0.02] }[e.key];
  if (!step) return;
  e.preventDefault();
  shift(...step);
};
const done = () => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const context = canvas.getContext('2d');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, 512, 512);
  const w = size.w * zoom.value;
  const h = size.h * zoom.value;
  context.drawImage(img.value, (0.5 - w / 2 + pos.x) * 512, (0.5 - h / 2 + pos.y) * 512, w * 512, h * 512);
  emit('done', canvas.toDataURL('image/jpeg', 0.85));
};
</script>
