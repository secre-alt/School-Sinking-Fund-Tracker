<template>
  <section aria-label="All funds" class="relative isolate grid grid-cols-2 gap-y-5 overflow-hidden rounded-2xl bg-navy p-5 text-white sm:grid-cols-[1.25fr_1fr_1fr] sm:px-0 sm:py-8">
    <svg aria-hidden="true" viewBox="0 0 400 180" class="absolute right-0 top-0 -z-10 h-full opacity-20" fill="none" stroke="#55eac0">
      <path v-for="i in 17" :key="i" :d="`M ${i*9} 200 C 270 ${200-i*3} 220 ${10-i*5} 420 ${60-i*6}`" />
    </svg>
    <div v-for="item in totals" :key="item.label" class="min-w-0 sm:px-5 xl:px-8"
      :class="item.primary ? 'col-span-2 sm:col-span-1' : 'last:border-l last:border-white/20 last:pl-4 sm:border-l sm:border-white/20 sm:last:pl-5 xl:last:pl-8'">
      <h2 class="flex items-center gap-2 text-sm text-slate-200">
        <component :is="item.icon" class="size-4" :class="item.color" />{{ item.label }}
      </h2>
      <p class="money mt-2 font-semibold" :class="[item.primary ? 'text-3xl xl:text-4xl' : 'text-lg sm:text-2xl sm:leading-9', item.value < 0 && 'text-rose-200']">{{ peso(item.value) }}</p>
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue';
import { ArrowDownLeft, ArrowUpRight, Wallet } from 'lucide-vue-next';
import { cashOnHand, collected, spent } from '../store';
import { peso } from '../utils/formatters';

const totals = computed(() => [
  { label: 'Cash on hand', icon: Wallet, value: cashOnHand.value, primary: true },
  { label: 'Collected', icon: ArrowDownLeft, value: collected.value, color: 'text-emerald-300' },
  { label: 'Expenses', icon: ArrowUpRight, value: spent.value, color: 'text-rose-300' }
]);
</script>
