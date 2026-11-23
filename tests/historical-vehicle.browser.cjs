'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');
const { prepareHtml, csp } = require('../scripts/recovery-preview.cjs');
const { prepareCandidate } = require('../scripts/historical-candidate.cjs');

async function openReference(browser, candidate = true, { presentationProposal = false, scenicImage = null } = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const baseline = prepareHtml();
  const html = candidate ? prepareCandidate(baseline, { presentationProposal, scenicAssetAvailable: !!scenicImage }) : baseline;
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin === 'http://vinoryx.invalid' && url.pathname === '/candidate') {
      return route.fulfill({ status: 200, contentType: 'text/html', headers: { 'Content-Security-Policy': csp }, body: html });
    }
    if (url.origin === 'http://vinoryx.invalid' && url.pathname === '/presentation/mountain-stage-r51025.webp' && scenicImage) {
      return route.fulfill({ status: 200, contentType: 'image/webp', body: scenicImage });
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

test('missing scenic image leaves a neutral opening, coverage and customer menu', { timeout: 90000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const { context, page, manager } = await openReference(browser);
    await page.evaluate(() => {
      v41SetContact('customer', 'Fictional Customer');
      VXVinIdentity.saveManual({ year: '2024', make: 'Toyota', model: 'Camry', trim: '' });
    });
    const revealCounts = await page.evaluate(() => {
      const previous = globalThis.VXCoverageTerms;
      try {
        globalThis.VXCoverageTerms = { getPresentedOffer: () => null };
        const form = {
          year: '2024', make: 'Toyota', model: 'Camry', vehiclecondition: 'NEW',
          odometer: 10, milebasis: 'TOTAL', planyears: 84, planmiles: 100000,
          basicyears: 36, basicmiles: 36000, poweryears: 60, powermiles: 60000,
          techyears: 36, techmiles: 36000,
        };
        const coverage = { vsc: true, used: false, planMonths: 84, planMiles: 100000 };
        return [1, 2, 3].map(stage => {
          const svg = new DOMParser().parseFromString(
            v32OverviewMarkup({ view: 'package', slot: 0, stage }, form, coverage), 'image/svg+xml');
          return {
            lanes: svg.querySelectorAll('[data-vx-time-vsc], [data-vx-mile-vsc]').length,
            animated: svg.querySelectorAll('.v32-new').length,
          };
        });
      } finally {
        globalThis.VXCoverageTerms = previous;
      }
    });
    assert.deepEqual(revealCounts, [
      { lanes: 2, animated: 2 }, { lanes: 4, animated: 2 }, { lanes: 6, animated: 2 },
    ]);
    const popupPromise = page.waitForEvent('popup');
    await manager.getByRole('button', { name: 'Launch presentation', exact: true }).click();
    const customer = await popupPromise;
    await customer.setViewportSize({ width: 1920, height: 1080 });
    await customer.waitForFunction(() => document.body?.textContent.includes('Fictional Customer'));
    assert.equal(await customer.locator('[data-vx-scenic-background="mountain-stage"]').count(), 0);
    assert.equal(await customer.locator('[data-vx-scenic-background="silver-mountains"]').count(), 0);
    assert.equal(await customer.locator('[data-vx-photo-unavailable]').count(), 0);
    assert.equal(await customer.locator('[data-vx-presentation-header]').count(), 1);
    assert.equal(await customer.locator('[data-vx-cover-accent]').count(), 1);
    if (process.env.VINORYX_SCENERY_EVIDENCE_DIR) {
      await customer.screenshot({ path: path.join(process.env.VINORYX_SCENERY_EVIDENCE_DIR, 'opening-after.png') });
    }
    for (let i = 0; i < 30; i++) {
      if (/Mis-built/i.test(await customer.locator('body').innerText())) break;
      await manager.locator('#v39Next').click();
      await customer.waitForTimeout(100);
    }
    assert.match(await customer.locator('body').innerText(), /Coverage at a glance/i);
    assert.match(await customer.locator('body').innerText(), /Mis-built/i);
    assert.equal(await customer.locator('[data-vx-scenic-background="mountain-stage"]').count(), 0);
    if (process.env.VINORYX_SCENERY_EVIDENCE_DIR) {
      await customer.screenshot({ path: path.join(process.env.VINORYX_SCENERY_EVIDENCE_DIR, 'coverage-after.png') });
    }
    await manager.locator('#v38ShowMenu').click();
    await customer.waitForFunction(() => document.querySelector('#v34Menu:not([hidden])'));
    assert.equal(await customer.locator('#v34Menu .v38-tier').count(), 3);
    assert.doesNotMatch(await customer.locator('#v34Menu').evaluate(el => getComputedStyle(el).backgroundImage), /mountain-stage/);
    if (process.env.VINORYX_SCENERY_EVIDENCE_DIR) {
      await customer.screenshot({ path: path.join(process.env.VINORYX_SCENERY_EVIDENCE_DIR, 'menu-after.png') });
    }
    await context.close();
  } finally {
    await browser.close();
  }
});

test('provided WebP remains in the customer presentation and decodes', { timeout: 45000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const generator = await browser.newPage();
    const image = await generator.evaluate(() => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 2;
      canvas.getContext('2d').fillRect(0, 0, 2, 2);
      return canvas.toDataURL('image/webp').split(',')[1];
    });
    await generator.close();
    const { context, page, manager } = await openReference(browser, true, { scenicImage: Buffer.from(image, 'base64') });
    assert.equal(await page.evaluate(async () => {
      const image = new Image();
      image.src = '/presentation/mountain-stage-r51025.webp';
      await image.decode();
      return image.naturalWidth;
    }), 2);
    await page.evaluate(() => v41SetContact('customer', 'Fictional Customer'));
    const popupPromise = page.waitForEvent('popup');
    await manager.getByRole('button', { name: 'Launch presentation', exact: true }).click();
    const customer = await popupPromise;
    await customer.waitForFunction(() => document.querySelector('[data-vx-scenic-background="mountain-stage"]'));
    await context.close();
  } finally {
    await browser.close();
  }
});

test('proposed historical customer cover uses scenic fallback without fake vehicle media', async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const { context, page, manager } = await openReference(browser, true, { presentationProposal: true });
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
    await customer.waitForFunction(() => document.querySelector('#vxOemClean img')?.naturalWidth > 0);
    await customer.waitForFunction(() => {
      const frame = document.getElementById('liveSlideFrame');
      const manager = frame?.querySelector('[data-vx-cover-field="manager"]');
      const congratulations = frame?.querySelector('[data-vx-cover-field="congratulations"]');
      const rule = frame?.querySelector('[data-vx-cover-title-rule]');
      return manager && congratulations && rule && Number(manager.getAttribute('y')) === 382 &&
        Number(congratulations.getAttribute('y')) === 212 && Number(rule.getAttribute('y')) === 299;
    });
    if (process.env.VINORYX_EVIDENCE_DIR) {
      await customer.screenshot({ path: path.join(process.env.VINORYX_EVIDENCE_DIR, 'customer-after.png') });
    }
    assert.equal(await customer.locator('[data-vx-photo-unavailable]').count(), 0);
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
    const { context, page, manager } = await openReference(browser, true, { presentationProposal: true });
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
    await customer.waitForFunction(() => document.querySelectorAll('.vx-model-photo img[src^="data:image/png"]').length === 0);
    assert.equal(await customer.locator('.vx-model-photo img[src^="data:image/png"]').count(), 0);
    assert.equal(await customer.locator('[data-vx-photo-unavailable]').count(), 0);
    await page.evaluate(() => {
      localStorage.setItem('vinoryx.model-photo.v1.' + VXModelPhotos.modelKey(state.form), 'data:image/png;base64,AAAA');
      VXModelPhotos.show(document.getElementById('liveSlideFrame'), liveState.steps[liveState.index], liveState.f);
    });
    await page.waitForFunction(() => document.querySelectorAll('#liveSlideFrame .vx-model-photo img[src^="data:image/png"]').length === 0);
    await customer.waitForFunction(() => document.querySelectorAll('.vx-model-photo img[src^="data:image/png"]').length === 0);
    assert.equal(await customer.locator('.vx-model-photo img[src^="data:image/png"]').count(), 0);
    assert.equal(await customer.locator('[data-vx-photo-unavailable]').count(), 0);
    await context.close();
  } finally {
    await browser.close();
  }
});

test('approved proposal removes verification and ownership footer text', { timeout: 90000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const { context, page, manager } = await openReference(browser, true, { presentationProposal: true });
    await page.evaluate(() => {
      v41SetContact('customer', 'Fictional Customer');
      v41SetContact('manager', 'Fictional Manager');
      VXVinIdentity.saveManual({ year: '2022', make: 'Chevrolet', model: 'Tahoe', trim: '' });
    });
    const popupPromise = page.waitForEvent('popup');
    await manager.getByRole('button', { name: 'Launch presentation', exact: true }).click();
    const customer = await popupPromise;
    await customer.waitForFunction(() => document.body?.textContent.includes('Fictional Customer'));
    await page.evaluate(() => {
      const jump = document.getElementById('liveJump');
      const options = Array.from(jump?.options || []);
      const index = options.findIndex(option => /verify your information/i.test(option.text));
      if (index >= 0) {
        jump.value = String(index);
        jump.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
    await customer.waitForFunction(() => {
      const body = document.body?.innerText || '';
      return /First, let.?s verify your information/i.test(body);
    }, null, { timeout: 30000 });
    assert.doesNotMatch(await customer.locator('body').innerText(), /Then we.?ll review the coverage and options available to you/i);
    assert.doesNotMatch(await customer.locator('body').innerText(), /Group 1\s*[•·]\s*ownership protection/i);
    if (process.env.VINORYX_EVIDENCE_DIR) {
      await customer.screenshot({ path: path.join(process.env.VINORYX_EVIDENCE_DIR, 'customer-verification-after.png') });
    }
    await context.close();
  } finally {
    await browser.close();
  }
});

test('approved coverage and package proposal preserve lanes and customer data', { timeout: 90000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const { context, page, manager } = await openReference(browser, true, { presentationProposal: true });
    await page.evaluate(() => {
      v41SetContact('customer', 'Fictional Customer');
      v41SetContact('manager', 'Fictional Manager');
      VXVinIdentity.saveManual({ year: '2022', make: 'Chevrolet', model: 'Tahoe', trim: '' });
    });
    const popupPromise = page.waitForEvent('popup');
    await manager.getByRole('button', { name: 'Launch presentation', exact: true }).click();
    const customer = await popupPromise;
    await customer.waitForFunction(() => document.body?.textContent.includes('Fictional Customer'));

    await manager.locator('#v38ShowMenu').click();
    await customer.waitForFunction(() => document.querySelector('#v34Menu:not([hidden])'));
    await customer.waitForFunction(() => document.querySelectorAll('#v34Menu .v38-tier').length === 3);
    assert.equal(await customer.locator('#v34Menu .v38-tier').count(), 3);
    assert.equal(await customer.locator('#v34Menu .v43-tier-payment').count() >= 3, true);
    assert.match(await customer.locator('#v34Menu').innerText(), /Premium/i);
    assert.match(await customer.locator('#v34Menu').innerText(), /Preferred/i);
    assert.match(await customer.locator('#v34Menu').innerText(), /Value/i);
    assert.equal(await customer.evaluate(() => {
      const menu = document.querySelector('#v34Menu');
      if (!menu) return false;
      const tiers = menu.querySelectorAll('.v38-tier');
      const premiumBorder = tiers[0] ? getComputedStyle(tiers[0]).borderTopColor : '';
      return tiers.length === 3 && (premiumBorder === 'rgb(223, 230, 237)' || premiumBorder === 'rgb(73, 185, 232)');
    }), true);
    if (process.env.VINORYX_EVIDENCE_DIR) {
      await customer.screenshot({ path: path.join(process.env.VINORYX_EVIDENCE_DIR, 'customer-menu-after.png') });
    }

    await customer.evaluate(() => {
      const menu = document.getElementById('v34Menu');
      if (menu) menu.hidden = true;
    });
    await context.close();
  } finally {
    await browser.close();
  }
});

test('fictional manual deal survives failed import, presentation, save and deal switch', { timeout: 90000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const { context, page, manager } = await openReference(browser);
    const name = manager.getByRole('textbox', { name: 'Buyer / customer name' });
    const number = manager.locator('#v49DealNumber');
    const premium = manager.getByRole('checkbox', { name: 'Include Vehicle Service Contract / ESC in Premium' });
    await manager.locator('#vxNewDeal').click();
    await name.fill('Fictional Customer A');
    for (const [field, value] of [['year', '2023'], ['make', 'Toyota'], ['model', 'Camry']]) {
      await manager.locator(`[data-vx-vehicle-field="${field}"]`).fill(value);
    }
    await number.focus();
    await page.waitForTimeout(300);
    for (const [field, value] of [['term', '72'], ['apr', '5.75'], ['basePayment', '620.71']]) {
      await manager.locator(`[data-v38-struct="${field}"]`).fill(value);
    }
    await premium.setChecked(true);
    const popupPromise = page.waitForEvent('popup');
    await manager.getByRole('button', { name: 'Launch presentation', exact: true }).click();
    const customer = await popupPromise;
    await customer.waitForFunction(() => document.body.textContent.includes('Fictional Customer A') && document.body.textContent.includes('Camry'));

    const png = await manager.evaluate(() => {
      const canvas = document.createElement('canvas');
      canvas.width = 500; canvas.height = 200;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#000'; ctx.font = '22px Arial'; ctx.fillText('Fictional Customer A', 15, 60);
      return canvas.toDataURL('image/png').split(',')[1];
    });
    await manager.locator('#vxManagerScreenshotFile').setInputFiles({
      name: 'fictional.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64'),
    });
    await manager.waitForFunction(() => document.querySelector('#v41ManagerMessage').textContent.includes('Screenshot not applied: The secure OCR engine could not load'));
    assert.equal(await name.inputValue(), 'Fictional Customer A');
    assert.equal(await manager.locator('[data-v38-struct="basePayment"]').inputValue(), '620.71');
    assert.equal(await premium.isChecked(), true);
    assert.doesNotMatch(await customer.locator('body').innerText(), /OCR engine|Screenshot not applied/i);
    const slideBefore = await page.evaluate(() => liveState.index);
    await manager.locator('#v39Next').scrollIntoViewIfNeeded();
    await manager.locator('#v39Next').click();
    assert.ok(await page.evaluate(() => liveState.index) > slideBefore);
    await number.fill('TEST-A');
    await manager.getByRole('button', { name: 'Save deal', exact: true }).click();
    assert.match(await manager.locator('#v49DealStatus').textContent(), /Saved.*#TEST-A/);
    await manager.locator('#vxNewDeal').click();
    await customer.waitForFunction(() => !document.body.textContent.includes('Fictional Customer A'), null, { timeout: 10000 });
    await name.fill('Fictional Customer B');
    await number.fill('TEST-B');
    await manager.getByRole('button', { name: 'Save deal', exact: true }).click();
    await number.fill('TEST-A');
    await manager.getByRole('button', { name: 'Recall #', exact: true }).click();
    await manager.waitForFunction(() => document.querySelector('#v49DealStatus').textContent.includes('Recalled') && document.querySelector('#v49DealStatus').textContent.includes('#TEST-A'));
    assert.equal(await name.inputValue(), 'Fictional Customer A');
    assert.equal(await manager.locator('[data-vx-vehicle-field="model"]').inputValue(), 'Camry');
    assert.equal(await manager.locator('[data-v38-struct="basePayment"]').inputValue(), '620.71');
    assert.equal(await premium.isChecked(), true);
    await context.close();
  } finally {
    await browser.close();
  }
});

test('imported safety warnings remain available to staff without technical text in customer view', async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const { context, page, manager } = await openReference(browser);
    await page.evaluate(() => {
      v41SetContact('customer', 'Fictional Customer');
      v34Deal.warnings = ['Conflicting financial readings: payment. Check the source before quoting.',
        'Unverified product names or prices require manager review.'];
      v34Deal.facts.vxFinanceConflicts = ['payment'];
      v34RenderMenu();
      v52RenderManagerAudit();
    });
    const popupPromise = page.waitForEvent('popup');
    await manager.getByRole('button', { name: 'Launch presentation', exact: true }).click();
    const customer = await popupPromise;
    await manager.locator('#v38ShowMenu').click();
    await customer.waitForFunction(() => document.querySelector('#v34Menu:not([hidden])'));
    assert.doesNotMatch(await customer.locator('body').innerText(), /Conflicting financial readings|Unverified product names or prices/i);
    const review = manager.locator('#vxHistoricalReviewDetails');
    assert.match(await review.locator('summary').innerText(), /import warnings/i);
    await review.locator('summary').click();
    assert.match(await review.innerText(), /Conflicting financial readings: payment/);
    assert.match(await review.innerText(), /Unverified product names or prices/);
    assert.deepEqual(await page.evaluate(() => v34Deal.facts.vxFinanceConflicts), ['payment']);
    const number = manager.locator('#v49DealNumber');
    await number.fill('TEST-WARNINGS');
    await manager.getByRole('button', { name: 'Save deal', exact: true }).click();
    assert.match(await manager.locator('#v49DealStatus').textContent(), /Saved.*#TEST-WARNINGS/);
    await manager.locator('#vxNewDeal').click();
    await manager.waitForFunction(() => !document.querySelector('#vxHistoricalImportReview') ||
      document.querySelector('#vxHistoricalImportReview').hidden);
    await number.fill('TEST-WARNINGS');
    await manager.getByRole('button', { name: 'Recall #', exact: true }).click();
    await manager.waitForFunction(() => document.querySelector('#v49DealStatus').textContent.includes('Recalled'));
    await manager.waitForFunction(() => document.querySelector('#vxHistoricalImportReview') &&
      !document.querySelector('#vxHistoricalImportReview').hidden);
    assert.match(await review.locator('summary').innerText(), /import warnings/i);
    assert.match(await review.locator('#vxHistoricalImportReview').textContent(), /Conflicting financial readings: payment/);
    assert.deepEqual(await page.evaluate(() => v34Deal.facts.vxFinanceConflicts), ['payment']);
    await context.close();
  } finally {
    await browser.close();
  }
});
