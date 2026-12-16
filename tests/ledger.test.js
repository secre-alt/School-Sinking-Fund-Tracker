import test from 'node:test';
import assert from 'node:assert/strict';
import { BACKUP_APP, buildLedger, categorySummary, parseBackup, paymentStatus, sum, tidyRecords, toCsv, uniqueNames } from '../src/utils/ledger.js';

const entry = (id, studentName, amount, date = '2026-01-01', fundCategory = 'Equipment') => ({ id, studentName, amount, date, fundCategory });

test('names match regardless of capitals and spacing', () => {
  assert.deepEqual(uniqueNames(['Ana Cruz', ' ana   cruz ', 'Ben']), ['Ana Cruz', 'Ben']);
  const ledger = buildLedger([entry('1', 'Ana Cruz', 50), entry('2', 'ana  cruz', '25', '2026-01-02')]);
  assert.deepEqual(ledger.map((c) => [c.studentName, c.totalPaid]), [['Ana Cruz', 75], ['Ana Cruz', 75]]);
});

test('money adds up without float drift', () => {
  assert.equal(sum([{ amount: 0.1 }, { amount: 0.2 }]), 0.3);
});

test('payment status against a target', () => {
  const ledger = buildLedger([entry('1', 'A', 100), entry('2', 'B', 40)]);
  assert.deepEqual(paymentStatus(['A', 'B', 'C'], ledger, 'Equipment', 100).map((r) => [r.status, r.owed]),
    [['paid', 0], ['partial', 60], ['unpaid', 100]]);
});

test('category summary subtracts expenses', () => {
  assert.deepEqual(categorySummary(['Equipment'], [entry('1', 'A', 100)], [{ category: 'Equipment', amount: 30 }]),
    [{ name: 'Equipment', collected: 100, spent: 30, left: 70 }]);
});

test('CSV quotes text and neutralises formulas', () => {
  const csv = toCsv([entry('1', '=HYPERLINK("x")', 5)], []);
  assert.ok(csv.includes(`"'=HYPERLINK(""x"")"`));
});

test('backup is validated as a whole', () => {
  const good = { app: BACKUP_APP, contributions: [entry('1', 'A', '5')], students: ['A', 'a'] };
  const parsed = parseBackup(JSON.stringify(good));
  assert.equal(parsed.contributions[0].amount, 5);
  assert.deepEqual(parsed.students, ['A']);
  assert.throws(() => parseBackup('nope'), /not a backup/);
  assert.throws(() => parseBackup('{"contributions":[]}'), /not a backup/);
  assert.throws(() => parseBackup(JSON.stringify({ ...good, contributions: [entry('1', 'A', -5)] })), /invalid amount/);
});

test('backup from first-version data restores, with category spaces trimmed', () => {
  const parsed = parseBackup(JSON.stringify({
    app: BACKUP_APP, contributions: [entry('1', '   ', 5, '2026-01-01', 'Trip ')], categories: ['Trip ', 'Trip'], targets: { 'Trip ': 100 }
  }));
  assert.equal(parsed.contributions[0].studentName, 'Unnamed student');
  assert.deepEqual([parsed.categories, parsed.targets], [['Trip'], { Trip: 100 }]);
});

test('damaged stored records are skipped or patched and counted', () => {
  const { items, damaged } = tidyRecords([null, { amount: 5, studentName: 'A', fundCategory: 'X' }, entry('2', 'B', 1)],
    { nameField: 'studentName', categoryField: 'fundCategory', fallbackName: 'Unnamed student', today: '2026-02-02' });
  assert.equal(damaged, 2);
  assert.deepEqual(items.map((i) => i.date), ['2026-02-02', '2026-01-01']);
});
