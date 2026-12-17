<template>
  <div class="mt-4 flex flex-wrap items-center gap-4 rounded-xl border border-rule bg-paper p-4">
    <img v-if="qrCode" :src="qrCode" alt="QR code for this classroom's private cloud records" class="h-36 w-36 rounded-lg bg-white p-2" />
    <div class="min-w-0 flex-1">
      <p class="text-sm font-medium">Classroom recovery QR</p>
      <p class="mt-1 text-sm text-muted">Save this image to the treasurer's phone gallery. Scanning it opens this classroom on another device.</p>
      <button type="button" class="btn-secondary mt-3" :disabled="!qrCode" @click="saveQr">
        Save QR to phone
      </button>
      <p v-if="error" role="alert" class="mt-2 text-sm text-danger">{{ error }}</p>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue';
import QRCode from 'qrcode';

const props = defineProps({ url: String });
const qrCode = ref('');
const error = ref('');

watch(() => props.url, async (url) => {
  qrCode.value = '';
  error.value = '';
  if (!url) return;
  try {
    qrCode.value = await QRCode.toDataURL(url, { errorCorrectionLevel: 'H', margin: 2, width: 320 });
  } catch (problem) {
    error.value = `Could not create the recovery QR: ${problem.message}`;
  }
}, { immediate: true });

const saveQr = async () => {
  if (!qrCode.value) return;
  error.value = '';
  try {
    const blob = await (await fetch(qrCode.value)).blob();
    const file = new File([blob], 'classroom-recovery-qr.png', { type: 'image/png' });
    if (window.matchMedia('(pointer: coarse)').matches && navigator.share && navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: 'Classroom recovery QR' });
      return;
    }
    const link = document.createElement('a');
    link.href = qrCode.value;
    link.download = 'classroom-recovery-qr.png';
    link.click();
  } catch (problem) {
    if (problem.name !== 'AbortError') error.value = `Could not save the recovery QR: ${problem.message}`;
  }
};
</script>
