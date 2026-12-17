import { paymentStatus } from './ledger.js';

export const collectionProgress = (students, ledger, category, target) => {
  const rows = paymentStatus(students, ledger, category, target);
  const counts = { paid: 0, partial: 0, unpaid: 0 };
  rows.forEach(row => { counts[row.status]++; });
  // Overpayments must not cover another student's outstanding balance.
  const goal = (target || 0) * rows.length;
  const owed = rows.reduce((total, row) => total + row.owed, 0);
  const percent = goal ? Math.round(100 * Math.max(0, 1 - owed / goal)) : 0;
  return { ...counts, percent: owed ? Math.min(99, percent) : percent };
};

export const recentActivity = (ledger, expenses) => [
  ...ledger.map(c => ({ ...c, title: c.studentName, category: c.fundCategory, expense: false })),
  ...expenses.map(e => ({ ...e, title: e.description, expense: true }))
].sort((a, b) => b.date.localeCompare(a.date) || String(b.id).localeCompare(String(a.id))).slice(0, 5);
