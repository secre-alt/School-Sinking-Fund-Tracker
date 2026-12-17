// Production-only browser smoke test. All writes use a disposable Chromium context.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import axe from 'axe-core';
import { preview } from 'vite';

const server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false } });
const url = 'http://127.0.0.1:' + server.httpServer.address().port;
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  page.setDefaultTimeout(7000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  const button = name => page.getByRole('button', { name, exact: true });
  const click = name => button(name).click();
  const dialog = page.getByRole('dialog');
  const main = page.locator('main');
  const entries = {
    students: ['Ana', 'Ben', 'Chris', 'Dana'],
    fundCategories: ['Class', 'Events'],
    categoryTargets: { Class: 100 },
    contributions: [
      { id: '1', studentName: 'Ana', amount: 150, fundCategory: 'Class', date: '2026-12-01' },
      { id: '2', studentName: 'Ben', amount: 50, fundCategory: 'Class', date: '2026-12-02' }
    ],
    expenses: [{ id: '3', description: 'Supplies', category: 'Class', amount: 10, date: '2026-12-02' }]
  };
  await page.addInitScript(() => {
    const register = navigator.serviceWorker.register.bind(navigator.serviceWorker);
    window.registrations = 0;
    navigator.serviceWorker.register = (...args) => {
      window.registrations++;
      return register(...args);
    };
  });
  await page.goto(url);
  await main.waitFor();
  await page.evaluate(data => {
    for (const [key, value] of Object.entries(data)) localStorage.setItem(key, JSON.stringify(value));
  }, entries);
  await page.reload();
  await main.waitFor();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  assert.equal(await page.evaluate(() => window.registrations), 1);
  const manifests = page.locator('link[rel="manifest"]');
  assert.equal(await manifests.count(), 1);
  const manifest = await page.evaluate(async () => {
    const link = document.querySelector('link[rel="manifest"]');
    return (await fetch(link.href)).json();
  });
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.start_url, '/');
  for (const size of [192, 512]) {
    const icon = manifest.icons.find(item => item.sizes === size + 'x' + size);
    assert.ok(icon);
    assert.deepEqual(await page.evaluate(async src => {
      const img = new Image();
      img.src = src;
      await img.decode();
      return [img.naturalWidth, img.naturalHeight];
    }, icon.src), [size, size]);
  }
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement.textContent.trim()), 'Skip to content');
  await page.keyboard.press('Enter');
  assert.equal(await main.evaluate(el => el === document.activeElement), true);
  await page.addScriptTag({ content: axe.source });
  const findings = new Map();
  let scans = 0;
  async function audit(label) {
    await page.evaluate(() => document.fonts.ready);
    const result = await page.evaluate(async () => {
      const { violations } = await window.axe.run(document, {
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] }
      });
      const issues = violations.map(v => [v.id, v.nodes[0].target, v.nodes[0].failureSummary]);
      if (document.documentElement.scrollWidth > innerWidth ||
          [...document.querySelectorAll('dialog[open]')].some(d => d.scrollWidth > d.clientWidth)) {
        issues.push(['horizontal overflow', innerWidth]);
      }
      return issues;
    });
    scans++;
    for (const issue of result) {
      const key = JSON.stringify(issue);
      if (!findings.has(key)) console.log(label, key);
      findings.set(key, label);
    }
  }

  for (const colorScheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme });
    await page.waitForFunction(scheme => document.documentElement.dataset.theme === scheme, colorScheme);
    for (const screen of ['Dashboard', 'Transactions', 'Students', 'Funds', 'Reports', 'Settings']) {
      await click(screen);
      for (const width of [320, 768, 1280]) {
        await page.setViewportSize({ width, height: 800 });
        await audit(screen + ' ' + colorScheme + ' ' + width);
      }
    }
    await click('Dashboard');
    await page.setViewportSize({ width: 320, height: 640 });
    for (const action of ['Add contribution', 'Record expense', 'Batch entry']) {
      await click('Quick actions');
      await dialog.getByRole('button', { name: action, exact: true }).click();
      await dialog.waitFor();
      await audit(action + ' ' + colorScheme);
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'hidden' });
    }
    await page.setViewportSize({ width: 1280, height: 800 });
  }
  await click('Students');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'page-title');
  await main.getByRole('combobox').selectOption('Class');
  assert.match(await main.innerText(), /₱250.00/);
  await click('Payment history for Ben');
  await audit('Student history');
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  assert.ok(await button('Payment history for Ben').evaluate(el => el === document.activeElement));

  await page.context().setOffline(true);
  await page.reload();
  await main.waitFor();
  assert.match(await main.innerText(), /₱190.00/);
  await click('Students');
  await main.getByRole('combobox').selectOption('Class');
  await click('Record payment for Ben');
  await dialog.getByText('Use outstanding amount', { exact: false }).click();
  await dialog.getByRole('button', { name: 'Add contribution', exact: true }).click();
  await dialog.waitFor({ state: 'hidden' });
  await page.reload();
  await main.waitFor();
  assert.match(await main.innerText(), /₱240.00/);
  await click('Transactions');
  assert.equal(await button('Actions for Ben').count(), 2);
  await button('Actions for Ben').first().click();
  await click('Delete');
  await click('Delete transaction');
  assert.equal(await button('Actions for Ben').count(), 1);
  await click('Undo');
  assert.equal(await button('Actions for Ben').count(), 2);
  await click('Settings');
  const download = page.waitForEvent('download');
  await click('Download backup');
  const file = await (await download).path();
  await click('Transactions');
  await click('Actions for Ana');
  await click('Delete');
  await click('Delete transaction');
  await click('Dashboard');
  assert.match(await main.innerText(), /₱90.00/);
  await click('Settings');
  await page.locator('input[type=file]').setInputFiles(file);
  await click('Replace records');
  await click('Dashboard');
  assert.match(await main.innerText(), /₱240.00/);
  console.log('Manifest, icons, keyboard focus, offline payment, undo and backup checks passed.');
  console.log(scans, 'scans;', findings.size, 'distinct findings');
  assert.deepEqual(errors, []);
  assert.equal(findings.size, 0);
} finally {
  await browser?.close();
  await server.close();
}
