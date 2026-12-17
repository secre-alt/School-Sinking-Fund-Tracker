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
    header { text-align: center; } h2, thead { break-after: avoid; } tr, .signatures { break-inside: avoid; }
    td, th, header, footer { overflow-wrap: anywhere; } th:last-child,td:last-child { text-align: right; }
    .signatures, .report-totals { display:flex; justify-content:space-around; gap:20px; margin-top:24px; }
    .report-totals strong { display:block; } .signatures div { text-align:center; border-top:1px solid; min-width:30%; margin-top:36px; padding-top:8px; }
    .n { text-align: right; white-space: nowrap; }
  </style></head><body>${body}</body></html>`);
  win.document.close();
  win.onafterprint = () => win.close();
  win.focus();
  win.print();
  return true;
};
