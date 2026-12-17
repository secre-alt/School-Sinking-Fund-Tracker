import { formatDate } from './formatters.js';
import { csvCell, paymentStatus, sum } from './ledger.js';
import { totalDue } from './students.js';

export const reportTypes = {
  summary: 'Financial summary',
  collections: 'Collections',
  expenses: 'Expenses',
  outstanding: 'Outstanding payments'
};

// The screen, print view and CSV share one set of filtered rows.
export function fundReport({ kind, fund, summary, expenses, students, ledger, targets, includeNames }) {
  const funds = summary.filter(item => !fund || item.name === fund);
  const payments = ledger.filter(item => !fund || item.fundCategory === fund);
  const costs = expenses.filter(item => !fund || item.category === fund);
  const collected = sum(payments);
  const spent = sum(costs);
  const totals = [['Collected', collected], ['Expenses', spent], ['Balance', Math.round((collected - spent) * 100) / 100]];
  const tables = [];
  if (kind === 'summary') {
    tables.push({
      title: 'Fund breakdown', columns: ['Fund', 'Collected', 'Expenses', 'Balance'],
      rows: funds.map(item => [item.name, item.collected, item.spent, item.left])
    });
  }
  if (kind === 'collections') {
    tables.push({
      title: 'Contributions', columns: ['Date', 'Student', 'Fund', 'Amount'],
      rows: payments.map(item => [formatDate(item.date), item.studentName, item.fundCategory, item.amount])
    });
  }
  if (kind === 'expenses' || kind === 'summary') {
    tables.push({
      title: 'Expenses', columns: ['Date', 'Description', 'Fund', 'Amount'],
      rows: costs.sort((a, b) => a.date.localeCompare(b.date)).map(item => [formatDate(item.date), item.description, item.category, item.amount])
    });
  }
  if (kind === 'summary' || kind === 'outstanding') {
    const progress = [];
    const details = [];
    let due = 0;
    for (const { name } of funds) {
      const target = targets[name];
      if (!target) continue;
      const rows = paymentStatus(students, ledger, name, target);
      const unpaid = rows.filter(row => row.owed > 0);
      const owed = totalDue(rows);
      due += owed;
      progress.push([name, target, (rows.length - unpaid.length) + ' of ' + rows.length, owed]);
      if (includeNames) unpaid.forEach(row => details.push([row.name, name, row.paid, row.owed]));
    }
    tables.push({
      title: 'Collection progress', columns: ['Fund', 'Target each', 'Fully paid', 'Still due'], rows: progress,
      empty: 'No targets set for the selected funds.'
    });
    if (includeNames && progress.length) tables.push({
      title: 'Outstanding balances', columns: ['Student', 'Fund', 'Paid', 'Still due'], rows: details
    });
    if (kind === 'outstanding') return { totals: progress.length ? [['Outstanding', Math.round(due * 100) / 100]] : [], tables };
  }
  return { totals: kind === 'summary' ? totals : [totals[kind === 'expenses' ? 1 : 0]], tables };
}

export const reportCsv = ({ totals, tables }) => [
  ...totals.map(([label, amount]) => [label, amount]),
  ...tables.flatMap(table => [[], [table.title], table.columns, ...table.rows])
].map(row => row.map(value => typeof value === 'number' ? value.toFixed(2) : csvCell(value)).join(',')).join('\r\n');
