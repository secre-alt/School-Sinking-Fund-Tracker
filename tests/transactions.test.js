import test from 'node:test';
import assert from 'node:assert/strict';
import { transactions, filterRows, paymentPreview } from '../src/utils/transactions.js';

const ledger = [
  { id: '1', studentName: 'Ana Cruz', amount: 50, fundCategory: 'Class', date: '2026-12-02', totalPaid: 170 },
  { id: '2', studentName: 'Ana Cruz', amount: 20, fundCategory: 'Class', date: '2026-12-03', totalPaid: 170 },
  { id: '3', studentName: 'Ana Cruz', amount: 100, fundCategory: 'Events', date: '2026-12-03', totalPaid: 170 }
];
const expenses = [{ id: '1', description: 'Art paper', amount: 25.5, category: 'Class', date: '2026-12-02' }];
const rows = transactions(ledger, expenses);

test('overlapping IDs across types preserve separate original records', () => {
  const [row] = filterRows(rows, { type: 'expense', search: ' PAPER ' });
  assert.equal(row.entry, expenses[0]);
  assert.equal(rows[0].entry, ledger[0]);
  assert.equal('type' in ledger[0], false);
});

test('dates are inclusive and work alongside type, name and fund filters', () => {
  const options = { type: 'contribution', category: 'Class', search: 'ana   CRUZ', from: '2026-12-02', to: '2026-12-03' };
  assert.deepEqual(filterRows(rows, options).map(r => r.entry.id), ['1', '2']);
  assert.equal(filterRows(rows, { ...options, from: '2026-12-04' }).length, 0);
});

test('sorting mixed transactions by amount leaves the source in its original order', () => {
  const sorted = filterRows(rows, { sort: 'amount', descending: true });
  assert.deepEqual(sorted.map(r => r.entry.amount), [100, 50, 25.5, 20]);
  assert.equal(rows[0].entry.amount, 50);
});

test('editing a payment previews the replacement without counting the original twice', () => {
  const entry = { ...ledger[0], amount: 55.25 };
  assert.deepEqual(paymentPreview(ledger, entry, 100), { paid: 20, remaining: 24.75 });
});

test('new payments match normalized names, exclude other funds and show overpayment', () => {
  const entry = { studentName: ' ana  cruz ', fundCategory: 'Class', amount: 40 };
  assert.deepEqual(paymentPreview(ledger, entry, 100), { paid: 70, remaining: -10 });
});
