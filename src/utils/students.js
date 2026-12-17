import { nameKey, paymentStatus, sum } from './ledger.js';

export function studentRows(names, ledger, fund, target) {
  if (fund) return paymentStatus(names, ledger, fund, target);
  const totals = new Map();
  for (const entry of ledger) {
    const key = nameKey(entry.studentName);
    totals.set(key, (totals.get(key) || 0) + Math.round(entry.amount * 100));
  }
  return names.map(name => ({ name, paid: (totals.get(nameKey(name)) || 0) / 100 }));
}

export function filterStudents(rows, search, status) {
  const query = nameKey(search);
  return rows.filter(row => (!status || row.status === status) && nameKey(row.name).includes(query));
}

export function studentHistory(ledger, name, fund) {
  const key = nameKey(name);
  const entries = ledger.filter(entry => nameKey(entry.studentName) === key &&
    (!fund || entry.fundCategory === fund)).reverse();
  return { entries, total: sum(entries) };
}

export const totalDue = rows => rows.reduce((total, row) => total + Math.round(row.owed * 100), 0) / 100;
