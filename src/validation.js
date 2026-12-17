// Shows form errors under the field instead of in the browser's pop-up bubble.
const messageFor = (field) => {
  const { validity } = field;
  if (field.dataset.error) return field.dataset.error;
  if (validity.valueMissing) return field.tagName === 'SELECT' ? 'Choose an option.' : 'Fill in this field.';
  if (validity.rangeUnderflow) return `Enter ${field.min} or more.`;
  if (validity.patternMismatch) return 'Enter a name.';
  return field.validationMessage;
};
const clear = (field) => {
  if (!field.errorNote) return;
  field.errorNote.remove();
  field.errorNote = null;
  field.removeAttribute('aria-invalid');
  field.removeAttribute('aria-describedby');
};
let count = 0;

export function showFieldErrors() {
  document.addEventListener('invalid', (event) => {
    const field = event.target;
    event.preventDefault();
    clear(field);
    const note = document.createElement('p');
    note.id = `field-error-${++count}`;
    note.className = 'mt-1 text-sm text-danger';
    note.textContent = messageFor(field);
    field.errorNote = note;
    field.setAttribute('aria-invalid', 'true');
    field.setAttribute('aria-describedby', note.id);
    (field.closest('label') || field).after(note);
    // Focus the first problem only.
    if (field.form?.querySelector('[aria-invalid="true"]') === field) field.focus();
  }, true);
  const recheck = (event) => { if (event.target.validity?.valid) clear(event.target); };
  document.addEventListener('input', recheck);
  document.addEventListener('change', recheck);
}
