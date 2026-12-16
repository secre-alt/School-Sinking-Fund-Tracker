<template>
  <footer class="mt-auto border-t border-rule">
    <div class="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-4 text-sm text-muted sm:flex-row">
      <p>© {{ new Date().getFullYear() }} secre-alt. All rights reserved.</p>
      <nav aria-label="Follow me" class="flex flex-wrap gap-4">
        <a v-for="link in links" :key="link.label" :href="link.href" target="_blank" rel="noopener noreferrer" class="link">{{ link.label }}</a>
      </nav>
    </div>
  </footer>
</template>

<script setup>
const links = [
  { label: 'Facebook', href: 'https://facebook.com/rencruxx' },
  { label: 'Instagram', href: 'https://www.instagram.com/secre_official' },
  { label: 'GitHub', href: 'https://github.com/secre-alt' },
  { label: 'LinkedIn', href: 'https://linkedin.com/in/eldren-dela-cruz-8a0858335' }
];
</script>
