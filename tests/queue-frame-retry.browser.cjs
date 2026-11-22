'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

test('Queue retries a transient frame-read failure without another capture frame', async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await context.route('**/*', route =>
      new URL(route.request().url()).origin === 'http://127.0.0.1:4173' ? route.continue() : route.abort());
    const page = await context.newPage();
    await page.goto(`http://127.0.0.1:4173${process.env.VINORYX_PREVIEW_PATH || '/app'}`);
    let queue;
    for (let attempt = 0; attempt < 50 && !queue; attempt++) {
      for (const frame of page.frames()) {
        if (await frame.title().catch(() => '') === 'Queue Alert') queue = frame;
      }
      if (!queue) await page.waitForTimeout(100);
    }
    assert.ok(queue);
    if (await queue.locator('body').evaluate(body => body.classList.contains('compact'))) {
      await queue.locator('#restore').click();
    }
    await queue.locator('#phoneEnabled').uncheck();
    await queue.locator('#chime').uncheck();
    await queue.evaluate(() => {
      const canvas = document.createElement('canvas');
      canvas.width = 320;
      canvas.height = 240;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#303030';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const stream = canvas.captureStream(0);
      const track = stream.getVideoTracks()[0];
      const timer = setInterval(() => {
        ctx.fillStyle = '#303030';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        track.requestFrame();
      }, 100);
      Object.defineProperty(navigator.mediaDevices, 'getDisplayMedia', { configurable: true, value: async () => stream });
      const original = CanvasRenderingContext2D.prototype.getImageData;
      let fail = false;
      CanvasRenderingContext2D.prototype.getImageData = function (...args) {
        if (fail) { fail = false; throw new Error('Synthetic frame read failure'); }
        return original.apply(this, args);
      };
      window.__retryFixture = {
        change() {
          clearInterval(timer);
          ctx.fillStyle = '#fff';
          ctx.fillRect(80, 80, 20, 20);
          track.requestFrame();
        },
        failNextFrame() {
          fail = true;
          ctx.fillStyle = '#fff';
          ctx.fillRect(80, 80, 20, 20);
          track.requestFrame();
        },
        cleanup() {
          clearInterval(timer);
          CanvasRenderingContext2D.prototype.getImageData = original;
          track.stop();
        },
      };
    });
    try {
      await queue.locator('#arm').click();
      await queue.waitForFunction(() => document.querySelector('#statusText').textContent === 'Watching', null, { timeout: 15000 });
      await queue.evaluate(() => window.__retryFixture.change());
      await queue.waitForFunction(() => /\d+ px/.test(document.querySelector('#change').textContent), null, { timeout: 5000 });
      await page.waitForTimeout(400);
      await queue.evaluate(() => window.__retryFixture.failNextFrame());
      await queue.waitForFunction(() => document.querySelector('#statusDetail').textContent.includes('Frame processing needs attention'), null, { timeout: 5000 });
      await queue.waitForFunction(() => Number(document.querySelector('#eventCount').textContent) === 1, null, { timeout: 3000 });
      assert.equal(await queue.locator('#statusText').textContent(), 'Watching');
      await queue.locator('#stop').click();
    } finally {
      await queue.evaluate(() => window.__retryFixture.cleanup());
    }
  } finally {
    await browser.close();
  }
});
