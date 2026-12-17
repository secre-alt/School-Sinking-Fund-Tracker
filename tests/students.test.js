import test from 'node:test';
import assert from 'node:assert/strict';
import { studentRows, studentHistory, filterStudents, totalDue } from '../src/utils/students.js';

const names = ['Mia Lim', 'Ana', 'Ben'];
const ledger = [
  { studentName: 'Mia Lim', amount: 10.25, fundCategory: 'Class' },
  { studentName: 'Ana', amount: 200, fundCategory: 'Class' },
  { studentName: 'Mia Lim', amount: 30, fundCategory: 'Events' },
  { studentName: 'Mia Lim', amount: 20.5, fundCategory: 'Class' }
];

test('payments above target do not offset other balances', () => {
  const rows = studentRows(names, ledger, 'Class', 100);
  assert.equal(totalDue(rows), 169.25);
  assert.deepEqual(rows.map(row => row.status), ['partial', 'paid', 'unpaid']);
});
test('normalized search and status work together', () => {
  const rows = studentRows(names, ledger, 'Class', 100);
  assert.deepEqual(filterStudents(rows, ' MIA   lim ', 'partial'), [rows[0]]);
  assert.deepEqual(filterStudents(rows, 'mia', 'paid'), []);
});
test('a contribution without a target counts as paid', () => {
  const rows = studentRows(names, ledger, 'Events');
  assert.deepEqual(rows.map(row => row.status), ['paid', 'unpaid', 'unpaid']);
});
test('all funds include students without payments and no inferred debt', () => {
  assert.deepEqual(studentRows(names, ledger, ''), [
    { name: 'Mia Lim', paid: 60.75 }, { name: 'Ana', paid: 200 }, { name: 'Ben', paid: 0 }
  ]);
});
test('history filters by student and fund, newest first, without mutating the ledger', () => {
  const result = studentHistory(ledger, 'mia LIM', 'Class');
  assert.equal(result.total, 30.75);
  assert.deepEqual(result.entries.map(entry => entry.amount), [20.5, 10.25]);
  assert.equal(ledger[0].amount, 10.25);
  assert.equal(studentHistory(ledger, 'Mia Lim', '').total, 60.75);
  assert.deepEqual(studentHistory(ledger, 'Ben', ''), { entries: [], total: 0 });
});
