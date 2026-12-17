// Pure record-keeping logic: no Vue, no browser storage, so it can be tested with `npm test`.

export const BACKUP_APP = 'school-sinking-fund-tracker';
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export const cleanName = (name) => String(name ?? '').normalize('NFC').trim().replace(/\s+/g, ' ');
// "ana  cruz" and "Ana Cruz" are the same person.
export const nameKey = (name) => cleanName(name).toLocaleLowerCase();

export const sum = (items) => Math.round(items.reduce((total, item) => total + Number(item.amount) * 100, 0)) / 100;

export const uniqueNames = (names) => {
  const seen = new Map();
  names.forEach((name) => {
    const key = nameKey(name);
    if (key && !seen.has(key)) seen.set(key, cleanName(name));
  });
  return [...seen.values()];
};

let sequence = 0;
export const newId = () =>
  `${Date.now()}-${String(sequence++).padStart(5, '0')}-${Math.random().toString(36).slice(2, 6)}`;

/** Contributions in date order, each with one spelling per student and that student's total paid. */
export const buildLedger = (contributions, roster = []) => {
  const names = new Map(roster.map((name) => [nameKey(name), cleanName(name)]));
  const sorted = [...contributions].sort((a, b) => a.date.localeCompare(b.date) || String(a.id).localeCompare(String(b.id)));
  const cents = new Map();
  sorted.forEach((entry) => {
    const key = nameKey(entry.studentName);
    if (!names.has(key)) names.set(key, cleanName(entry.studentName));
    cents.set(key, (cents.get(key) || 0) + Math.round(Number(entry.amount) * 100));
  });
  return sorted.map((entry) => {
    const key = nameKey(entry.studentName);
    return { ...entry, amount: Number(entry.amount), studentName: names.get(key), totalPaid: cents.get(key) / 100 };
  });
};

/**
 * Tidies records read from browser storage. Entries that can't be shown safely are
 * left out or patched, and counted in `damaged` so the caller can keep a copy.
 */
export const tidyRecords = (records, { nameField, categoryField, fallbackName, today }) => {
  let damaged = 0;
  const items = [];
  records.forEach((record) => {
    const amount = Number(record?.amount);
    if (!record || typeof record !== 'object' || !Number.isFinite(amount)) {
      damaged += 1;
      return;
    }
    const validDate = DATE.test(record.date);
    if (!validDate) damaged += 1;
    items.push({
      ...record,
      id: String(record.id || newId()),
      amount,
      date: validDate ? record.date : today,
      [nameField]: String(record[nameField] ?? '').trim() || fallbackName,
      [categoryField]: String(record[categoryField] ?? '').trim() || 'Uncategorized'
    });
  });
  return { items, damaged };
};

export const tidyCategories = (names) =>
  [...new Set(names.filter((n) => typeof n === 'string').map((n) => n.trim()).filter(Boolean))];

export const tidyTargets = (targets) => Object.fromEntries(
  Object.entries(targets || {}).map(([name, value]) => [name.trim(), Number(value)]).filter(([name, value]) => name && value > 0)
);

/** Who has paid what toward one category. With no target, anything paid counts as "paid". */
export const paymentStatus = (students, ledger, category, target) => {
  const paid = new Map();
  ledger
    .filter((entry) => entry.fundCategory === category)
    .forEach((entry) => {
      const key = nameKey(entry.studentName);
      paid.set(key, Math.round(((paid.get(key) || 0) + entry.amount) * 100) / 100);
    });
  return students.map((name) => {
    const amount = paid.get(nameKey(name)) || 0;
    const status = amount <= 0 ? 'unpaid' : target && amount < target ? 'partial' : 'paid';
    return { name, paid: amount, owed: target ? Math.max(0, Math.round((target - amount) * 100) / 100) : 0, status };
  });
};

export const categorySummary = (categories, contributions, expenses) =>
  categories.map((name) => {
    const collected = sum(contributions.filter((c) => c.fundCategory === name));
    const spent = sum(expenses.filter((e) => e.category === name));
    return { name, collected, spent, left: Math.round((collected - spent) * 100) / 100 };
  });

// Spreadsheet apps run cells that start with these characters as formulas.
export const csvCell = (value) => {
  let text = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
};

export const toCsv = (ledger, expenses) => {
  const rows = [['Type', 'Date', 'Student or description', 'Category', 'Amount']];
  ledger.forEach((c) => rows.push(['Contribution', c.date, c.studentName, c.fundCategory, c.amount]));
  expenses.forEach((e) => rows.push(['Expense', e.date, e.description, e.category, e.amount]));
  return rows.map((row) => row.map(csvCell).join(',')).join('\r\n');
};

const fail = (message) => { throw new Error(message); };
const list = (value, label) => (value === undefined ? [] : Array.isArray(value) ? value : fail(`"${label}" is not a list.`));
const text = (value, label) => (typeof value === 'string' && value.trim() ? value.trim() : fail(`${label} is missing.`));
const money = (value, label) => {
  const amount = Number(value);
  return Number.isFinite(amount) && amount > 0 ? amount : fail(`${label} has an invalid amount.`);
};
const date = (value, label) => (DATE.test(value) ? value : fail(`${label} has an invalid date.`));

/** Validates a backup file's text. Throws with a readable message rather than importing part of it. */
export const parseBackup = (raw) => {
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    fail('That file is not a backup from this app.');
  }
  if (!data || data.app !== BACKUP_APP || !Array.isArray(data.contributions)) {
    fail('That file is not a backup from this app.');
  }
  const contributions = data.contributions.map((c, i) => {
    const label = `Contribution ${i + 1}`;
    return {
      id: String(c?.id || newId()),
      studentName: String(c?.studentName ?? '').trim() || 'Unnamed student',
      fundCategory: text(c?.fundCategory, `${label}: category`),
      date: date(c?.date, label),
      amount: money(c?.amount, label)
    };
  });
  const expenses = list(data.expenses, 'expenses').map((e, i) => {
    const label = `Expense ${i + 1}`;
    return {
      id: String(e?.id || newId()),
      description: text(e?.description, `${label}: description`),
      category: text(e?.category, `${label}: category`),
      date: date(e?.date, label),
      amount: money(e?.amount, label)
    };
  });
  return {
    contributions,
    expenses,
    targets: tidyTargets(data.targets),
    categories: tidyCategories(list(data.categories, 'categories')),
    students: uniqueNames(list(data.students, 'students').filter((n) => typeof n === 'string'))
  };
};
