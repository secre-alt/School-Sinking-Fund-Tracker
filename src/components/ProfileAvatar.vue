<template>
  <section>
    <div class="flex items-center gap-4">
      <div class="size-20 shrink-0 overflow-hidden rounded-full border border-line bg-paper">
        <img v-if="profileAvatar" :src="profileAvatar" alt="Current profile avatar" class="size-full object-cover" />
        <CircleUserRound v-else class="size-full p-5 text-muted" aria-hidden="true" />
      </div>
      <div class="min-w-0">
        <p class="font-semibold">Profile avatar</p>
        <p class="mt-1 text-sm text-muted">Photo, camera or a 2D sketch.</p>
      </div>
    </div>

    <div class="mt-4 grid grid-cols-3 gap-2">
      <button type="button" class="btn-secondary justify-center px-2" :disabled="cameraBusy" @click="openCamera">
        <Camera class="size-4" />Camera
      </button>
      <button type="button" class="btn-secondary justify-center px-2" @click="galleryInput.click()">
        <ImagePlus class="size-4" />Gallery
      </button>
      <button type="button" class="btn-secondary justify-center px-2" @click="openSketch">
        <Pencil class="size-4" />Sketch
      </button>
    </div>
    <input ref="galleryInput" type="file" accept="image/*" class="sr-only" @change="uploadGallery" />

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
          class="size-8 rounded-full border-2 border-surface ring-1 ring-line"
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
import { nextTick, onBeforeUnmount, ref } from 'vue';
import { Camera, CircleUserRound, ImagePlus, Pencil } from 'lucide-vue-next';
import { profileAvatar } from '../preferences';

const galleryInput = ref(null);
const video = ref(null);
const captureCanvas = ref(null);
const sketchCanvas = ref(null);
const cameraOpen = ref(false);
const sketchOpen = ref(false);
const cameraBusy = ref(false);
const avatarError = ref('');
let stream = null;

const openCamera = async () => {
  avatarError.value = '';
  if (!navigator.mediaDevices?.getUserMedia) {
    avatarError.value = 'Camera access is not available in this browser. Choose a gallery photo instead.';
    return;
  }
  try {
    cameraBusy.value = true;
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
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
  const size = Math.min(video.value.videoWidth, video.value.videoHeight);
  const sx = (video.value.videoWidth - size) / 2;
  const sy = (video.value.videoHeight - size) / 2;
  context.drawImage(video.value, sx, sy, size, size, 0, 0, 512, 512);
  profileAvatar.value = canvas.toDataURL('image/jpeg', 0.82);
  closeCamera();
};

const resizeImage = (file) => new Promise((resolve, reject) => {
  const url = URL.createObjectURL(file);
  const image = new Image();
  image.onload = () => {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext('2d');
    const scale = Math.max(size / image.width, size / image.height);
    const width = image.width * scale;
    const height = image.height * scale;
    context.drawImage(image, (size - width) / 2, (size - height) / 2, width, height);
    URL.revokeObjectURL(url);
    resolve(canvas.toDataURL('image/jpeg', 0.82));
  };
  image.onerror = () => {
    URL.revokeObjectURL(url);
    reject(new Error('The selected image could not be read.'));
  };
  image.src = url;
});
const uploadGallery = async (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    profileAvatar.value = await resizeImage(file);
    avatarError.value = '';
  } catch (error) {
    avatarError.value = error.message;
  } finally {
    event.target.value = '';
  }
};

const colors = ['#14213d', '#2563eb', '#059669', '#dc2626', '#f59e0b', '#a855f7'];
const brush = ref(colors[0]);
let drawing = false;
let previous = null;
const openSketch = async () => {
  cameraOpen.value && closeCamera();
  sketchOpen.value = true;
  await nextTick();
  drawCharacter();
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

onBeforeUnmount(closeCamera);
</script>
