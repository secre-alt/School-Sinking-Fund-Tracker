import { onBeforeUnmount, onMounted, ref } from 'vue';

const textField = 'textarea, input:not([type]), input[type="text"], input[type="search"], input[type="number"], input[type="email"]';

// True while the on-screen keyboard is up: a text field has focus and the visible
// area is much shorter than usual. Closing the keyboard restores the height even
// though the field keeps focus.
export function useKeyboardOpen() {
  const open = ref(false);
  const viewport = window.visualViewport;
  let full = 0, width = 0;
  const check = () => {
    const height = viewport.height * viewport.scale;
    if (window.innerWidth !== width) { width = window.innerWidth; full = 0; }
    full = Math.max(full, height);
    open.value = Boolean(document.activeElement?.matches(textField)) && full - height > 150;
  };
  const later = () => setTimeout(check, 0);
  onMounted(() => {
    if (!viewport) return;
    check();
    viewport.addEventListener('resize', check);
    document.addEventListener('focusin', check);
    document.addEventListener('focusout', later);
  });
  onBeforeUnmount(() => {
    viewport?.removeEventListener('resize', check);
    document.removeEventListener('focusin', check);
    document.removeEventListener('focusout', later);
  });
  return open;
}
