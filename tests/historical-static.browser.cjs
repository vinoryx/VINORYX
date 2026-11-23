'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const origin = 'http://127.0.0.1:4173';

test('private static build serves the candidate and only permitted OCR files', async () => {
  const directory = process.env.VINORYX_STATIC_BUILD_PATH;
  assert.ok(directory, 'VINORYX_STATIC_BUILD_PATH is required');
  const candidate = await fetch(`${origin}/candidate`);
  assert.equal(candidate.status, 200);
  assert.match(candidate.headers.get('content-security-policy'), /connect-src 'self'/);
  assert.equal(candidate.headers.get('cache-control'), 'no-store');
  const hash = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
  assert.equal(hash(Buffer.from(await candidate.arrayBuffer())),
    hash(fs.readFileSync(path.join(directory, 'candidate/index.html'))));

  const worker = await fetch(`${origin}/ocr/tesseract-5.1.1/worker.min.js`, { method: 'HEAD' });
  assert.equal(worker.status, 200);
  assert.match(worker.headers.get('content-type'), /javascript/);
  assert.equal((await fetch(`${origin}/vinoryx-historical-static.json`)).status, 404);
  assert.equal((await fetch(`${origin}/candidate`, { method: 'POST' })).status, 405);
  assert.equal((await fetch(`${origin}/presentation/mountain-stage-r51025.webp`)).status, 404);
});
