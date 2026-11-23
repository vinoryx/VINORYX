// Legacy compatibility coverage. These retained modules are not imported by the Queue Alert 6 app.
// Current runtime behavior is exercised in app-flow.test.mjs and queue-audit.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {AreaPicker} from '../dist/selection.mjs';

globalThis.getComputedStyle = canvas => ({objectFit: 'contain', ...canvas.css});

function fakeCanvas(bounds) {
  const handlers = new Map();
  const context = {draws: [], clears: 0, save() {}, restore() {}, strokeRect() {},
    drawImage(...args) { this.draws.push(args); }, clearRect() { this.clears++; }};
  return {width: 600, height: 300, style: {}, css: {}, context,
    getContext: () => context,
    getBoundingClientRect: () => bounds,
    addEventListener: (name, handler) => handlers.set(name, handler),
    setPointerCapture() {},
    pointer(name, x, y, id = 1) {
      handlers.get(name)({clientX: x, clientY: y, pointerId: id, button: 0, preventDefault() {}});
    }
  };
}

function fixture(storage = new Map(), bounds = {left: 100, top: 10, width: 600, height: 600}) {
  const overview = fakeCanvas(bounds);
  const detail = fakeCanvas({left: 0, top: 0, width: 640, height: 256});
  const commits = [];
  const picker = new AreaPicker({overview, detail, onChange: a => commits.push(a),
    storage: {getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value)}});
  return {picker, overview, detail, commits, storage};
}

function close(a, b, tolerance = .002) { assert.ok(Math.abs(a - b) < tolerance, a + ' vs ' + b); }

test('[Legacy compatibility] portrait preview excludes blank margins and tracks the exact normalized source rectangle', () => {
  const {picker, overview, commits} = fixture();
  picker.configure(1080, 1920);
  overview.pointer('pointerdown', 104, 150);
  overview.pointer('pointerup', 104, 150);
  assert.equal(picker.area, null);
  // Letterboxed image from x≈231 to 569 and y=10 to 610.
  overview.pointer('pointerdown', 400, 310);
  overview.pointer('pointerup', 501.25, 430);
  close(picker.area.x, .5); close(picker.area.y, .5);
  close(picker.area.width, .3); close(picker.area.height, .2);
  assert.equal(commits.length, 1);
});

test('[Legacy compatibility] landscape click near an edge keeps the whole default button-sized area inside the monitor', () => {
  const {picker, overview} = fixture();
  picker.configure(1920, 1080);
  overview.pointer('pointerdown', 699, 477);
  overview.pointer('pointerup', 699, 477);
  close(picker.area.x + picker.area.width, 1);
  close(picker.area.y + picker.area.height, 1);
  close(picker.area.width, 112 / 1920);
});

test('[Legacy compatibility] refines coordinates using the frozen detail viewport even while a preview is redrawn', () => {
  const {picker, overview, detail} = fixture();
  picker.configure(1920, 1080);
  overview.pointer('pointerdown', 400, 310);
  overview.pointer('pointerup', 400, 310);
  const source = {};
  picker.draw(source);
  const [original, x, y, w, h] = detail.context.draws.at(-1);
  assert.equal(original, source);
  detail.pointer('pointerdown', 160, 64);
  detail.pointer('pointermove', 320, 128);
  picker.draw(source);
  detail.pointer('pointerup', 480, 192);
  close(picker.area.x, (x + w * .25) / 1920);
  close(picker.area.y, (y + h * .25) / 1080);
  close(picker.area.width, w * .5 / 1920);
  close(picker.area.height, h * .5 / 1080);
});

test('[Legacy compatibility] persists only geometry, requires explicit reuse, and rejects a different resolution', () => {
  const {picker, overview, storage} = fixture();
  picker.configure(1920, 1080);
  overview.pointer('pointerdown', 400, 310);
  overview.pointer('pointerup', 400, 310);
  const before = picker.area;
  assert.equal(picker.remember(), true);
  assert.deepEqual(JSON.parse([...storage.values()][0]), {width: 1920, height: 1080, area: before});
  const next = fixture(storage).picker;
  next.configure(1920, 1080);
  assert.equal(next.canReuse, true);
  assert.equal(next.area, null);
  assert.equal(next.reuse(), true);
  assert.deepEqual(next.area, before);
  next.configure(1080, 1920);
  assert.equal(next.canReuse, false);
  assert.equal(next.reuse(), false);
  assert.equal(next.area, null);
});

test('[Legacy compatibility] a cancelled or locked gesture cannot mutate the calibrated region', () => {
  const {picker, overview, commits} = fixture();
  picker.configure(1920, 1080);
  overview.pointer('pointerdown', 400, 310);
  overview.pointer('pointermove', 450, 340);
  overview.pointer('pointercancel', 450, 340);
  overview.pointer('pointerup', 450, 340);
  assert.equal(picker.area, null);
  picker.setEditable(false);
  overview.pointer('pointerdown', 400, 310);
  overview.pointer('pointerup', 400, 310);
  assert.equal(commits.length, 0);
});

test('[Legacy compatibility] invalid persisted geometry is ignored and clearing capture erases the canvases', () => {
  const storage = new Map([['queue-alert-area-v2', JSON.stringify({width: 1920, height: 1080,
    area: {x: .95, y: .3, width: .2, height: .5}})]]);
  const {picker, overview, detail} = fixture(storage);
  picker.configure(1920, 1080);
  assert.equal(picker.canReuse, false);
  picker.clear();
  assert.ok(overview.context.clears >= 2);
  assert.ok(detail.context.clears >= 2);
});

test('[Legacy compatibility] participant click scales with either orientation, preserves aspect, and stays on screen at the edges', () => {
  const {picker, overview} = fixture();
  for (const [width, height, x, y, scale] of [
    [1920, 1080, 699, 477, 1],
    [1080, 1920, 568, 609, 1],
    [3840, 2160, 699, 477, 2],
  ]) {
    picker.configure(width, height, 'auto');
    overview.pointer('pointerdown', x, y);
    overview.pointer('pointerup', x, y);
    close(picker.area.width * width, 250 * scale);
    close(picker.area.height * height, 165 * scale);
    close(picker.area.x + picker.area.width, 1);
    close(picker.area.y + picker.area.height, 1);
  }
});

test('[Legacy compatibility] switching between popup and participant modes isolates geometry, including custom drags', () => {
  const {picker, overview, storage} = fixture();
  picker.configure(1920, 1080);
  overview.pointer('pointerdown', 250, 200);
  overview.pointer('pointerup', 250, 200);
  const popup = picker.area;
  assert.equal(picker.remember(), true);

  picker.configure(1920, 1080, 'auto');
  assert.equal(picker.area, null);
  assert.equal(picker.reuse(), false);
  overview.pointer('pointerdown', 400, 310);
  overview.pointer('pointerup', 520, 400);
  const participant = picker.area;
  close(participant.width, 120 / 600);
  close(participant.x, .5);
  assert.equal(picker.remember(), true);
  assert.equal(storage.size, 2);

  for (const [mode, expected] of [['popup', popup], ['auto', participant]]) {
    picker.configure(1920, 1080, mode);
    assert.equal(picker.area, null);
    assert.equal(picker.reuse(), true);
    assert.deepEqual(picker.area, expected);
  }
  picker.configure(1080, 1920, 'auto');
  assert.equal(picker.reuse(), false);
});
