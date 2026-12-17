<template>
  <section>
    <div class="flex flex-col items-center text-center">
      <div class="size-28 overflow-hidden rounded-full bg-paper shadow-lg ring-4 ring-surface">
        <img v-if="profileAvatar" :src="profileAvatar" alt="Current profile photo" class="size-full object-cover" />
        <CircleUserRound v-else class="size-full p-5 text-muted" aria-hidden="true" />
      </div>
      <p class="mt-4 max-w-full text-2xl font-bold tracking-tight [overflow-wrap:anywhere]">{{ profile.organization || 'Your organization' }}</p>
      <p class="max-w-full text-sm text-muted [overflow-wrap:anywhere]">{{ profile.section || profile.school || 'Add your class details below' }}</p>
      <button type="button" class="link !text-[#0066cc] dark-accent" :aria-expanded="choosing" @click="choosing = !choosing">{{ profileAvatar ? 'Change photo' : 'Add photo' }}</button>
    </div>

    <div v-if="choosing" class="grid grid-cols-3 gap-2">
      <button type="button" class="flex min-h-[72px] flex-col items-center justify-center gap-1.5 rounded-2xl bg-paper text-xs font-medium text-[#0066cc] dark-accent transition active:scale-95 motion-reduce:transform-none" :disabled="cameraBusy" @click="openCamera">
        <Camera class="size-6" />Camera
      </button>
      <button type="button" class="flex min-h-[72px] flex-col items-center justify-center gap-1.5 rounded-2xl bg-paper text-xs font-medium text-[#0066cc] dark-accent transition active:scale-95 motion-reduce:transform-none" @click="galleryInput.click()">
        <ImagePlus class="size-6" />Gallery
      </button>
      <button type="button" class="flex min-h-[72px] flex-col items-center justify-center gap-1.5 rounded-2xl bg-paper text-xs font-medium text-[#0066cc] dark-accent transition active:scale-95 motion-reduce:transform-none" @click="openSketch">
        <Pencil class="size-6" />Sketch
      </button>
    </div>
    <div v-if="choosing && profileAvatar" class="text-center">
      <button type="button" class="link !text-danger" @click="profileAvatar = ''">Remove photo</button>
    </div>
    <PhotoCropper v-if="pending" :src="pending" @done="usePhoto" @cancel="pending = ''" />
    <input ref="galleryInput" type="file" aria-label="Profile photo" accept="image/*" class="sr-only" @change="uploadGallery" />

    <div v-if="cameraOpen" class="mt-4">
      <video ref="video" autoplay playsinline muted class="aspect-square w-full rounded-xl bg-slate-950 object-cover"></video>
      <canvas ref="captureCanvas" class="hidden" width="512" height="512"></canvas>
      <div class="mt-2 flex gap-2">
        <button type="button" class="btn-primary flex-1" :disabled="cameraBusy" @click="capturePhoto">Take photo</button>
        <button type="button" class="btn-secondary" @click="closeCamera">Cancel</button>
      </div>
    </div>

    <div v-if="sketchOpen" class="mt-4">
      <canvas ref="sketchCanvas" width="512" height="512"
        class="w-full touch-none rounded-xl border border-line bg-white"
        @pointerdown="startSketch" @pointermove="drawSketch" @pointerup="stopSketch" @pointerleave="stopSketch"></canvas>
      <div class="mt-3 flex flex-wrap items-center gap-2">
        <button v-for="color in colors" :key="color" type="button"
          class="size-11 rounded-full border-4 border-surface ring-line"
          :class="brush === color ? 'ring-4' : 'ring-1'"
          :style="{ background: color }" :aria-label="`Use ${color}`" :aria-pressed="brush === color"
          @click="brush = color"></button>
        <button type="button" class="btn-secondary ml-auto" @click="drawCharacter">Add character</button>
        <button type="button" class="btn-secondary" @click="clearSketch">Clear</button>
        <button type="button" class="btn-primary" @click="saveSketch">Save avatar</button>
      </div>
    </div>

    <p v-if="avatarError" role="alert" class="mt-3 text-sm text-danger">{{ avatarError }}</p>
  </section>
</template>

<script setup>
import { nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { Camera, CircleUserRound, ImagePlus, Pencil } from 'lucide-vue-next';
import { profile, profileAvatar } from '../preferences';
import PhotoCropper from './PhotoCropper.vue';

const galleryInput = ref(null);
const video = ref(null);
const captureCanvas = ref(null);
const sketchCanvas = ref(null);
const cameraOpen = ref(false);
const sketchOpen = ref(false);
const cameraBusy = ref(false);
const avatarError = ref('');
const choosing = ref(false);
const pending = ref('');
const usePhoto = (photo) => {
  profileAvatar.value = photo;
  pending.value = '';
  choosing.value = false;
};
let unmounted = false;
let stream = null;

const openCamera = async () => {
  avatarError.value = '';
  pending.value = '';
  if (!navigator.mediaDevices?.getUserMedia) {
    avatarError.value = 'Camera access is not available in this browser. Choose a gallery photo instead.';
    return;
  }
  try {
    cameraBusy.value = true;
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
    if (unmounted) return closeCamera();
    cameraOpen.value = true;
    sketchOpen.value = false;
    await nextTick();
    video.value.srcObject = stream;
  } catch {
    avatarError.value = 'Camera permission was not granted. You can still use Gallery or Sketch.';
  } finally {
    cameraBusy.value = false;
  }
};
const closeCamera = () => {
  stream?.getTracks().forEach(track => track.stop());
  stream = null;
  cameraOpen.value = false;
};
const capturePhoto = () => {
  if (!video.value?.videoWidth) return;
  const canvas = captureCanvas.value;
  const context = canvas.getContext('2d');
  canvas.width = video.value.videoWidth;
  canvas.height = video.value.videoHeight;
  context.drawImage(video.value, 0, 0);
  pending.value = canvas.toDataURL('image/jpeg', 0.9);
  closeCamera();
};

const uploadGallery = (event) => {
  const file = event.target.files?.[0];
  event.target.value = '';
  if (!file) return;
  closeCamera();
  sketchOpen.value = false;
  avatarError.value = '';
  const image = new Image();
  const url = URL.createObjectURL(file);
  image.onload = () => { pending.value = url; };
  image.onerror = () => {
    URL.revokeObjectURL(url);
    avatarError.value = 'The selected image could not be read.';
  };
  image.src = url;
};
watch(pending, (_, old) => { if (old.startsWith('blob:')) URL.revokeObjectURL(old); });

const colors = ['#14213d', '#2563eb', '#059669', '#dc2626', '#f59e0b', '#a855f7'];
const brush = ref(colors[0]);
let drawing = false;
let previous = null;
const openSketch = async () => {
  cameraOpen.value && closeCamera();
  pending.value = '';
  sketchOpen.value = true;
  await nextTick();
  clearSketch();
  if (!profileAvatar.value) return;
  const image = new Image();
  image.onload = () => sketchCanvas.value?.getContext('2d').drawImage(image, 0, 0, 512, 512);
  image.src = profileAvatar.value;
};
const point = (event) => {
  const canvas = sketchCanvas.value;
  const rect = canvas.getBoundingClientRect();
  return { x: (event.clientX - rect.left) * (canvas.width / rect.width), y: (event.clientY - rect.top) * (canvas.height / rect.height) };
};
const startSketch = (event) => {
  drawing = true;
  previous = point(event);
  sketchCanvas.value.setPointerCapture?.(event.pointerId);
};
const drawSketch = (event) => {
  if (!drawing) return;
  const next = point(event);
  const context = sketchCanvas.value.getContext('2d');
  context.strokeStyle = brush.value;
  context.lineWidth = 14;
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.beginPath();
  context.moveTo(previous.x, previous.y);
  context.lineTo(next.x, next.y);
  context.stroke();
  previous = next;
};
const stopSketch = () => { drawing = false; previous = null; };
const clearSketch = () => {
  const canvas = sketchCanvas.value;
  canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
};
const drawCharacter = () => {
  if (!sketchCanvas.value) return;
  clearSketch();
  const context = sketchCanvas.value.getContext('2d');
  context.fillStyle = '#dbeafe';
  context.beginPath();
  context.arc(256, 256, 220, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = '#f3c7a5';
  context.beginPath();
  context.arc(256, 230, 120, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = '#14213d';
  context.beginPath();
  context.arc(256, 158, 124, Math.PI, Math.PI * 2);
  context.fill();
  context.beginPath();
  context.arc(256, 230, 122, Math.PI * 0.82, Math.PI * 0.18, true);
  context.fill();
  context.fillStyle = '#14213d';
  context.beginPath();
  context.arc(214, 220, 10, 0, Math.PI * 2);
  context.arc(298, 220, 10, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = '#a65f45';
  context.lineWidth = 8;
  context.beginPath();
  context.arc(256, 270, 42, 0.15 * Math.PI, 0.85 * Math.PI);
  context.stroke();
};
const saveSketch = () => {
  profileAvatar.value = sketchCanvas.value.toDataURL('image/png');
  avatarError.value = '';
};

onBeforeUnmount(() => { pending.value.startsWith('blob:') && URL.revokeObjectURL(pending.value); unmounted = true; closeCamera(); });
</script>
