// Legacy compatibility coverage. These retained modules are not imported by the Queue Alert 6 app.
// Current runtime behavior is exercised in app-flow.test.mjs and queue-audit.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { classify, classifyPresence, Gate, learnEmptyView, sampleRGBA } from '../dist/detector.mjs';

function frame(color = 40, pixels = 48 * 24) {
  const result = new Uint8ClampedArray(pixels * 4);
  for (let i = 0; i < result.length; i += 4) result.set([color, color, color, 255], i);
  return result;
}

test('[Legacy compatibility] identical images and small gradual brightness noise remain idle', () => {
  const idle = frame(40);
  for (let shift = 0; shift <= 30; shift++) {
    const result = classify(frame(40 + shift), idle);
    assert.equal(result.match, false);
    assert.equal(result.clear, true);
  }
});

test('[Legacy compatibility] substantial localized card change crosses fraction threshold', () => {
  const idle = frame();
  const changed = frame();
  for (let i = 0; i < 48 * 24 * 0.25; i++) changed.set([220, 220, 220, 255], i * 4);
  const result = classify(changed, idle);
  assert.equal(result.match, true);
  assert.equal(result.clear, false);
  assert.equal(result.changed, 0.25);
});

test('[Legacy compatibility] incoming reference rejects other visual changes', () => {
  const idle = frame(20);
  const incoming = frame(160);
  assert.equal(classify(incoming, idle, incoming).match, true);
  assert.equal(classify(idle, idle, incoming).match, false);
  assert.equal(classify(frame(255), idle, incoming).match, false);
});

test('[Legacy compatibility] incoming reference tolerates small text and brightness differences', () => {
  const result = classify(frame(170), frame(20), frame(160), 0.1);
  assert.equal(result.match, true);
  assert.ok(result.targetDistance < result.baselineDistance);
});

test('[Legacy compatibility] temporal gate uses elapsed milliseconds and rejects brief flashes', () => {
  const gate = new Gate();
  for (let n = 0; n < 100; n++) assert.equal(gate.tick(true, false, n), false);
  assert.equal(gate.tick(false, true, 300), false);
  assert.equal(gate.tick(true, false, 1000), false);
  assert.equal(gate.tick(true, false, 1699), false);
  assert.equal(gate.tick(true, false, 1700), true);
});

test('[Legacy compatibility] one long event emits once, stable clear rearms, cooldown ends later', () => {
  const gate = new Gate();
  assert.equal(gate.tick(true, false, 0), false);
  assert.equal(gate.tick(true, false, 700), true);
  for (let now = 1000; now <= 20000; now += 1000) assert.equal(gate.tick(true, false, now), false);
  assert.equal(gate.tick(false, true, 21000), false);
  assert.equal(gate.tick(false, true, 22000), false);
  assert.equal(gate.tick(false, true, 23000), false);
  assert.equal(gate.latched, false);
  assert.equal(gate.tick(true, false, 24000), false);
  assert.equal(gate.tick(true, false, 24700), true);
});

test('[Legacy compatibility] clear can rearm before cooldown without losing a later sustained event', () => {
  const gate = new Gate();
  gate.tick(true, false, 0);
  assert.equal(gate.tick(true, false, 700), true);
  gate.tick(false, true, 1000);
  gate.tick(false, true, 2000);
  gate.tick(false, true, 3000);
  gate.tick(true, false, 3500);
  for (let now = 4000; now <= 8000; now += 1000) assert.equal(gate.tick(true, false, now), false);
  assert.equal(gate.tick(true, false, 8700), true);
});

test('[Legacy compatibility] interrupted clear does not rearm', () => {
  const gate = new Gate();
  gate.tick(true, false, 0);
  gate.tick(true, false, 700);
  gate.tick(false, true, 1000);
  gate.tick(true, false, 2200);
  gate.tick(false, true, 2500);
  gate.tick(false, true, 4000);
  assert.equal(gate.latched, true);
  gate.tick(false, true, 4500);
  assert.equal(gate.latched, false);
});

test('[Legacy compatibility] capture stalls do not count toward sustained evidence', () => {
  const gate = new Gate();
  gate.tick(true, false, 0);
  assert.equal(gate.tick(true, false, 10000), false);
  assert.equal(gate.tick(true, false, 10700), true);
  gate.reset();
  assert.equal(gate.latched, false);
});

test('[Legacy compatibility] normalized crop samples correct region and ignores alpha', () => {
  const data = new Uint8ClampedArray([10, 0, 0, 0, 20, 0, 0, 0, 30, 0, 0, 0, 40, 0, 0, 0]);
  const sampled = sampleRGBA(data, 2, 2, { x: 0.5, y: 0, width: 0.5, height: 1 }, 1, 2);
  assert.deepEqual([...sampled], [20, 0, 0, 255, 40, 0, 0, 255]);
});

test('[Legacy compatibility] invalid images and thresholds fail clearly', () => {
  assert.throws(() => classify(frame(), frame(40, 1)), /same dimensions/);
  assert.throws(() => classify(frame(), frame(), null, 0), /Threshold/);
  assert.throws(() => sampleRGBA(frame(40, 4), 2, 2, { x: 0.8, y: 0, width: 0.4, height: 1 }), /Crop/);
});

function patch(image, x, y, width, height, color) {
  const copy = image.slice();
  for (let row = y; row < y + height; row++) {
    for (let col = x; col < x + width; col++) copy.set([...color, 255], (row * 48 + col) * 4);
  }
  return copy;
}

test('[Legacy compatibility] auto-answer learns empty noise and ignores a blinking indicator, cursor and clock', () => {
  const empty = frame(30);
  const blink = patch(empty, 0, 0, 8, 3, [240, 200, 120]);
  const model = learnEmptyView([empty, blink, frame(34), blink]);
  assert.equal(model.stableCount, 48 * 24 - 8 * 3);
  const cursor = patch(blink, 26, 5, 3, 3, [250, 250, 250]);
  const clock = patch(cursor, 30, 22, 7, 2, [235, 235, 235]);
  assert.equal(classifyPresence(clock, model, 0.05).clear, true);
  assert.equal(classifyPresence(frame(47), model).clear, true);
  // Disconnected single-pixel differences still lack a coherent area.
  const noise = empty.slice();
  for (let pixel = 0; pixel < 48 * 24; pixel += 9) noise.set([240, 240, 240, 255], 4 * pixel);
  assert.equal(classifyPresence(noise, model, 0.05).match, false);
});

test('[Legacy compatibility] camera-on content and a distinct camera-off tile can both contrast with the same empty area', () => {
  const empty = frame(72);
  const model = learnEmptyView([empty, empty, empty, empty]);
  const first = patch(empty, 10, 2, 19, 18, [165, 90, 65]);
  const second = patch(empty, 21, 5, 22, 16, [49, 120, 172]);
  const avatar = patch(frame(32), 18, 6, 12, 12, [210, 210, 210]);
  for (const participant of [first, second, avatar]) {
    assert.equal(classifyPresence(participant, model).match, true);
    assert.equal(classifyPresence(participant, model).clear, false);
  }
});

test('[Legacy compatibility] empty-view capture rejects a moving area, wrong size and too few frames', () => {
  const empty = frame(40);
  assert.throws(() => learnEmptyView([empty, frame(100), empty, frame(110)]), /moving/);
  assert.throws(() => learnEmptyView([empty, empty, empty]), /four frames/);
  assert.throws(() => learnEmptyView([empty, empty, empty, frame(40, 8)]), /dimensions/);
  assert.throws(() => classifyPresence(empty, empty), /fresh empty/);
  const model = learnEmptyView([empty, empty, empty, empty]);
  assert.throws(() => classifyPresence(empty, model, 0), /Threshold/);
});
