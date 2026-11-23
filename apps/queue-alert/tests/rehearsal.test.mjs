// Legacy compatibility coverage. These retained modules are not imported by the Queue Alert 6 app.
// Current runtime behavior is exercised in app-flow.test.mjs and queue-audit.test.mjs.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import { Rehearsal } from '../dist/rehearsal.mjs';

// Exercise the rendered pixels using a real canvas when running outside a browser.
const require = createRequire(import.meta.url);
const modulePaths = [process.cwd(), process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES].filter(Boolean);
let canvasModule;
try {
  canvasModule = require(require.resolve('@napi-rs/canvas', { paths: modulePaths }));
} catch (error) {
  if (error.code !== 'MODULE_NOT_FOUND') throw error;
}
const needsCanvas = { skip: canvasModule ? false : 'Install @napi-rs/canvas to run raster tests.' };
const start = 720;
function createRehearsal() {
  return new Rehearsal(start, () => canvasModule.createCanvas(1, 1));
}

test('[Legacy compatibility] local rehearsal detects both rendered calls once and ignores a real 250 ms flash', needsCanvas, () => {
  const drill = createRehearsal();
  const edges = [];
  let result;
  for (let time = 0; time <= 13250; time += 250) {
    result = drill.step(start + time);
    if (result.edge) edges.push([result.phase, time]);
  }
  assert.deepEqual(edges, [['first', 2750], ['second', 7750]]);
  assert.equal(result.count, 2);
  assert.equal(result.passed, true);
  assert.deepEqual(drill.step(start + 20000), result);
});

test('[Legacy compatibility] skipping a whole simulated call cannot produce a passing rehearsal', needsCanvas, () => {
  const drill = createRehearsal();
  let result;
  for (let time = 0; time <= 13000; time += 250) {
    if (time >= 2000 && time < 4250) continue;
    result = drill.step(start + time);
  }
  assert.equal(result.done, true);
  assert.equal(result.count, 1);
  assert.equal(result.passed, false);
});

test('[Legacy compatibility] missing the flash yields an incomplete rehearsal even if both rendered calls are detected', needsCanvas, () => {
  const drill = createRehearsal();
  let result;
  for (let time = 0; time <= 13000; time += 250) {
    if (time === 1000) continue;
    result = drill.step(start + time);
  }
  assert.equal(result.count, 2);
  assert.equal(result.passed, false);
});

test('[Legacy compatibility] auto-answer rehearsal sees two moving customers while the Ready bar remains unchanged', needsCanvas, () => {
  const drill = new Rehearsal({ mode: 'auto', startTime: start }, () => canvasModule.createCanvas(1, 1));
  const ctx = drill.source.getContext('2d');
  const readReadyBar = () => ctx.getImageData(20, 470, 240, 58).data;
  const readyBar = readReadyBar();
  const edges = [];
  const frames = new Map();
  let result;
  for (let elapsed = 0; elapsed <= 10000; elapsed += 200) {
    result = drill.step(start + elapsed);
    if (result.edge) edges.push(result.phase);
    if ([0, 1000, 2000, 2400, 4600, 7000].includes(elapsed)) {
      frames.set(elapsed, drill.sample());
      assert.deepEqual(readReadyBar(), readyBar);
    }
  }
  assert.notDeepEqual(frames.get(1000), frames.get(0), 'the flicker rendered in the sampled area');
  assert.notDeepEqual(frames.get(2000), frames.get(2400), 'the first customer moved');
  assert.notDeepEqual(frames.get(2000), frames.get(7000), 'the second customer looks different');
  assert.deepEqual(edges, ['first', 'second']);
  assert.equal(result.passed, true);
});

test('[Legacy compatibility] auto-answer rehearsal cannot pass when both active tiles are hidden from its pixel sampler', needsCanvas, () => {
  const drill = new Rehearsal({ mode: 'auto', startTime: start }, () => canvasModule.createCanvas(1, 1));
  const idle = drill.sample();
  drill.sample = () => idle;
  let result;
  for (let elapsed = 0; elapsed <= 10000; elapsed += 200) result = drill.step(start + elapsed);
  assert.equal(result.count, 0);
  assert.equal(result.passed, false);
});
