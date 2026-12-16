<template>
  <div class="flex gap-2 md:gap-3">
    <button type="button" class="link" :aria-label="`Add another contribution for ${entry.studentName}`" @click="$emit('action', 'add-funds', entry)">Add</button>
    <button type="button" class="link" :aria-label="`Edit ${entry.studentName}'s entry`" @click="$emit('action', 'edit-contribution', entry)">Edit</button>
    <button type="button" class="link !text-danger" :aria-label="`Delete ${entry.studentName}'s entry`" @click="$emit('action', 'delete-contribution', entry)">Delete</button>
  </div>
</template>

<script setup>
defineProps({ entry: Object });
defineEmits(['action']);
</script>
