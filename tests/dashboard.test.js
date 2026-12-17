import test from 'node:test';
import assert from 'node:assert/strict';
import { collectionProgress, recentActivity } from '../src/utils/dashboard.js';

const students = ['Ana', 'Ben', 'Cam'];
const ledger = [
  { id: '1', date: '2026-12-01', studentName: 'Ana', amount: 250, fundCategory: 'Class' },
  { id: '2', date: '2026-12-02', studentName: 'Ben', amount: 50, fundCategory: 'Class' },
  { id: '3', date: '2026-12-03', studentName: 'Cam', amount: 100, fundCategory: 'Events' }
];

test('progress caps each student at the selected target and excludes other funds', () => {
  assert.deepEqual(collectionProgress(students, ledger, 'Class', 100),
    { paid: 1, partial: 1, unpaid: 1, percent: 50 });
});

test('empty rosters and funds without targets never imply a completed goal', () => {
  assert.equal(collectionProgress([], [], 'Class', 100).percent, 0);
  assert.deepEqual(collectionProgress(students, ledger, 'Class'),
    { paid: 2, partial: 0, unpaid: 1, percent: 0 });
});

test('a small outstanding amount keeps progress below 100%', () => {
  assert.equal(collectionProgress(['Ben'], ledger, 'Class', 50.01).percent, 99);
  assert.equal(collectionProgress(['Ben'], ledger, 'Class', 50).percent, 100);
});

test('recent activity combines the five newest entries without changing source order', () => {
  const expenses = [4, 5, 6].map(id => ({ id: String(id), date: '2026-12-04', description: 'Paper' }));
  const rows = recentActivity(ledger, expenses);
  assert.deepEqual(rows.map(row => row.id), ['6', '5', '4', '3', '2']);
  assert.equal(rows[0].expense, true);
  assert.equal(rows[3].title, 'Cam');
  assert.equal(ledger[0].id, '1');
  assert.equal(expenses[0].id, '4');
});
