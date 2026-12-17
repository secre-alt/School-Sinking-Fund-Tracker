<template>
  <!-- Shown while a saved classroom opens, in the shape of the dashboard that follows. -->
  <main class="min-h-screen bg-paper lg:pl-60" role="status">
    <span class="sr-only">Opening your classroom…</span>
    <div aria-hidden="true" class="skeleton">
      <div class="fixed inset-y-0 left-0 hidden w-60 space-y-3 border-r border-rule bg-surface p-5 lg:block">
        <div class="bone mb-8 h-10 w-40"></div>
        <div v-for="n in 6" :key="n" class="bone h-9 w-full"></div>
      </div>
      <div class="mx-auto grid w-full max-w-7xl gap-5 px-4 py-5 sm:px-7 sm:py-8 xl:px-10">
        <div class="flex items-center justify-between gap-4">
          <div class="bone h-8 w-44"></div>
          <div class="bone h-11 w-11 sm:w-40"></div>
        </div>
        <div class="panel">
          <div class="bone h-4 w-28"></div>
          <div class="bone mt-3 h-10 w-56 max-w-full"></div>
          <div class="mt-6 grid gap-4 sm:grid-cols-3">
            <div v-for="n in 3" :key="n" class="bone h-14"></div>
          </div>
        </div>
        <div class="grid items-start gap-5 md:grid-cols-[1.45fr_minmax(18rem,1fr)]">
          <div v-for="rows in [4, 3]" :key="rows" class="panel space-y-4">
            <div class="bone h-5 w-36"></div>
            <div v-for="n in rows" :key="n" class="bone h-12"></div>
          </div>
        </div>
      </div>
    </div>
  </main>
</template>

<style scoped>
.bone { @apply rounded-lg; background: var(--rule, #e0e6ee); }
@media (prefers-reduced-motion: no-preference) {
  .skeleton .bone { animation: pulse 1.4s ease-in-out infinite; }
  @keyframes pulse { 50% { opacity: .45; } }
}
</style>
