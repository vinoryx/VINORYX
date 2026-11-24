'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');

test('private rc.7 Manager opens the original mountain in the customer window', { timeout: 90000 }, async () => {
  const origin = `http://127.0.0.1:${process.env.VINORYX_PREVIEW_PORT || '4173'}`;
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    try {
      await context.route('**/*', route =>
        new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
      const page = await context.newPage();
      assert.equal((await page.goto(origin + '/candidate')).status(), 200);
      console.log('Private preview loaded.');
      let manager;
      for (let attempt = 0; attempt < 50 && !manager; attempt++) {
        for (const frame of page.frames()) {
          if (await frame.locator('#vxPasteScreenshot').count()) manager = frame;
        }
        if (!manager) await page.waitForTimeout(100);
      }
      assert.ok(manager, 'Manager screenshot controls did not render');
      console.log('Manager controls rendered.');
      await manager.getByRole('textbox', { name: 'Buyer / customer name' }).fill('Fictional Customer');
      const popup = page.waitForEvent('popup');
      await manager.getByRole('button', { name: 'Launch presentation', exact: true }).click();
      const customer = await popup;
      console.log('Customer window opened.');
      await customer.waitForFunction(() => document.body?.textContent.includes('Fictional Customer') &&
        document.querySelector('[data-vx-scenic-background="mountain-stage"]'), null, { timeout: 15000 });
      console.log('Original scene rendered in customer window.');
      const scene = customer.locator('[data-vx-scenic-background="mountain-stage"]');
      assert.equal(await scene.count(), 1);
      assert.match(await scene.getAttribute('href'), /\/presentation\/mountain-stage-r51025\.webp$/);
      const geometry = await scene.evaluate(element => {
        const bounds = element.getBoundingClientRect();
        return { width: bounds.width, height: bounds.height, display: getComputedStyle(element).display };
      });
      assert.ok(geometry.width > 0 && geometry.height > 0 && geometry.display !== 'none');
      console.log('Original scene is visible.');
      assert.deepEqual(await page.evaluate(async () => {
        const image = new Image();
        image.src = '/presentation/mountain-stage-r51025.webp';
        await image.decode();
        return [image.naturalWidth, image.naturalHeight];
      }), [1672, 941]);
      console.log('Original scene image decoded.');
      if (process.env.VINORYX_EVIDENCE_DIR) {
        await customer.screenshot({ path: path.join(process.env.VINORYX_EVIDENCE_DIR, 'rc7-original-mountain.png') });
      }
      await manager.locator('#v38ShowMenu').click();
      await customer.waitForFunction(() => document.querySelector('#v34Menu:not([hidden])'));
      assert.equal(await customer.locator('#v34Menu .v38-tier').count(), 3);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
  }
});
