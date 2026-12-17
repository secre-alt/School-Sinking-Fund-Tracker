import test from 'node:test';
import assert from 'node:assert/strict';
import { categorySummary } from '../src/utils/ledger.js';
import { fundReport, reportCsv } from '../src/utils/report.js';

const ledger = [
  { studentName: 'Ana', fundCategory: 'Class', amount: 150, date: '2026-12-02' },
  { studentName: 'Ben', fundCategory: 'Class', amount: 20.25, date: '2026-12-03' },
  { studentName: 'Ben', fundCategory: 'Trip', amount: 10, date: '2026-12-03' }
];
const expenses = [
  { description: 'Paper', category: 'Class', amount: 30.75, date: '2026-12-04' },
  { description: '=1+2', category: 'Trip', amount: 35, date: '2026-12-01' }
];
const summary = categorySummary(['Class', 'Trip'], ledger, expenses);
const report = (kind, fund, includeNames = false) => fundReport({
  kind, fund, includeNames, summary, ledger, expenses, targets: { Class: 100 }, students: ['Ana', 'Ben', 'Cam']
});

test('fund selection applies to all summary totals and tables', () => {
  const selected = report('summary', 'Class');
  assert.deepEqual(selected.totals.map(row => row[1]), [170.25, 30.75, 139.5]);
  assert.equal(reportCsv(selected).includes('Trip'), false);
  assert.deepEqual(report('summary').totals.map(row => row[1]), [180.25, 65.75, 114.5]);
});
test('overpayment cannot reduce another balance and names are opt-in', () => {
  const anonymous = report('outstanding');
  assert.deepEqual(anonymous.totals, [['Outstanding', 179.75]]);
  assert.doesNotMatch(reportCsv(anonymous), /Ana|Ben|Cam/);
  const detailed = report('outstanding', 'Class', true);
  assert.deepEqual(detailed.tables[1].rows.map(row => row[0]), ['Ben', 'Cam']);
});
test('untargeted funds do not imply zero debt or show fictitious balances', () => {
  const optional = report('outstanding', 'Trip', true);
  assert.deepEqual(optional.totals, []);
  assert.deepEqual(optional.tables[0].rows, []);
});
test('collection and expense reports have independent totals and entries', () => {
  const collections = report('collections', 'Trip');
  assert.deepEqual(collections.totals, [['Collected', 10]]);
  assert.equal(collections.tables[0].rows.length, 1);
  assert.deepEqual(report('expenses', 'Trip').totals, [['Expenses', 35]]);
  assert.equal(report('summary', 'Trip').totals[2][1], -25);
});
test('CSV escapes spreadsheet formulas and sorting leaves stored order intact', () => {
  assert.match(reportCsv(report('expenses')), /"'=1\+2"/);
  assert.equal(expenses[0].description, 'Paper');
});

test('CSV preserves signed numeric amounts for spreadsheet calculations', () => {
  const csv = reportCsv(report('summary', 'Trip'));
  assert.match(csv, /"Trip",10.00,35.00,-25.00/);
  assert.doesNotMatch(csv, /₱/);
});
