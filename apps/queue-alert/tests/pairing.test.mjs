import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { renderPairingCode } from '../dist/pairing.mjs';

function rasterCanvas() {
  const canvas = { width: 0, height: 0, pixels: new Uint8Array() };
  const context = {
    fillRect(x, y, w, h) {
      if (canvas.pixels.length !== canvas.width * canvas.height) {
        canvas.pixels = new Uint8Array(canvas.width * canvas.height);
      }
      for (let row = y; row < y + h; row++) {
        const start = row * canvas.width + x;
        canvas.pixels.fill(this.fillStyle === '#fff' ? 255 : 0, start, start + w);
      }
    },
  };
  canvas.getContext = () => context;
  return canvas;
}

test('changing to an invalid topic clears the previous pairing code', () => {
  const canvas = rasterCanvas();
  for (const invalid of ['', 'x'.repeat(15), 'x'.repeat(65), 'has/slash'.repeat(4), 'a'.repeat(16) + '?token=abc', null]) {
    assert.equal(renderPairingCode(canvas, 'queue-valid-topic'), true);
    assert.ok(canvas.width > 0);
    assert.equal(renderPairingCode(canvas, invalid), false);
    assert.equal(canvas.width, 0);
    assert.equal(canvas.height, 0);
  }
});

for (const topic of ['AbC-_0123456789x', 'queue-' + '0123456789ab'.repeat(3), 'a9-_Bz'.repeat(10) + '12AB']) {
  test('a separate QR reader decodes the ' + topic.length + '-character topic exactly', t => {
    const canvas = rasterCanvas();
    assert.equal(renderPairingCode(canvas, topic), true);
    const header = Buffer.from('P5\n' + canvas.width + ' ' + canvas.height + '\n255\n');
    const decoderPath = fileURLToPath(new URL('./pairing-decode.py', import.meta.url));
    const result = spawnSync('python3', [decoderPath], { input: Buffer.concat([header, canvas.pixels]) });
    if (result.status === 77 || result.error?.code === 'ENOENT') {
      t.skip('Python and ZBar are needed for independent QR decoding');
      return;
    }
    assert.equal(result.status, 0, result.stderr?.toString());
    assert.equal(result.stdout.toString().trim(), 'https://ntfy.sh/' + topic);
  });
}
