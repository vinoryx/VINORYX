'use strict';

// Requires a separately installed Playwright and the private offline preview.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

let browser, context, page, manager;
let blocked = 0;

before(async () => {
  browser = await chromium.launch({ headless: true });
  context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.route('**/*', route => {
    if (new URL(route.request().url()).origin === 'http://127.0.0.1:4173') return route.continue();
    blocked += 1;
    return route.abort();
  });
  page = await context.newPage();
  const response = await page.goto('http://127.0.0.1:4173/app', { waitUntil: 'domcontentloaded' });
  assert.equal(response.status(), 200);
  assert.match(response.headers()['content-security-policy'], /connect-src 'none'/);
  for (let attempt = 0; attempt < 50 && !manager; attempt += 1) {
    for (const frame of page.frames()) {
      if (await frame.evaluate(() => document.body?.innerText.includes('Protection packages')).catch(() => false)) {
        manager = frame;
        break;
      }
    }
    if (!manager) await page.waitForTimeout(100);
  }
  assert.ok(manager, 'Manager frame did not render');
});

after(async () => {
  if (browser) await browser.close();
});

test('historical Manager, OCR controls, package lanes and Queue controls render', async () => {
  assert.match(await manager.title(), /R5\.10\.30-rc\.7/);
  assert.equal(await manager.getByRole('button', { name: /Paste screenshot/ }).count(), 1);
  assert.equal(await manager.getByRole('button', { name: 'Choose file', exact: true }).count(), 1);
  for (const name of ['Premium', 'Preferred', 'Value']) {
    assert.equal(await manager.getByRole('checkbox', {
      name: `Include Vehicle Service Contract / ESC in ${name}`,
    }).count(), 1);
  }
  const queue = page.frames().find(frame => frame.name().includes('queue')) ||
    (await Promise.all(page.frames().map(async frame =>
      (await frame.title().catch(() => '')) === 'Queue Alert' ? frame : null))).find(Boolean);
  assert.ok(queue, 'Queue Alert frame did not render');
  assert.equal(await queue.getByRole('button', { name: 'Start watching' }).count(), 1);
});

test('manual product package selection and finance fields accept fictional values', async () => {
  const premium = manager.getByRole('checkbox', { name: 'Include Vehicle Service Contract / ESC in Premium' });
  const initial = await premium.isChecked();
  await premium.setChecked(!initial);
  assert.equal(await premium.isChecked(), !initial);
  await premium.setChecked(initial);
  const payment = manager.getByRole('spinbutton', { name: 'Base payment ($)' });
  await payment.fill('620.71');
  assert.equal(await payment.inputValue(), '620.71');
  await manager.getByText('Product tax settings', { exact: true }).click();
  const tax = manager.locator('#v47TaxRate');
  await tax.fill('6.25');
  assert.equal(await tax.inputValue(), '6.25');
});

test('Group 1 customer presentation opens with the fictional customer', async () => {
  await manager.getByRole('textbox', { name: 'Buyer / customer name' }).fill('Fictional Customer');
  const popupPromise = page.waitForEvent('popup');
  await manager.getByRole('button', { name: 'Launch presentation', exact: true }).click();
  const popup = await popupPromise;
  await popup.waitForFunction(() => document.body && document.body.textContent.includes('Fictional Customer'));
  assert.match(await popup.title(), /Customer Presentation.*R5\.10\.30-rc\.7/);
  assert.equal((await popup.locator('body').textContent()).includes('Congratulations'), true);
  await popup.close();
});

test('preview blocks external windows in the Manager frame', async () => {
  await page.waitForTimeout(600);
  assert.equal(await manager.evaluate(() => window.open('https://example.invalid/') === null), true);
  assert.equal(blocked, 0);
});

test('saved customer is restored by Recall #', { todo: 'Historical export currently does not restore this fictional customer in the offline preview' }, async () => {
  const name = manager.getByRole('textbox', { name: 'Buyer / customer name' });
  await name.fill('Fictional Saved Customer');
  await manager.locator('#v49DealNumber').fill('TEST-001');
  await page.waitForTimeout(500);
  await manager.getByRole('button', { name: 'Save deal', exact: true }).click();
  await page.waitForTimeout(300);
  assert.equal(await manager.evaluate(() => Object.values(localStorage).some(value => value.includes('Fictional Saved Customer'))), true);
  await name.fill('Fictional Changed Customer');
  await page.waitForTimeout(500);
  await manager.getByRole('button', { name: 'Recall #', exact: true }).click();
  await page.waitForTimeout(800);
  assert.equal(await name.inputValue(), 'Fictional Saved Customer');
});

test('open customer presentation reflects a subsequent name change', async () => {
  const name = manager.getByRole('textbox', { name: 'Buyer / customer name' });
  await name.fill('Fictional Initial Customer');
  const popupPromise = page.waitForEvent('popup');
  await manager.getByRole('button', { name: 'Launch presentation', exact: true }).click();
  const popup = await popupPromise;
  await popup.waitForFunction(() => document.body && document.body.textContent.includes('Fictional Initial Customer'));
  await name.fill('Fictional Updated Customer');
  await page.waitForTimeout(1200);
  assert.equal((await popup.locator('body').textContent()).includes('Fictional Updated Customer'), true);
  await popup.close();
});
