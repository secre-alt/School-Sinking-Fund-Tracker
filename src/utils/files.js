export const download = (filename, content, type) => {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);

/** Opens a print-ready page. `body` must already be escaped. */
export const printDocument = (title, body) => {
  const win = window.open('', '_blank');
  if (!win) return false;
  win.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>
    body { font-family: Arial, sans-serif; margin: 20px; color: #0f172a; }
    h1 { font-size: 20px; } h2 { font-size: 15px; margin-top: 24px; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 13px; }
    th, td { border-bottom: 1px solid #cbd5e1; padding: 6px 4px; text-align: left; }
    .n { text-align: right; white-space: nowrap; }
  </style></head><body>${body}</body></html>`);
  win.document.close();
  win.onafterprint = () => win.close();
  win.focus();
  win.print();
  return true;
};
