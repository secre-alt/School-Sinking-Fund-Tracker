// Exercises cloud UI against a disposable in-memory RPC stub. No live records are used.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';

process.env.VITE_SUPABASE_URL = 'https://example.supabase.co';
process.env.VITE_SUPABASE_ANON_KEY = 'sb_publishable_test';
const server = await createServer({ server: { host: '127.0.0.1', port: 0 } });
await server.listen();
const url = 'http://127.0.0.1:' + server.httpServer.address().port;
const code = 'a'.repeat(64);
let activeCode = code;
let row = {
  revision: 1,
  payload: { app: 'school-sinking-fund-tracker', version: 1, contributions: [],
    categories: ['Building Maintenance', 'Equipment', 'School Events'], students: [], targets: {}, expenses: [] }
};
const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*',
  'access-control-allow-methods': 'POST, OPTIONS', 'content-type': 'application/json' };
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  async function device(entryUrl = url) {
    const context = await browser.newContext();
    await context.route('https://example.supabase.co/**', async route => {
      const request = route.request();
      if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
      const body = request.postDataJSON();
      let result = null;
      if (request.url().endsWith('/fund_vault_create')) {
        activeCode = body.p_code;
        row = { payload: body.p_payload, revision: 1 };
        result = 1;
      } else if (body.p_code === activeCode) {
        if (request.url().endsWith('/fund_vault_read')) result = row;
        if (request.url().endsWith('/fund_vault_write') && body.p_revision === row.revision) {
          row = { payload: body.p_payload, revision: row.revision + 1 };
          result = row.revision;
        }
      }
      await route.fulfill({ status: 200, headers, body: JSON.stringify(result) });
    });
    const page = await context.newPage();
    await page.goto(entryUrl);
    return page;
  }
  const link = (value) => `${url}/#vault=${value}`;
  const dashboard = (page) => page.getByRole('button', { name: 'Dashboard', exact: true }).waitFor();
  const continueProfile = async (page) => {
    const continueButton = page.getByRole('button', { name: 'Continue', exact: true });
    if (await continueButton.isVisible()) await continueButton.click();
  };
  const welcome = await device();
  await welcome.getByRole('heading', { name: 'Set up your profile' }).waitFor();
  assert.equal(await welcome.getByLabel('Access code').count(), 0);
  await continueProfile(welcome);
  const wrong = await device(link('b'.repeat(64)));
  await continueProfile(wrong);
  await wrong.getByRole('alert').getByText('did not match a classroom', { exact: false }).waitFor();
  const first = await device(link(code));
  await continueProfile(first);
  await dashboard(first);
  const second = await device(link(code));
  await continueProfile(second);
  await dashboard(second);
  await first.getByRole('button', { name: 'Add contribution', exact: true }).click();
  const dialog = first.getByRole('dialog');
  await dialog.getByLabel('Student name').fill('Test Student');
  await dialog.getByRole('combobox', { name: 'Category' }).selectOption('Building Maintenance');
  await dialog.getByLabel('Amount (₱)').fill('100');
  await dialog.getByRole('button', { name: 'Add contribution', exact: true }).click();
  await first.waitForFunction(() => true);
  await assertEventually(() => row.revision === 2);
  assert.equal(row.payload.contributions[0].studentName, 'Test Student');
  await first.reload();
  await first.getByRole('button', { name: 'Dashboard', exact: true }).waitFor();
  await second.getByRole('button', { name: 'Add contribution', exact: true }).click();
  await second.getByRole('dialog').getByLabel('Student name').fill('Other Student');
  await second.getByRole('dialog').getByRole('combobox', { name: 'Category' }).selectOption('Building Maintenance');
  await second.getByRole('dialog').getByLabel('Amount (₱)').fill('20');
  await second.getByRole('dialog').getByRole('button', { name: 'Add contribution', exact: true }).click();
  await second.getByRole('alert').getByText('Another device changed these records.', { exact: false }).waitFor();
  await second.getByRole('button', { name: 'Settings', exact: true }).click();
  second.on('dialog', dialog => dialog.accept());
  await second.getByRole('button', { name: 'Reload cloud copy' }).last().click();
  await second.getByText('All changes are synced.').waitFor();
  assert.equal(row.revision, 2);
  await first.getByRole('button', { name: 'Settings', exact: true }).click();
  first.once('dialog', dialog => dialog.accept());
  await first.getByRole('button', { name: 'Lock records' }).click();
  await first.getByRole('heading', { name: 'Open or create a classroom' }).waitFor();
  const creator = await device();
  await continueProfile(creator);
  await creator.getByRole('button', { name: 'Create a classroom' }).click();
  const qr = creator.getByRole('img', { name: 'QR code for this classroom\'s private cloud records' });
  await qr.waitFor();
  assert.match(await qr.getAttribute('src'), /^data:image\/png;base64,/);
  const createdCode = await creator.evaluate(() => localStorage.getItem('school-fund-vault-code-v1'));
  assert.match(createdCode, /^[0-9a-f]{64}$/);
  const [download] = await Promise.all([
    creator.waitForEvent('download'),
    creator.getByRole('button', { name: 'Save QR to phone' }).click()
  ]);
  assert.equal(download.suggestedFilename(), 'classroom-recovery-qr.png');
  const recovery = await device(`${url}/#vault=${createdCode}`);
  await continueProfile(recovery);
  await recovery.getByRole('button', { name: 'Dashboard', exact: true }).waitFor();
  assert.equal(await recovery.evaluate(() => localStorage.getItem('school-fund-vault-code-v1')), createdCode);
  await recovery.addInitScript(() => {
    window.sawIntro = false;
    new MutationObserver(() => {
      if (document.querySelector('.intro')) window.sawIntro = true;
    }).observe(document, { childList: true, subtree: true });
  });
  await recovery.context().route('https://example.supabase.co/**/fund_vault_read', async (route) => {
    await new Promise(resolve => setTimeout(resolve, 1500));
    await route.fallback();
  });
  await recovery.reload();
  await recovery.getByText('Opening your classroom', { exact: false }).waitFor();
  await recovery.getByRole('button', { name: 'Dashboard', exact: true }).waitFor();
  assert.equal(await recovery.evaluate(() => window.sawIntro), false);
  console.log('Private code, sync, conflict, QR creation, download and recovery checks passed.');
} finally {
  await browser?.close();
  await server.close();
}

async function assertEventually(check) {
  const until = Date.now() + 7000;
  while (!check() && Date.now() < until) await new Promise(resolve => setTimeout(resolve, 50));
  assert.ok(check());
}
