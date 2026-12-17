import { shallowRef } from 'vue';

// An in-app replacement for window.confirm: `await ask(...)` resolves to true or false.
export const question = shallowRef(null);
export const ask = (options) => new Promise((resolve) => {
  question.value?.resolve(false);
  question.value = { ...options, resolve };
});
export const answer = (value) => {
  const current = question.value;
  question.value = null;
  current?.resolve(value);
};
