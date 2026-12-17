<template>
  <section>
    <div class="flex flex-col items-center text-center">
      <div class="size-28 overflow-hidden rounded-full bg-paper shadow-lg ring-4 ring-surface">
        <img v-if="profileAvatar" :src="avatarSrc" alt="Current profile photo" class="size-full object-cover" />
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
      <button type="button" class="flex min-h-[72px] flex-col items-center justify-center gap-1.5 rounded-2xl bg-paper text-xs font-medium text-[#0066cc] dark-accent transition active:scale-95 motion-reduce:transform-none" @click="openCharacters">
        <Smile class="size-6" />Characters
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

    <div v-if="charactersOpen" class="mt-4">
      <p class="mb-2 text-sm font-semibold">Pick a character</p>
      <div class="grid grid-cols-4 gap-3">
        <button v-for="character in characters" :key="character.name" type="button"
          class="flex flex-col items-center gap-1 rounded-2xl p-1.5 text-xs font-medium transition active:scale-95 motion-reduce:transform-none"
          :class="profileAvatar === character.url ? 'bg-paper ring-2 ring-[#0066cc]' : 'hover:bg-paper'"
          :aria-pressed="profileAvatar === character.url" @click="pickCharacter(character)">
          <img :src="stillSrc(character.url)" alt="" class="aspect-square w-full rounded-full" />
          {{ character.name }}
        </button>
      </div>
    </div>

    <p v-if="avatarError" role="alert" class="mt-3 text-sm text-danger">{{ avatarError }}</p>
  </section>
</template>

<script setup>
import { nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { Camera, CircleUserRound, ImagePlus, Smile } from 'lucide-vue-next';
import { avatarSrc, profile, profileAvatar, stillSrc } from '../preferences';
import { characters } from '../characters';
import PhotoCropper from './PhotoCropper.vue';

const galleryInput = ref(null);
const video = ref(null);
const captureCanvas = ref(null);
const cameraOpen = ref(false);
const charactersOpen = ref(false);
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
    charactersOpen.value = false;
    await nextTick();
    video.value.srcObject = stream;
  } catch {
    avatarError.value = 'Camera permission was not granted. You can still use Gallery or Characters.';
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
  charactersOpen.value = false;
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

const openCharacters = () => {
  cameraOpen.value && closeCamera();
  pending.value = '';
  avatarError.value = '';
  charactersOpen.value = !charactersOpen.value;
};
const pickCharacter = (character) => {
  profileAvatar.value = character.url;
  charactersOpen.value = false;
  choosing.value = false;
};

onBeforeUnmount(() => { pending.value.startsWith('blob:') && URL.revokeObjectURL(pending.value); unmounted = true; closeCamera(); });
</script>
