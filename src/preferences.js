import { computed, reactive, ref, watch } from 'vue';

const media = window.matchMedia('(prefers-color-scheme: dark)');
const key = 'sinkingFundPreferences';
export const preferenceError = ref('');
let saved = {};
try {
  saved = JSON.parse(localStorage.getItem(key)) || {};
} catch {
  preferenceError.value = 'Unable to read display and organization settings.';
}

export const fields = {
  school: 'School', organization: 'Organization', section: 'Section', year: 'Academic year',
  treasurer: 'Treasurer', auditor: 'Auditor'
};
export const profile = reactive(Object.fromEntries(Object.keys(fields).map(name =>
  [name, typeof saved.profile?.[name] === 'string' ? saved.profile[name] : '']
)));
export const profileAvatar = ref(typeof saved.avatar === 'string' ? saved.avatar : '');

// Images do not follow the page's reduced-motion setting, so people who prefer it get a still copy of the characters.
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
const calmNow = ref(calm.matches);
calm.addEventListener('change', () => { calmNow.value = calm.matches; });
export const stillSrc = (url) => {
  if (!calmNow.value || !url?.startsWith('data:image/svg+xml')) return url;
  const svg = decodeURIComponent(url.slice(url.indexOf(',') + 1)).replace(/<style>[\s\S]*?<\/style>/, '');
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};
export const avatarSrc = computed(() => stillSrc(profileAvatar.value));
export const theme = ref(['light', 'dark'].includes(saved.theme) ? saved.theme : 'system');
const applyTheme = () => {
  const dark = theme.value === 'dark' || (theme.value === 'system' && media.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0c1424' : '#14213d');
};
media.addEventListener('change', applyTheme);
watch(theme, applyTheme, { immediate: true });
watch([theme, profile, profileAvatar], () => {
  try {
    localStorage.setItem(key, JSON.stringify({ theme: theme.value, profile, avatar: profileAvatar.value }));
    preferenceError.value = '';
  } catch {
    preferenceError.value = 'Settings could not be saved in this browser.';
  }
}, { deep: true });
