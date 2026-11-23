'use strict';

// Requires a separately installed Playwright and the private offline preview.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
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
  const response = await page.goto(`http://127.0.0.1:4173${process.env.VINORYX_PREVIEW_PATH || '/app'}`, { waitUntil: 'domcontentloaded' });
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

test('missing original mountain asset remains explicitly unavailable', async () => {
  const response = await context.request.get('http://127.0.0.1:4173/presentation/mountain-stage-r51025.webp');
  assert.equal(response.status(), 404);
  assert.match(await response.text(), /Original mountain asset unavailable/);
});

test('candidate flags Ram warranty for manual verification without changing terms', {
  skip: process.env.VINORYX_PREVIEW_PATH !== '/candidate',
}, async () => {
  const cases = [
    { year: '2026', model: '1500', vehiclecondition: 'NEW', ownershipstatus: 'ORIGINAL' },
    { year: '2026', model: '1500', vehiclecondition: 'USED', ownershipstatus: 'SUBSEQUENT' },
    { year: '2026', model: '2500 Diesel', vehiclecondition: 'USED', ownershipstatus: 'SUBSEQUENT' },
    { year: '2026', model: '1500 BEV', vehiclecondition: 'NEW', ownershipstatus: 'ORIGINAL' },
    { year: '2026', model: 'ProMaster Fleet', vehiclecondition: 'NEW', ownershipstatus: 'ORIGINAL' },
    { year: '2025', model: '1500', vehiclecondition: 'NEW', ownershipstatus: 'ORIGINAL' },
    { year: '2027', model: '1500', vehiclecondition: 'USED', ownershipstatus: 'CPO' },
    { year: '2026', model: '1500', vehiclecondition: 'USED', ownershipstatus: 'SUBSEQUENT', inservice: '2010-01-01', odometer: '250000' },
  ];
  await page.evaluate(() => { window.__warrantyTestOriginal = { ...state.form }; });
  try {
    for (const vehicle of cases) {
      const terms = await page.evaluate(vehicle => {
        Object.assign(state.form, vehicle, { make: 'Ram', basicyears: '36', basicmiles: '36000', poweryears: '60', powermiles: '60000' });
        v52RenderManagerAudit();
        return [state.form.basicyears, state.form.basicmiles, state.form.poweryears, state.form.powermiles];
      }, vehicle);
      const warning = manager.locator('#vxHistoricalRamReview');
      const details = manager.locator('#vxHistoricalReviewDetails');
      if (!await details.evaluate(element => element.open)) await details.locator('summary').click();
      await warning.waitFor({ state: 'visible' });
      assert.match(await warning.textContent(), /Needs warranty verification/);
      assert.match(await warning.textContent(), /customer presentation may still show unverified defaults/);
      assert.equal((await warning.textContent()).includes('2026 original-owner retail'), vehicle.year === '2026');
      assert.deepEqual(terms, ['36', '36000', '60', '60000']);
    }
    await page.evaluate(() => { state.form.make = 'Toyota'; v52RenderManagerAudit(); });
    assert.equal(await manager.locator('#vxHistoricalRamReview').isHidden(), true);
    assert.equal(await page.locator('#vxHistoricalRamReview').count(), 0);
  } finally {
    await page.evaluate(() => { state.form = window.__warrantyTestOriginal; delete window.__warrantyTestOriginal; v52RenderManagerAudit(); });
  }
});

test('historical Ram review before and after use the same fictional inputs', {
  skip: process.env.VINORYX_PREVIEW_PATH !== '/candidate',
}, async () => {
  for (const [route, label] of [['/app', 'before'], ['/candidate', 'after']]) {
    const isolated = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    try {
      await isolated.route('**/*', request =>
        new URL(request.request().url()).origin === 'http://127.0.0.1:4173' ? request.continue() : request.abort());
      const current = await isolated.newPage();
      await current.goto('http://127.0.0.1:4173' + route);
      await current.waitForFunction(() => typeof v52RenderManagerAudit === 'function' && typeof v38Manager !== 'undefined' && v38Manager?.document?.querySelector('#v38Summary'));
      await current.evaluate(() => {
        v41SetContact('manager', 'Fictional Manager');
        v41SetContact('customer', 'Fictional Customer');
        Object.assign(state.form, { make: 'Ram', year: '2026', model: '1500', vehiclecondition: 'NEW', ownershipstatus: 'ORIGINAL' });
        v52RenderManagerAudit();
      });
      const frame = (await Promise.all(current.frames().map(async item =>
        await item.locator('#vxManagerScreenshotFile').count() ? item : null))).find(Boolean);
      assert.ok(frame);
      const warning = frame.locator('#vxHistoricalRamReview');
      if (label === 'before') assert.equal(await warning.count(), 0);
      else {
        await frame.locator('#vxHistoricalReviewDetails summary').click();
        await warning.waitFor({ state: 'visible' });
        const box = await warning.boundingBox();
        assert.ok(box && box.y >= 0 && box.y + box.height <= 900);
      }
      if (process.env.VINORYX_SCREENSHOT_DIR) {
        await current.screenshot({ path: path.join(process.env.VINORYX_SCREENSHOT_DIR, 'ram-' + label + '.png') });
      }
    } finally {
      await isolated.close();
    }
  }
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

test('review stays actionable in Manager while the customer view and controller remain separate', {
  skip: process.env.VINORYX_PREVIEW_PATH !== '/candidate',
}, async () => {
  const isolated = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  try {
    await isolated.route('**/*', route =>
      new URL(route.request().url()).origin === 'http://127.0.0.1:4173' ? route.continue() : route.abort());
    const current = await isolated.newPage();
    await current.goto('http://127.0.0.1:4173/candidate');
    await current.waitForFunction(() => typeof v38Manager !== 'undefined' && v38Manager?.document?.querySelector('#vxManagerScreenshotFile'));
    const controls = (await Promise.all(current.frames().map(async frame =>
      await frame.locator('#vxManagerScreenshotFile').count() ? frame : null))).find(Boolean);
    assert.ok(controls);
    await current.evaluate(() => {
      v41SetContact('customer', 'Fictional Customer');
      Object.assign(state.form, { year: '2026', make: 'Ram', model: '1500' });
      Object.assign(v34Deal.facts, {
        customer: 'Fictional Customer', year: '2026', make: 'Ram', model: '1500',
        term: 72, apr: 5.75, basePayment: 620.71, payment: 701.93, productTotal: 2427.61,
        vxPaymentOptionsNeedReview: true,
        vxFinanceEvidence: {
          basePayment: [{ origin: 'captured', value: 620.71 }],
          payment: [{ origin: 'captured', value: 701.93 }],
        },
      });
      const row = v34Deal.products[0];
      Object.assign(row, { source: 'Darwin screenshot', price: 927.61, vxHistoricalCapturedMonthly: 81.21 });
      v52RenderManagerAudit();
    });
    const capture = controls.locator('#vxHistoricalCaptureStatus');
    await capture.waitFor({ state: 'visible' });
    for (const key of ['customer', 'vehicle', 'finance', 'products']) {
      assert.equal(await capture.locator(`[data-capture-key="${key}"]`).getAttribute('data-capture-state'), 'review');
    }
    assert.equal(await capture.locator('[data-capture-key="store"]').getAttribute('data-capture-state'), 'missing');
    await current.evaluate(() => {
      globalThis.VXStoreDirectory = { ...VXStoreDirectory, rows: [{ id: 'TEST-STORE', region: 'Fictional Region' }] };
      globalThis.v50GetStore = () => 'TEST-STORE';
      v52RenderManagerAudit();
    });
    assert.equal(await capture.locator('[data-capture-key="store"]').getAttribute('data-capture-state'), 'review');
    assert.match(await capture.locator('[data-capture-key="store"]').getAttribute('aria-label'), /verify they match this deal/i);
    assert.equal(await capture.locator('.vx-capture-detail').first().isVisible(), false);
    await capture.getByRole('button', { name: 'Show capture details' }).click();
    assert.equal(await capture.locator('.vx-capture-detail').first().isVisible(), true);

    const details = controls.locator('#vxHistoricalReviewDetails');
    const summary = details.locator('summary');
    assert.match(await summary.innerText(), /payment options.*payment difference.*product total and selection.*warranty/i);
    const summaryBox = await summary.boundingBox();
    assert.ok(summaryBox && summaryBox.y >= 0 && summaryBox.y + summaryBox.height <= 900,
      'collapsed review summary must be visible in the Manager viewport');
    assert.equal(await controls.locator('#vxHistoricalQuoteReview').isVisible(), false);
    await summary.click();
    assert.match(await controls.locator('#vxHistoricalQuoteReview').innerText(), /\$81\.22.*\$81\.21.*\$0\.01/);
    assert.match(await controls.locator('#vxHistoricalPaymentOptionsReview').innerText(), /not imported/);
    assert.match(await controls.locator('#vxHistoricalProductTotalReview').innerText(), /\$2,427\.61.*do not establish purchase/);
    await summary.click();
    assert.match(await summary.innerText(), /payment difference/);
    assert.deepEqual(await current.evaluate(() => [
      v34Deal.facts.basePayment, v34Deal.facts.payment, v34Deal.facts.productTotal,
      v34Deal.products[0].price,
    ]), [620.71, 701.93, 2427.61, 927.61]);

    await current.setViewportSize({ width: 1366, height: 768 });
    const popupPromise = current.waitForEvent('popup');
    await controls.getByRole('button', { name: 'Launch presentation', exact: true }).click();
    const customer = await popupPromise;
    await customer.waitForFunction(() => document.body?.textContent.includes('Fictional Customer'));
    assert.equal(await customer.locator('#vxHistoricalCaptureStatus, #vxHistoricalReviewDetails, #v41ManagerMessage').count(), 0);
    assert.doesNotMatch(await customer.locator('body').innerText(), /payment options detected|review captured quote|Needs warranty verification/i);

    await current.evaluate(() => { v38Notice = 'TypeError: fictional internal warning'; v38RenderBoard(); });
    await controls.locator('#v38ShowMenu').click();
    await current.waitForFunction(() => document.querySelector('.v38-review-alert')?.textContent.includes('fictional internal warning'));
    await customer.waitForFunction(() => document.querySelector('#v34Menu:not([hidden])'));
    assert.equal(await customer.locator('.v38-review-alert').count(), 0);
    assert.doesNotMatch(await customer.locator('body').innerText(), /fictional internal warning|TypeError/);
    assert.match(await customer.locator('.v43-tier-payment').first().innerText(), /estimate|review|confirm/i);

    await current.evaluate(() => VXCustomerWindow.showStandby('TypeError: fictional failure\\n at internal-recovery.js:10'));
    await customer.waitForFunction(() => document.querySelector('#vxCustomerStandby:not([hidden])'));
    assert.doesNotMatch(await customer.locator('body').innerText(), /TypeError|internal-recovery|fictional failure/);
    assert.match(await controls.locator('#v41ManagerMessage').innerText(), /standby.*check presentation status/i);
    await current.evaluate(() => VXCustomerWindow.sync());
    const next = controls.locator('#v39Next');
    await next.scrollIntoViewIfNeeded();
    await next.click();
    assert.equal(await next.isEnabled(), true);
    assert.match(await summary.innerText(), /payment options.*payment difference/i);
    await customer.close();
  } finally {
    await isolated.close();
  }
});

test('preview blocks external windows in the Manager frame', async () => {
  await page.waitForTimeout(600);
  assert.equal(await manager.evaluate(() => window.open('https://example.invalid/') === null), true);
  assert.equal(blocked, 0);
});

test('recalling the active deal preserves its latest edit through auto-save', async () => {
  const name = manager.getByRole('textbox', { name: 'Buyer / customer name' });
  await manager.locator('#vxNewDeal').click();
  await name.fill('Fictional Saved Customer');
  await manager.locator('#v49DealNumber').fill('TEST-001');
  await manager.getByRole('button', { name: 'Save deal', exact: true }).click();
  assert.equal(await manager.evaluate(() => Object.values(localStorage).some(value => value.includes('Fictional Saved Customer'))), true);
  await name.fill('Fictional Changed Customer');
  await manager.getByRole('button', { name: 'Recall #', exact: true }).click();
  await manager.waitForFunction(() => document.querySelector('#v49DealStatus').textContent.includes('Recalled'));
  assert.equal(await name.inputValue(), 'Fictional Changed Customer');
  assert.equal(await manager.evaluate(() => Object.values(localStorage).some(value => value.includes('Fictional Changed Customer'))), true);
});

test('recall restores a saved fictional deal after switching deals', async () => {
  const name = manager.getByRole('textbox', { name: 'Buyer / customer name' });
  const number = manager.locator('#v49DealNumber');
  const premium = manager.getByRole('checkbox', { name: 'Include Vehicle Service Contract / ESC in Premium' });
  const preferred = manager.getByRole('checkbox', { name: 'Include GAP in Preferred' });
  await manager.locator('#vxNewDeal').click();
  await name.fill('Fictional Saved Customer');
  for (const [field, value] of [['year', '2023'], ['make', 'Toyota'], ['model', 'Camry']]) {
    await manager.locator(`[data-vx-vehicle-field="${field}"]`).fill(value);
  }
  await number.focus();
  await page.waitForTimeout(300);
  for (const [field, value] of [['term', '72'], ['apr', '5.75'], ['basePayment', '620.71']]) {
    const input = manager.locator(`[data-v38-struct="${field}"]`);
    await input.fill(value);
    assert.equal(await input.inputValue(), value, `${field} was not entered before saving`);
  }
  await premium.setChecked(true);
  await preferred.setChecked(true);
  await number.fill('TEST-A');
  await manager.getByRole('button', { name: 'Save deal', exact: true }).click();
  assert.match(await manager.locator('#v49DealStatus').textContent(), /Saved.*#TEST-A/);

  await manager.locator('#vxNewDeal').click();
  await name.fill('Fictional Other Customer');
  await number.fill('TEST-B');
  await manager.getByRole('button', { name: 'Save deal', exact: true }).click();
  assert.match(await manager.locator('#v49DealStatus').textContent(), /Saved.*#TEST-B/);
  await number.fill('TEST-A');
  await manager.getByRole('button', { name: 'Recall #', exact: true }).click();
  await manager.waitForFunction(() => document.querySelector('#v49DealStatus').textContent.includes('Recalled') && document.querySelector('#v49DealStatus').textContent.includes('#TEST-A'), null, { timeout: 15000 });
  assert.equal(await name.inputValue(), 'Fictional Saved Customer');
  for (const [field, value] of [['year', '2023'], ['make', 'Toyota'], ['model', 'Camry']]) {
    assert.equal(await manager.locator(`[data-vx-vehicle-field="${field}"]`).inputValue(), value);
  }
  for (const [field, value] of [['term', '72'], ['apr', '5.75'], ['basePayment', '620.71']]) {
    assert.equal(await manager.locator(`[data-v38-struct="${field}"]`).inputValue(), value);
  }
  assert.equal(await premium.isChecked(), true);
  assert.equal(await preferred.isChecked(), true);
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

test('historical Queue continues detecting synthetic capture after compact and acknowledgement', async () => {
  const queue = (await Promise.all(page.frames().map(async frame =>
    (await frame.title().catch(() => '')) === 'Queue Alert' ? frame : null))).find(Boolean);
  assert.ok(queue, 'Queue Alert frame did not render');
  if (await queue.locator('body').evaluate(body => body.classList.contains('compact'))) {
    await queue.locator('#restore').click();
  }
  await queue.locator('#phoneEnabled').uncheck();
  assert.equal(await queue.locator('#sensitivity').inputValue(), 'high');
  await queue.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 240;
    const context = canvas.getContext('2d');
    let stage = 0;
    const draw = () => {
      context.fillStyle = '#303030';
      context.fillRect(0, 0, canvas.width, canvas.height);
      if (stage) {
        context.fillStyle = stage === 1 ? '#ffffff' : stage === 2 ? '#f02020' : '#20f020';
        context.fillRect(80, 80, 8, 8);
      }
    };
    draw();
    const stream = canvas.captureStream(15);
    const timer = setInterval(draw, 70);
    Object.defineProperty(navigator.mediaDevices, 'getDisplayMedia', {
      configurable: true,
      value: async () => stream,
    });
    window.__queueFixture = {
      setStage(value) { stage = value; draw(); },
      cleanup() { clearInterval(timer); stream.getTracks().forEach(track => track.stop()); },
    };
  });
  try {
    await queue.locator('#arm').click();
    await queue.waitForFunction(() => document.querySelector('#statusText').textContent === 'Watching', null, { timeout: 15000 });
    await queue.locator('#areaEditor summary').click();
    for (const [id, value] of [['cropX', '60'], ['cropY', '60'], ['cropWidth', '100'], ['cropHeight', '100']]) {
      await queue.locator(`#${id}`).fill(value);
    }
    await queue.locator('#applyArea').click();
    assert.match(await queue.locator('#currentArea').textContent(), /100 × 100 px · X 60, Y 60/);
    await queue.waitForFunction(() => document.querySelector('#statusText').textContent === 'Watching', null, { timeout: 15000 });
    const delays = [];
    async function change(stage, expectedCount) {
      const start = Date.now();
      await queue.evaluate(value => window.__queueFixture.setStage(value), stage);
      await queue.waitForFunction(count => Number(document.querySelector('#eventCount').textContent) >= count, expectedCount, { timeout: 10000 });
      delays.push(Date.now() - start);
      assert.equal(Number(await queue.locator('#eventCount').textContent()), expectedCount);
    }
    await change(1, 1);
    await queue.locator('#compactToggle').click();
    assert.equal(await queue.locator('body').evaluate(body => body.classList.contains('compact')), true);
    await queue.locator('#compactSilence').click();
    assert.match(await queue.locator('#ringFeedback').textContent(), /Monitoring and future alerts continue/);
    await change(2, 2);
    await queue.locator('#restore').click();
    assert.equal(await queue.locator('body').evaluate(body => body.classList.contains('compact')), false);
    await change(3, 3);
    assert.equal(await queue.locator('#statusText').textContent(), 'Watching');
    await queue.locator('#stop').click();
    assert.equal(await queue.locator('#statusText').textContent(), 'Stopped');
    console.log(`Synthetic Queue detection delays (ms): ${delays.join(', ')}`);
  } finally {
    await queue.evaluate(() => window.__queueFixture.cleanup());
  }
});

test('missing offline OCR runtime reports failure without changing the fictional deal', async () => {
  const name = manager.getByRole('textbox', { name: 'Buyer / customer name' });
  const payment = manager.getByRole('spinbutton', { name: 'Base payment ($)' });
  await name.fill('Fictional OCR Customer');
  await payment.fill('620.71');
  const png = await manager.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 500;
    canvas.height = 200;
    const context = canvas.getContext('2d');
    context.fillStyle = 'white';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = 'black';
    context.font = '22px Arial';
    context.fillText('Fictional Customer', 15, 60);
    return canvas.toDataURL('image/png').split(',')[1];
  });
  await manager.locator('#vxManagerScreenshotFile').setInputFiles({
    name: 'fictional.png',
    mimeType: 'image/png',
    buffer: Buffer.from(png, 'base64'),
  });
  const warning = manager.locator('#v41ManagerMessage');
  await manager.waitForFunction(() => document.querySelector('#v41ManagerMessage').textContent.includes('Screenshot not applied: The secure OCR engine could not load'), null, { timeout: 15000 });
  assert.match(await warning.textContent(), /Screenshot not applied: The secure OCR engine could not load/);
  assert.equal(await name.inputValue(), 'Fictional OCR Customer');
  assert.equal(await payment.inputValue(), '620.71');
});

test('historical OCR image preparation handles requested synthetic dimensions', async () => {
  const results = await page.evaluate(async () => {
    const sizes = [[1920, 1080], [3440, 1440], [3440, 1140]];
    const output = [];
    for (const [width, height] of sizes) {
      const source = document.createElement('canvas');
      source.width = width;
      source.height = height;
      const ctx = source.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = '#000';
      ctx.font = '32px sans-serif';
      ctx.fillText('Fictional test image', 50, 80);
      const blob = await new Promise(resolve => source.toBlob(resolve, 'image/png'));
      const started = performance.now();
      const image = await v20ImageForOCR(new File([blob], 'fictional.png', { type: 'image/png' }));
      output.push({ width, height, outputWidth: image.width, outputHeight: image.height, ms: Math.round(performance.now() - started) });
    }
    return output;
  });
  for (const result of results) {
    assert.ok(result.outputWidth > 0 && result.outputHeight > 0);
    assert.ok(result.outputWidth <= 3800 && result.outputHeight <= 4096);
    assert.ok(result.outputWidth * result.outputHeight <= 8 * 1024 * 1024 + 4096);
    assert.ok(Math.abs(result.outputHeight - result.height * result.outputWidth / result.width) < 1);
  }
  console.log('Synthetic OCR image preparation:', JSON.stringify(results));
});

test('candidate keeps the Manager product controls in one usable lane', {
  skip: process.env.VINORYX_PREVIEW_PATH !== '/candidate'
}, async () => {
  for (const width of [1440, 1024, 768]) {
    await page.setViewportSize({ width, height: 900 });
    const layout = await manager.locator('#v38ManagerProducts').evaluate(grid => {
      const rows = [...grid.querySelectorAll('.p-row')];
      return {
        direction: getComputedStyle(grid).flexDirection,
        rows: rows.map(row => {
          const name = row.querySelector('.vx-product-name').getBoundingClientRect();
          const price = row.querySelector('.v47-price-tax').getBoundingClientRect();
          return { nameRight: name.right, priceLeft: price.left, height: row.getBoundingClientRect().height };
        })
      };
    });
    assert.equal(layout.direction, 'column');
    assert.ok(layout.rows.length >= 9);
    for (const row of layout.rows) {
      assert.ok(row.height > 0);
      assert.ok(row.nameRight <= row.priceLeft, `product name overlaps price at ${width}px`);
    }
  }
  await page.setViewportSize({ width: 1440, height: 900 });
});

test('owner concept remains an explicitly non-integrated private design preview', {
  skip: !fs.existsSync(path.join(__dirname, '..', '.vinoryx-private-recovery', 'VINORYX_OWNER_CONCEPT_PREVIEW.html')),
}, async () => {
  const concept = await context.newPage();
  try {
    const response = await concept.goto('http://127.0.0.1:4173/concept');
    assert.equal(response.status(), 200);
    assert.match(response.headers()['content-security-policy'], /connect-src 'none'/);
    assert.match(await concept.title(), /Concept Only/);
    for (const [label, id] of [
      ['Website', 'website'], ['Manager Controls', 'manager'], ['Opening Slide', 'welcome'],
      ['Coverage Slide', 'coverage'], ['Customer Menu', 'menu'], ['Queue Alert', 'queue'],
      ['Admin Hub', 'admin'], ['OCR Intelligence', 'ocr'],
    ]) {
      await concept.getByRole('navigation').getByRole('button', { name: label, exact: true }).click();
      assert.equal(await concept.locator(`#${id}`).isVisible(), true);
    }
    await concept.getByRole('navigation').getByRole('button', { name: 'Queue Alert', exact: true }).click();
    await concept.locator('#watch').click();
    assert.match(await concept.locator('#qstate').textContent(), /demo/);
    assert.match(await concept.locator('#queue').textContent(), /not a working capture tool/);
  } finally {
    await concept.close();
  }
});
