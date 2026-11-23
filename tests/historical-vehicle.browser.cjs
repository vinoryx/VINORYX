'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');
const { prepareHtml, csp } = require('../scripts/recovery-preview.cjs');
const { prepareCandidate } = require('../scripts/historical-candidate.cjs');

async function openReference(browser, candidate = true) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const baseline = prepareHtml();
  const html = candidate ? prepareCandidate(baseline) : baseline;
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin === 'http://vinoryx.invalid' && url.pathname === '/candidate') {
      return route.fulfill({ status: 200, contentType: 'text/html', headers: { 'Content-Security-Policy': csp }, body: html });
    }
    return route.abort();
  });
  const page = await context.newPage();
  await page.goto('http://vinoryx.invalid/candidate');
  await page.waitForFunction(() => typeof VXVinIdentity !== 'undefined' && v38Manager?.document?.querySelector('#vxManagerScreenshotFile'));
  const manager = (await Promise.all(page.frames().map(async frame =>
    await frame.locator('#vxManagerScreenshotFile').count() ? frame : null))).find(Boolean);
  assert.ok(manager);
  return { context, page, manager };
}

test('historical customer cover uses scenic fallback and labels missing photo', async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const { context, page, manager } = await openReference(browser);
    await page.evaluate(() => {
      v41SetContact('manager', 'Fictional Manager');
      v41SetContact('customer', 'Fictional Customer');
      VXVinIdentity.saveManual({ year: '2023', make: 'Toyota', model: 'Camry', trim: '' });
    });

    const popupPromise = page.waitForEvent('popup');
    await manager.getByRole('button', { name: 'Launch presentation', exact: true }).click();
    const customer = await popupPromise;
    await customer.waitForFunction(() => document.body?.textContent.includes('Fictional Customer'));
    await customer.waitForFunction(() => document.querySelector('#liveSlideFrame svg'));
    await customer.getByText('Vehicle photo unavailable').waitFor();
    await customer.waitForFunction(() => document.querySelector('#vxOemClean img')?.naturalWidth > 0);
    if (process.env.VINORYX_EVIDENCE_DIR) {
      await customer.screenshot({ path: path.join(process.env.VINORYX_EVIDENCE_DIR, 'customer-after.png') });
    }
    assert.equal(await customer.locator('[data-vx-photo-unavailable]').count(), 1);
    assert.equal(await customer.locator('[data-vx-scenic-background="silver-mountains"]').count(), 1);
    await context.close();
  } finally {
    await browser.close();
  }
});

test('mocked VIN corrects captured vehicle and preserves manual correction', async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const { context, page, manager } = await openReference(browser);
    await page.evaluate(async () => {
      globalThis.vpicFetch = async () => [{ ModelYear: '2003', Make: 'Honda', Model: 'Accord', ErrorCode: '0' }];
      await v20ApplyDeal({ customer: 'Fictional Customer', vin: '1HGCM82633A004352', year: '2003', make: 'Honda', model: 'Civic', vehiclecondition: 'USED' });
      await VXVinIdentity.retry();
    });
    const result = await page.evaluate(() => ({
      form: { year: state.form.year, make: state.form.make, model: state.form.model },
      facts: { year: v34Deal.facts.year, make: v34Deal.facts.make, model: v34Deal.facts.model },
      comparison: VXVinIdentity.comparison(),
    }));
    assert.equal(result.form.model, 'Accord');
    assert.deepEqual(result.facts, result.form);
    assert.match(result.comparison, /Civic.*Accord/i);
    assert.match(await manager.locator('[data-vx-vin-comparison]').textContent(), /Civic.*Accord/i);
    assert.equal(await manager.locator('[data-vx-vehicle-field="year"]').inputValue(), '2003');
    assert.match(await manager.locator('[data-vx-vehicle-field="make"]').inputValue(), /Honda/i);
    assert.equal(await manager.locator('[data-vx-vehicle-field="model"]').inputValue(), 'Accord');
    const popupPromise = page.waitForEvent('popup');
    await manager.getByRole('button', { name: 'Launch presentation', exact: true }).click();
    const customer = await popupPromise;
    await customer.waitForFunction(() => document.body?.textContent.includes('Accord'));
    assert.doesNotMatch(await customer.locator('body').innerText(), /Screenshot mismatch|VIN details need review/i);
    await page.evaluate(() => VXVinIdentity.saveManual({ year: '2003', make: 'Honda', model: 'Accord Coupe', trim: '' }));
    await customer.waitForFunction(() => document.body?.textContent.includes('Accord Coupe'));
    assert.equal(await page.evaluate(() => state.form.model), 'Accord Coupe');
    assert.equal(await page.evaluate(() => v34Deal.facts.model), 'Accord Coupe');
    await context.close();
  } finally {
    await browser.close();
  }
});

test('invalid check digit and failed decode remain staff review, without replacing captured values', async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const { context, page, manager } = await openReference(browser);
    const invalid = await page.evaluate(async () => {
      globalThis.__vinCalls = 0;
      globalThis.vpicFetch = async () => { globalThis.__vinCalls++; throw new Error('fictional unavailable'); };
      try { await VXVinIdentity.setVIN('1HGCM82643A004352'); return ''; }
      catch (error) { return error.message; }
    });
    assert.match(invalid, /check digit/i);
    assert.equal(await page.evaluate(() => globalThis.__vinCalls), 0);
    const invalidImport = await page.evaluate(async () => {
      try {
        await v20ApplyDeal({ customer: 'Fictional Customer', vin: '1HGCM82643A004352', year: '2003', make: 'Honda', model: 'Civic', vehiclecondition: 'USED' });
        return '';
      } catch (error) { return error.message; }
    });
    assert.match(invalidImport, /captured VIN.*check digit/i);
    assert.equal(await page.evaluate(() => state.form.vin || ''), '');
    await page.evaluate(() => { state.form.vin = '1HGCM82643A004352'; VXVinIdentity.refresh(); });
    assert.equal(await page.evaluate(() => VXVinIdentity.snapshot().status), 'invalid');
    assert.match(await manager.locator('[data-vx-vin-summary]').textContent(), /check digit/i);
    assert.equal(await page.evaluate(() => globalThis.__vinCalls), 0);
    await page.evaluate(() => VXVinIdentity.saveManual({ year: '2003', make: 'Honda', model: 'Civic', trim: '' }));
    assert.match(await manager.locator('[data-vx-vin-state]').textContent(), /check the VIN/i);
    assert.match(await manager.locator('[data-vx-vin-summary]').textContent(), /check digit.*corrections remain saved/i);
    assert.equal(await page.evaluate(() => VXDealSession.newDeal()), true);
    await page.evaluate(async () => {
      await v20ApplyDeal({ customer: 'Fictional Customer', vin: '1HGCM82633A004352', year: '2003', make: 'Honda', model: 'Civic', vehiclecondition: 'USED' });
      await VXVinIdentity.retry();
    });
    const result = await page.evaluate(() => ({ form: state.form.model, facts: v34Deal.facts.model, record: VXVinIdentity.snapshot() }));
    assert.equal(result.form, 'Civic');
    assert.equal(result.facts, 'Civic');
    assert.equal(result.record.status, 'unavailable');
    assert.match(await manager.locator('[data-vx-vin-state]').textContent(), /not confirmed/i);
    assert.match(await manager.locator('[data-vx-vin-summary]').textContent(), /unavailable/i);
    await page.evaluate(() => VXVinIdentity.saveManual({ year: '2003', make: 'Honda', model: 'Civic Coupe', trim: '' }));
    assert.match(await manager.locator('[data-vx-vin-summary]').textContent(), /unavailable/i);
    await page.evaluate(async () => {
      globalThis.vpicFetch = async () => [{ ModelYear: '2003', Make: 'Honda', Model: 'Accord', ErrorCode: '6' }];
      await VXVinIdentity.retry();
    });
    assert.match(await manager.locator('[data-vx-vin-summary]').textContent(), /partial.*confirm/i);
    assert.equal(await page.evaluate(() => state.form.model), 'Civic Coupe');
    await context.close();
  } finally {
    await browser.close();
  }
});

test('delayed decode cannot overwrite a different vehicle or a manual correction', async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const { context, page } = await openReference(browser);
    const vinB = await page.evaluate(() => {
      const base = '1HGCM82603A004353';
      return base.slice(0, 8) + v35CheckDigit(base) + base.slice(9);
    });
    await page.evaluate(() => {
      globalThis.vpicFetch = async request => {
        if (request.includes('1HGCM82633A004352')) return new Promise(resolve => { globalThis.__finishFirst = resolve; });
        return [{ ModelYear: '2004', Make: 'Honda', Model: 'Civic', ErrorCode: '0' }];
      };
      globalThis.__first = VXVinIdentity.setVIN('1HGCM82633A004352');
    });
    await page.waitForFunction(() => typeof globalThis.__finishFirst === 'function');
    assert.equal(await page.evaluate(() => VXDealSession.newDeal()), true);
    await page.evaluate(vin => VXVinIdentity.setVIN(vin), vinB);
    await page.evaluate(async () => {
      globalThis.__finishFirst([{ ModelYear: '2003', Make: 'Honda', Model: 'Accord', ErrorCode: '0' }]);
      await globalThis.__first;
    });
    assert.deepEqual(await page.evaluate(() => [state.form.vin, state.form.year, state.form.model]), [vinB, '2004', 'Civic']);

    await page.evaluate(() => {
      globalThis.vpicFetch = async () => new Promise(resolve => { globalThis.__finishManual = resolve; });
      globalThis.__manualRequest = VXVinIdentity.retry();
    });
    await page.waitForFunction(() => typeof globalThis.__finishManual === 'function');
    await page.evaluate(async () => {
      VXVinIdentity.saveManual({ year: '2004', make: 'Honda', model: 'Civic Coupe', trim: '' });
      globalThis.__finishManual([{ ModelYear: '2004', Make: 'Honda', Model: 'Civic', ErrorCode: '0' }]);
      await globalThis.__manualRequest;
    });
    assert.equal(await page.evaluate(() => state.form.model), 'Civic Coupe');
    assert.equal(await page.evaluate(() => v34Deal.facts.model), 'Civic Coupe');
    await context.close();
  } finally {
    await browser.close();
  }
});

test('manual model photo remains scoped to exact vehicle identity', async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const { context, page, manager } = await openReference(browser);
    await page.evaluate(() => {
      v41SetContact('customer', 'Fictional Customer');
      VXVinIdentity.saveManual({ year: '2023', make: 'Toyota', model: 'Camry', trim: '' });
      const image = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/aN8AAAAASUVORK5CYII=';
      localStorage.setItem('vinoryx.model-photo.v1.' + VXModelPhotos.modelKey(state.form), image);
    });

    const popupPromise = page.waitForEvent('popup');
    await manager.getByRole('button', { name: 'Launch presentation', exact: true }).click();
    const customer = await popupPromise;
    await customer.waitForFunction(() => document.querySelector('.vx-model-photo img[src^="data:image/png"]')?.naturalWidth > 0);
    assert.equal(await customer.locator('[data-vx-photo-unavailable]').count(), 0);
    await page.evaluate(() => VXVinIdentity.saveManual({ year: '2023', make: 'Toyota', model: 'Corolla', trim: '' }));
    await customer.waitForFunction(() => document.body.textContent.includes('Corolla'));
    await customer.waitForSelector('[data-vx-photo-unavailable]');
    assert.equal(await customer.locator('.vx-model-photo img[src^="data:image/png"]').count(), 0);
    await page.evaluate(() => {
      localStorage.setItem('vinoryx.model-photo.v1.' + VXModelPhotos.modelKey(state.form), 'data:image/png;base64,AAAA');
      VXModelPhotos.show(document.getElementById('liveSlideFrame'), liveState.steps[liveState.index], liveState.f);
    });
    await page.waitForFunction(() => document.querySelector('#liveSlideFrame [data-vx-photo-unavailable]'));
    await customer.waitForSelector('[data-vx-photo-unavailable]');
    assert.equal(await customer.locator('.vx-model-photo img[src^="data:image/png"]').count(), 0);
    await context.close();
  } finally {
    await browser.close();
  }
});
