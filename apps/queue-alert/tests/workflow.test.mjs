// Legacy compatibility coverage. These retained modules are not imported by the Queue Alert 6 app.
// Current runtime behavior is exercised in app-flow.test.mjs and queue-audit.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { WatchSession } from '../dist/watch-session.mjs';
import { learnEmptyView, sampleRGBA } from '../dist/detector.mjs';
import { sendNotification } from '../dist/delivery.mjs';

const topic = 'synthetic-topic-for-queue-tests';
const width = 96, height = 160;
const buttonArea = { x: 0.25, y: 0.5, width: 0.5, height: 0.125 };

// The selected button occupies part of a portrait monitor. Changes elsewhere on
// the screen should have no effect on matching that area.
function screenSample(button, background = 28) {
  const rgba = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const insideButton = x >= 24 && x < 72 && y >= 80 && y < 100;
      const color = insideButton ? button : [background, background, background];
      rgba.set([...color, 255], i);
    }
  }
  return sampleRGBA(rgba, width, height, buttonArea);
}
const idle = screenSample([30, 40, 50]);
const idleWithMotionOutside = screenSample([30, 40, 50], 255);
const incoming = screenSample([60, 210, 130]);
const unrelatedPopup = screenSample([205, 20, 30]);

const ready = {
  baseline: idle, target: incoming, threshold: 0.12, phoneVerified: true,
  online: true, captureReady: true, initialFrame: idle,
};

function timeline(session, frame, from, until) {
  const events = [];
  for (let now = from; now <= until; now += 250) {
    const event = session.sample(frame, now);
    if (event) events.push({ ...event, at: now });
  }
  return events;
}

function transport() {
  const messages = [];
  const fetchImpl = async (_url, request) => {
    const body = JSON.parse(request.body);
    messages.push(body);
    return { ok: true, json: async () => ({ id: `mock-${messages.length}`, event: 'message', topic: body.topic }) };
  };
  return { messages, options: { fetchImpl } };
}

test('[Legacy compatibility] provider acceptance and a selected screen do not arm until phone receipt is confirmed', async () => {
  const watcher = new WatchSession();
  const service = transport();
  const receipt = await sendNotification(topic, 'test', service.options);
  assert.equal(receipt.accepted, true);
  assert.equal(service.messages.length, 1);
  for (const prerequisite of [{phoneVerified: false}, {captureReady: false}, {online: false}, {initialFrame: incoming}, {baseline: null}]) {
    assert.throws(() => watcher.start({ ...ready, ...prerequisite }));
    assert.equal(watcher.active, false);
  }
  watcher.start(ready);
  assert.equal(watcher.active, true);
  assert.throws(() => watcher.start(ready));
  assert.equal(watcher.active, true);
});

test('[Legacy compatibility] portrait region ignores noise, sends once per offer, and rearms for a second short call', async () => {
  const watcher = new WatchSession();
  const service = transport();
  watcher.start(ready);
  assert.deepEqual(timeline(watcher, idleWithMotionOutside, 0, 1000), []);
  assert.deepEqual(timeline(watcher, unrelatedPopup, 1250, 2500), []);
  assert.deepEqual(timeline(watcher, incoming, 2750, 3000), []);
  assert.deepEqual(timeline(watcher, idle, 3250, 4000), []);
  const [first, ...remaining] = timeline(watcher, incoming, 4250, 5750);
  assert.equal(first.kind, 'call');
  assert.deepEqual(remaining, []);
  await sendNotification(topic, first.kind, service.options);
  watcher.accepted(first.id);
  assert.equal(watcher.waitingForClear, true);
  assert.deepEqual(timeline(watcher, idle, 6000, 8250), []);
  assert.equal(watcher.waitingForClear, false);
  const second = timeline(watcher, incoming, 8500, 10000);
  assert.deepEqual(second.map(e => e.kind), ['call']);
  assert.notEqual(second[0].id, first.id);
  await sendNotification(topic, second[0].kind, service.options);
  assert.equal(service.messages.length, 2);
  assert.ok(service.messages.every(m => m.topic === topic && m.title === service.messages[0].title));
});

test('[Legacy compatibility] a sustained accepted call gets one optional reminder after six seconds', async () => {
  const watcher = new WatchSession();
  const service = transport();
  watcher.start({ ...ready, reminder: true });
  const [first] = timeline(watcher, incoming, 0, 1250);
  await sendNotification(topic, first.kind, service.options);
  watcher.accepted(first.id);
  const extra = timeline(watcher, incoming, 1500, 23000);
  assert.deepEqual(extra.map(e => e.kind), ['reminder']);
  assert.ok(extra[0].at - first.at >= 6000);
  await sendNotification(topic, extra[0].kind, service.options);
  assert.equal(service.messages.length, 2);
  assert.notEqual(service.messages[0].message, service.messages[1].message);
});

test('[Legacy compatibility] reminders stay quiet after the offer ends or a send is unconfirmed', async () => {
  const watcher = new WatchSession();
  watcher.start({ ...ready, reminder: true });
  const [offer] = timeline(watcher, incoming, 0, 1500);
  watcher.accepted(offer.id);
  timeline(watcher, idle, 1750, 12500);
  assert.deepEqual(timeline(watcher, idle, 12750, 19750), []);
  const [next] = timeline(watcher, incoming, 20000, 21500);
  let attempts = 0;
  await assert.rejects(sendNotification(topic, next.kind, { fetchImpl: async () => { attempts++; throw Error('lost receipt'); } }), { code: 'uncertain' });
  assert.equal(attempts, 1);
  assert.deepEqual(timeline(watcher, incoming, 21750, 37000), []);
});

test('[Legacy compatibility] stopping after a lost capture discards timing and ignores delayed receipts after restart', () => {
  const watcher = new WatchSession();
  watcher.start({ ...ready, reminder: true });
  const [old] = timeline(watcher, incoming, 0, 1000);
  watcher.stop();
  assert.equal(watcher.active, false);
  assert.deepEqual(timeline(watcher, incoming, 1250, 10000), []);
  watcher.start({ ...ready, reminder: true });
  const [current] = timeline(watcher, incoming, 10250, 11250);
  assert.notEqual(old.id, current.id);
  watcher.accepted(old.id);
  assert.deepEqual(timeline(watcher, incoming, 11500, 21000), []);
});

test('[Legacy compatibility] an interrupted view resets the reminder timer and the default sends no reminder', () => {
  for (const enabled of [false, true]) {
    const watcher = new WatchSession();
    watcher.start({ ...ready, reminder: enabled });
    const [call] = timeline(watcher, incoming, 0, 1500);
    watcher.accepted(call.id);
    assert.deepEqual(timeline(watcher, incoming, 1750, 5000), []);
    assert.deepEqual(timeline(watcher, unrelatedPopup, 5250, 5500), []);
    assert.deepEqual(timeline(watcher, incoming, 5750, 11500), []);
    const reminders = timeline(watcher, incoming, 11750, 20000);
    assert.deepEqual(reminders.map(e => e.kind), enabled ? ['reminder'] : []);
  }
});

const autoReady = { ...ready, mode: 'auto', baseline: learnEmptyView([idle, idle, idleWithMotionOutside, idle]),
  target: null, threshold: 0.18 };

test('[Legacy compatibility] two auto-answered deals trigger promptly after empty returns, with no duplicates on person motion', () => {
  const session = new WatchSession();
  session.start(autoReady);
  const outputs = [];
  function show(sample, from, to) {
    for (let now = from; now <= to; now += 200) {
      const event = session.sample(sample, now);
      if (event) outputs.push({ ...event, at: now });
    }
  }
  show(idleWithMotionOutside, 0, 600);
  show(unrelatedPopup, 800, 1000);  // short redraw
  show(idle, 1200, 1600);
  show(incoming, 1800, 2600);       // first person
  show(unrelatedPopup, 2800, 3400); // same person moving or changing video
  show(idle, 3600, 4200);           // momentary blank mid-deal
  show(incoming, 4400, 5600);
  assert.equal(session.waitingForClear, true);
  show(idle, 5800, 7000);
  assert.equal(session.waitingForClear, false);
  show(unrelatedPopup, 7200, 8600); // different appearance on the second deal
  assert.deepEqual(outputs, [{ kind: 'call', id: 1, at: 2400 }, { kind: 'call', id: 2, at: 7800 }]);
});

test('[Legacy compatibility] auto monitoring requires the correct model, a verifiably empty region, and a verified phone unless PC only was selected', () => {
  const session = new WatchSession();
  for (const change of [{ baseline: idle }, { baseline: null }, { captureReady: false },
    { initialFrame: incoming }, { phoneVerified: false }, { online: false }]) {
    assert.throws(() => session.start({ ...autoReady, ...change }));
    assert.equal(session.active, false);
  }
  session.start({ ...autoReady, phoneVerified: false, online: false, localOnly: true, reminder: true });
  const [first] = timeline(session, incoming, 0, 1000);
  assert.equal(first.kind, 'call');
  session.accepted(first.id);
  assert.deepEqual(timeline(session, incoming, 1250, 9000), []);
  session.stop();
  assert.equal(session.localOnly, false);
});

test('[Legacy compatibility] a stalled auto capture cannot count toward entry or empty-view rearming', () => {
  const session = new WatchSession();
  session.start(autoReady);
  assert.equal(session.sample(incoming, 0), null);
  assert.equal(session.sample(incoming, 2200), null);
  assert.equal(session.sample(incoming, 2400), null);
  assert.equal(session.sample(incoming, 2600), null);
  assert.equal(session.sample(incoming, 2800).kind, 'call');
  session.sample(idle, 3000);
  session.sample(idle, 5200);
  assert.equal(session.waitingForClear, true);
});


test('[Legacy compatibility] slow but live auto capture can detect a static avatar', () => {
  const session = new WatchSession();
  session.start(autoReady);
  assert.equal(session.sample(incoming, 1000), null);
  assert.equal(session.sample(incoming, 2000)?.kind, 'call');
  assert.equal(session.sample(incoming, 3000), null);
});
