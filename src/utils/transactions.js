import { nameKey, sum } from './ledger.js';

// Keep presentation fields off the original entries passed to edit and save.
export function transactions(ledger, expenses) {
  return [
    ...ledger.map(entry => ({ entry, type: 'contribution', name: entry.studentName, fund: entry.fundCategory })),
    ...expenses.map(entry => ({ entry, type: 'expense', name: entry.description, fund: entry.category }))
  ];
}

export function filterRows(rows, { type, category, search, from, to, sort, descending }) {
  const query = nameKey(search);
  const direction = descending ? -1 : 1;
  const compare = (a, b) => {
    if (sort === 'amount') return a.entry.amount - b.entry.amount;
    if (sort === 'total') return (a.entry.totalPaid ?? 0) - (b.entry.totalPaid ?? 0);
    if (sort === 'name') return a.name.localeCompare(b.name);
    return a.entry.date.localeCompare(b.entry.date);
  };
  return rows.filter(row =>
    (!type || row.type === type) && (!category || row.fund === category) &&
    (!query || nameKey(row.name).includes(query)) &&
    (!from || row.entry.date >= from) && (!to || row.entry.date <= to)
  ).sort((a, b) => direction * (compare(a, b) || String(a.entry.id).localeCompare(String(b.entry.id))));
}

export function paymentPreview(ledger, form, target) {
  const paid = sum(ledger.filter(row => row.id !== form.id && row.fundCategory === form.fundCategory &&
    nameKey(row.studentName) === nameKey(form.studentName)));
  const remaining = Math.round((target - paid - (Number(form.amount) || 0)) * 100) / 100;
  return { paid, remaining };
}
