import { formatDate, peso } from './formatters';
import { escapeHtml } from './files';
import { paymentStatus } from './ledger';

const table = (head, rows) =>
  `<table><tr>${head.map(([label, right]) => `<th${right ? ' class="n"' : ''}>${label}</th>`).join('')}</tr>${rows
    .map((row) => `<tr>${row.map((cell, i) => `<td${head[i][1] ? ' class="n"' : ''}>${escapeHtml(cell)}</td>`).join('')}</tr>`)
    .join('')}</table>`;

export const fundReport = ({ summary, expenses, students, ledger, targets, collected, spent, cash, includeNames }) => {
  let html = `<h1>School Sinking Fund Report</h1><p>${new Date().toLocaleDateString('en-PH', { dateStyle: 'long' })}</p>`;
  html += table([['Collected', true], ['Spent', true], ['Cash on hand', true]], [[peso(collected), peso(spent), peso(cash)]]);
  html += '<h2>By category</h2>';
  html += table(
    [['Category'], ['Collected', true], ['Spent', true], ['Left', true]],
    summary.map((c) => [c.name, peso(c.collected), peso(c.spent), peso(c.left)])
  );
  html += '<h2>Expenses</h2>';
  html += expenses.length
    ? table(
      [['Date'], ['Description'], ['Category'], ['Amount', true]],
      [...expenses].sort((a, b) => a.date.localeCompare(b.date)).map((e) => [formatDate(e.date), e.description, e.category, peso(e.amount)])
    )
    : '<p>No expenses recorded.</p>';

  const withTargets = summary.filter((c) => targets[c.name]);
  if (withTargets.length) {
    html += '<h2>Collection progress</h2>';
    withTargets.forEach((c) => {
      const rows = paymentStatus(students, ledger, c.name, targets[c.name]);
      const unpaid = rows.filter((r) => r.status !== 'paid');
      html += `<p><strong>${escapeHtml(c.name)}</strong> (${peso(targets[c.name])} each): ${rows.length - unpaid.length} of ${rows.length} fully paid.</p>`;
      if (includeNames && unpaid.length) {
        html += table([['Student'], ['Paid', true], ['Still due', true]], unpaid.map((r) => [r.name, peso(r.paid), peso(r.owed)]));
      }
    });
  }
  return html;
};
