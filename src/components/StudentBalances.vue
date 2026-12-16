<template>
  <p v-if="!students.length" class="border-t border-ink py-12 text-center text-muted">Students appear here after their first contribution.</p>
  <table v-else class="w-full text-left text-sm">
    <thead class="border-b border-ink">
      <tr>
        <th scope="col" class="th">Student</th>
        <th scope="col" class="th hidden sm:table-cell">Entries</th>
        <th scope="col" class="th hidden sm:table-cell">Last paid</th>
        <th scope="col" class="th !pr-0 text-right">Balance</th>
      </tr>
    </thead>
    <tbody class="divide-y divide-rule border-b border-rule">
      <tr v-for="student in students" :key="student.name" class="hover:bg-paper">
        <td class="py-2 pr-4">
          <button type="button" class="link !justify-start break-all text-left underline" @click="$emit('show-student-history', student.name)">{{ student.name }}</button>
        </td>
        <td class="hidden py-2 pr-4 tabular-nums text-muted sm:table-cell">{{ student.count }}</td>
        <td class="hidden py-2 pr-4 text-muted sm:table-cell">{{ formatDate(student.last) }}</td>
        <td class="whitespace-nowrap py-2 text-right font-medium tabular-nums">₱{{ formatCurrency(student.balance) }}</td>
      </tr>
    </tbody>
  </table>
</template>

<script setup>
import { computed } from 'vue';
import { formatCurrency, formatDate } from '../utils/formatters';

const props = defineProps({ contributions: Array });
defineEmits(['show-student-history']);

const students = computed(() => {
  const map = new Map();
  props.contributions.forEach((c) => {
    const s = map.get(c.studentName) || { name: c.studentName, balance: 0, count: 0, last: c.date };
    s.balance += c.amount;
    s.count += 1;
    if (c.date > s.last) s.last = c.date;
    map.set(c.studentName, s);
  });
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
});
</script>
