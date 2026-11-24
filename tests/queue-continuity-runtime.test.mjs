import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {Document, Event} from './helpers/admin-dom.cjs';

const settle = () => new Promise(resolve => setImmediate(resolve));
const noOp = () => {};

function createMonitor({frameCounter = false, savedStorage = new Map()} = {}) {
  // Run the asset actually shipped in Controller Home, including storage scoping.
  const embedded = readFileSync(new URL('../lib/queue-embedded.js', import.meta.url), 'utf8');
  const encoded = embedded.match(/const encoded='([^']+)'/)?.[1];
  assert.ok(encoded, 'Missing embedded Queue HTML');
  const html = Buffer.from(encoded, 'base64').toString('utf8').replaceAll('__QUEUE_ACCOUNT_NAMESPACE__', 'test-queue-account');
  const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
  assert.ok(script, 'Missing embedded Queue script');

  const doc = new Document();
  doc.body.innerHTML = html.match(/<body[^>]*>([\s\S]*?)<script>/)[1];
  const element = id => doc.getElementById(id);
  const cropEditor=element('areaEditor');
  assert.equal(cropEditor.tagName,'DETAILS');
  assert.equal(cropEditor.hasAttribute('open'),false);
  assert.equal(element('preview').closest('details'),cropEditor);
  assert.equal(element('cropWidth').closest('details'),cropEditor);
  assert.equal(element('arm').closest('details'),null);
  Object.defineProperty(element('log'), 'lastChild', {get() {return this.children.at(-1);}});

  const firstInstant = Date.UTC(2026, 0, 5, 8);
  let now = firstInstant;
  class Clock extends Date {
    constructor(...args) { super(...(args.length ? args : [now])); }
    static now() { return now; }
  }

  let pixels = new Uint8ClampedArray(32 * 16 * 4);
  function paintScene(scene) {
    // Capture can have a valid size while the shared window is still painting.
    for (let i = 0; i < pixels.length; i += 4) {
      const pixel = i / 4, x = pixel % video.videoWidth, y = Math.floor(pixel / video.videoWidth);
      const shade = scene === 'blank' ? 0 : scene === 'opening' ? 45 : (x < 6 || y === 4 ? 110 : 32);
      pixels.set([shade, shade, shade, 255], i);
    }
  }
  const canvas = {
    getImageData: () => ({data:pixels.slice()}), drawImage:noOp, clearRect:noOp,
    save:noOp, restore:noOp, strokeRect:noOp, fillRect:noOp
  };
  function addMediaProperties(video) {
    return Object.assign(video, {videoWidth:32, videoHeight:16, paused:false, readyState:4, currentTime:2, play:async () => {}});
  }
  const video = addMediaProperties(element('source'));
  let decodedFrames = 0;
  if (frameCounter) video.getVideoPlaybackQuality = () => ({totalVideoFrames: decodedFrames});
  paintScene('ready');
  const preview = element('preview');
  preview.getContext = () => canvas;
  preview.getBoundingClientRect = () => ({width:320, height:160, left:0, top:0});
  Object.assign(element('previewViewport'), {clientWidth:340, clientHeight:180});
  const create = doc.createElement.bind(doc);
  doc.createElement = tag => {
    const item = create(tag);
    if (tag === 'canvas') item.getContext = () => canvas;
    if (tag === 'video') addMediaProperties(item);
    return item;
  };

  let sourceSelections = 0;
  const track = {readyState:'live', muted:false, stop() {this.readyState = 'ended';}, addEventListener:noOp};
  const stream = {getTracks:() => [track], getVideoTracks:() => [track]};
  let selectSource=async()=>stream;
  const devices = {getDisplayMedia:async () => {sourceSelections++; return selectSource();}};

  const ringStarts = [], audioStarts = [];
  let audioState = 'suspended';
  class AudioContext {
    sampleRate = 8000;
    destination = {};
    get state() {return audioState;}
    get currentTime() {return (now - firstInstant) / 1000;}
    async resume() {audioState = 'running';}
    createBuffer(_, length) {return {getChannelData:() => new Float32Array(length)};}
    createGain() {
      return {connect:noOp, disconnect:noOp, gain:{setValueAtTime:noOp, linearRampToValueAtTime:noOp, cancelScheduledValues:noOp}};
    }
    createBufferSource() {
      return {connect:noOp, disconnect:noOp, stop:noOp, start() {audioStarts.push(now); if (this.loop) ringStarts.push(now);}};
    }
  }

  class Storage {
    constructor(values = new Map()) {this.values = values;}
    getItem(key) {return this.values.get(key) ?? null;}
    setItem(key, value) {this.values.set(key, String(value));}
    removeItem(key) {this.values.delete(key);}
  }
  const phoneEvents = [];
  let serviceStatus = 200;
  async function fakeProvider(url, request) {
    assert.equal(String(url), 'https://ntfy.sh/');
    const {topic, sequence_id} = JSON.parse(request.body);
    phoneEvents.push(sequence_id);
    return new Response(JSON.stringify({id:'test-receipt', event:'message', topic}), {status:serviceStatus});
  }

  const timers = new Map(), events = [], listeners = new Map();
  const page = {
    document:doc, location:{origin:'https://queue.example.test'}, AudioContext, Storage,
    localStorage:new Storage(savedStorage), sessionStorage:new Storage(), Date:Clock, crypto:globalThis.crypto,
    navigator:{onLine:true, mediaDevices:devices, locks:{request:(_, options, acquire) => acquire({})}},
    performance:{now:() => now - firstInstant}, AbortController, Uint8ClampedArray, URL, TextDecoder, TextEncoder,
    CustomEvent:Event, ResizeObserver:class {observe() {}}, fetch:fakeProvider,
    setTimeout:noOp, clearTimeout:noOp, clearInterval:noOp,
    setInterval(callback, interval) {timers.set(interval, callback); return interval;},
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    dispatchEvent(event) {
      if (event.type === 'vinoryx-queue-event') events.push(event.detail.id);
      for (const fn of listeners.get(event.type) || []) fn(event);
    }
  };
  page.window = page;
  page.parent = page;
  runInNewContext(script, page, {filename:'embedded-queue.js'});

  function sample(elapsed, fresh = true) {
    now += elapsed;
    if (fresh || frameCounter) video.currentTime += elapsed / 1000;
    if (fresh) decodedFrames++;
    timers.get(100)();
  }
  return {
    closeTrack:track, stream, ringStarts, audioStarts, phoneEvents, events, paintScene,
    async hold(duration, fresh = true) {
      for (let elapsed = 0; elapsed < duration; elapsed += 100) {
        sample(100, fresh);
        await settle();
      }
    },
    setPicker(pick){selectSource=pick;},
    resize(width,height){video.videoWidth=width;video.videoHeight=height;pixels=new Uint8ClampedArray(width*height*4);},
    area:()=>element('currentArea').textContent,
    status:()=>element('statusDetail').textContent,
    text:id=>element(id).textContent,
    isOpen:id=>element(id).open,
    isDisabled:id=>element(id).disabled,
    change(id,value) {
      const field=element(id);
      if (typeof value==='boolean') field.checked=value;
      else field.value=value;
      field.dispatchEvent(new Event('change'));
    },
    click:id => element(id).click(), state:() => page.VXQueueControl.state(),
    async sample(elapsed) {sample(elapsed); await settle();},
    async offer(sequence, elapsed) {
      // Change an additional patch while earlier patches remain on screen.
      const pixel = sequence * 9 * 4;
      pixels.fill(sequence % 2 ? 170 : 90, pixel, pixel + 5 * 4);
      sample(elapsed);
      await this.hold(400);
    },
    setHidden(hidden) {doc.hidden = hidden; doc.dispatchEvent(new Event('visibilitychange'));},
    setOnline(online) {page.navigator.onLine = online; page.dispatchEvent(new Event(online ? 'online' : 'offline'));},
    setPhoneStatus(status) {serviceStatus = status;},
    setAudioState(state) {audioState = state;},
    compact(value) {page.VXQueueControl.compact(value);},
    get collectorSize() {return element('log').children.length;},
    get elapsedHours() {return (now - firstInstant) / 3600000;},
    get sourceSelections() {return sourceSelections;},
    get controllerTheme() {return doc.body.dataset.theme;}
  };
}

test('Start ignores capture startup paints, then rings once per subsequent deal on the same share', async () => {
  const monitor = createMonitor();
  monitor.paintScene('blank');
  monitor.click('arm');
  await settle();
  await monitor.hold(3200); // A live track can deliver black frames until its window is painted.
  monitor.paintScene('opening');
  await monitor.hold(300);
  monitor.paintScene('ready');
  await monitor.hold(2500);

  assert.deepEqual({events: monitor.events.length, sounds: monitor.audioStarts.length, phone: monitor.phoneEvents.length},
    {events: 0, sounds: 0, phone: 0}, 'Attaching and painting the selected screen must be silent on every channel');
  assert.equal(monitor.state().health, 'watching');

  // A single transient paint after arming must also clear without a deal.
  monitor.paintScene('opening');
  await monitor.sample(100);
  await monitor.hold(500, false);
  monitor.paintScene('ready');
  await monitor.hold(600);
  assert.equal(monitor.events.length, 0);
  assert.equal(monitor.audioStarts.length, 0);
  assert.equal(monitor.phoneEvents.length, 0);

  await monitor.offer(1, 100);
  assert.equal(monitor.events.length, 1);
  monitor.click('compactSilence');
  await monitor.offer(2, 100);
  await monitor.hold(2000);
  assert.equal(monitor.sourceSelections, 1);
  assert.equal(monitor.state().armed, true);
  assert.equal(monitor.ringStarts.length, 2);
  assert.equal(monitor.events.length, 2);
  assert.deepEqual(monitor.phoneEvents, monitor.events);
  monitor.click('stop');
});

test('a frozen startup frame cannot arm detection on timer ticks alone', async () => {
  const monitor = createMonitor();
  monitor.click('arm');
  await settle();
  await monitor.hold(3000, false);
  assert.notEqual(monitor.state().health, 'watching', 'Repeated reads of the same video frame cannot establish stability');
  monitor.paintScene('opening');
  await monitor.hold(200);
  monitor.paintScene('ready');
  await monitor.hold(2500);
  assert.equal(monitor.state().health, 'watching');
  assert.equal(monitor.events.length, 0);
  assert.equal(monitor.audioStarts.length, 0);
  assert.equal(monitor.phoneEvents.length, 0);
  await monitor.offer(1, 100);
  assert.equal(monitor.ringStarts.length, 1);
  monitor.click('stop');
});

test('a running playback clock cannot confirm a frozen capture, and fresh frames recover without another Start', async () => {
  const monitor = createMonitor({frameCounter: true});
  monitor.click('arm');
  await settle();
  await monitor.hold(1500, false);
  assert.equal(monitor.state().health, 'settling');
  await monitor.hold(1800);
  assert.equal(monitor.state().health, 'watching');
  monitor.paintScene('opening');
  await monitor.sample(100); // A single unconfirmed change before the camera stalls.
  const lastSample = monitor.state().lastSampleAt;
  await monitor.hold(12000, false);
  assert.equal(monitor.state().health, 'recovering');
  assert.equal(monitor.state().lastSampleAt, lastSample);
  assert.ok(monitor.state().frameAge >= 12000);
  assert.equal(monitor.events.length, 0);
  assert.equal(monitor.audioStarts.length, 0);
  assert.equal(monitor.phoneEvents.length, 0);

  monitor.paintScene('ready');
  await monitor.hold(600);
  assert.equal(monitor.state().health, 'watching');
  assert.equal(monitor.events.length, 0);
  await monitor.offer(1, 100);
  assert.equal(monitor.sourceSelections, 1);
  assert.equal(monitor.ringStarts.length, 1);
  assert.deepEqual(monitor.phoneEvents, monitor.events);

  monitor.closeTrack.stop();
  await monitor.hold(300);
  assert.equal(monitor.state().health, 'needs-source');
  assert.equal(monitor.state().armed, true);
  assert.equal(monitor.state().sourceLive, false);
  assert.equal(monitor.events.length, 1);
  monitor.click('stop');
});

test('background scheduling can process new offers while reporting its limits and preserving the capture', async () => {
  const monitor = createMonitor({frameCounter: true});
  monitor.click('arm');
  await settle();
  await monitor.hold(1800);
  monitor.compact(true);
  monitor.setHidden(true);
  await monitor.offer(1, 100);
  assert.equal(monitor.state().health, 'background-limited');
  monitor.click('compactSilence');
  await monitor.offer(2, 1000);
  await monitor.hold(2000);
  assert.equal(monitor.state().health, 'background-limited');
  assert.equal(monitor.state().events, 2);
  assert.equal(monitor.ringStarts.length, 2);
  assert.deepEqual(monitor.phoneEvents, monitor.events);
  monitor.setHidden(false);
  assert.equal(monitor.state().health, 'watching');
  assert.equal(monitor.sourceSelections, 1);
  monitor.click('stop');
});

test('resuming the retained source silently establishes its new idle appearance', async () => {
  const monitor = createMonitor();
  monitor.click('arm');
  await settle();
  await monitor.hold(2500);
  await monitor.offer(1, 100);
  assert.equal(monitor.events.length, 1);
  monitor.click('arm');
  assert.equal(monitor.state().armed, false);
  monitor.paintScene('opening');
  await monitor.hold(500);
  monitor.click('arm');
  await settle();
  await monitor.hold(200);
  monitor.paintScene('ready');
  await monitor.hold(2500);
  assert.equal(monitor.state().health, 'watching');
  assert.equal(monitor.events.length, 1);
  assert.equal(monitor.ringStarts.length, 1);
  await monitor.offer(2, 100);
  assert.equal(monitor.ringStarts.length, 2);
  assert.equal(monitor.events.length, 2);
  assert.deepEqual(monitor.phoneEvents, monitor.events);
  assert.equal(monitor.sourceSelections, 1);
  monitor.click('stop');
});

test('replacing an armed capture seeds the new screen without replaying startup activity', async () => {
  const monitor = createMonitor();
  monitor.click('arm');
  await settle();
  await monitor.hold(2500);
  await monitor.offer(1, 100);
  monitor.click('silenceChime');

  const replacement = {readyState: 'live', muted: false, addEventListener: noOp, stop() { this.readyState = 'ended'; }};
  monitor.setPicker(async () => ({getTracks: () => [replacement], getVideoTracks: () => [replacement]}));
  monitor.paintScene('blank');
  monitor.click('connect');
  await settle();
  assert.equal(monitor.closeTrack.readyState, 'ended');
  await monitor.hold(3000);
  monitor.paintScene('ready');
  await monitor.hold(2500);
  assert.equal(monitor.state().health, 'watching');
  assert.equal(monitor.events.length, 1);
  assert.equal(monitor.ringStarts.length, 1);
  await monitor.offer(2, 100);
  assert.equal(monitor.state().armed, true);
  assert.equal(monitor.ringStarts.length, 2);
  assert.equal(monitor.events.length, 2);
  assert.deepEqual(monitor.phoneEvents, monitor.events);
  monitor.click('stop');
  assert.equal(replacement.readyState, 'ended');
});

test('embedded Queue stays armed across an eight-hour virtual shift and recovers independent outputs', async t => {
  const monitor = createMonitor();
  monitor.click('arm');
  await settle();
  assert.equal(monitor.sourceSelections,1);
  await monitor.hold(2500);
  assert.equal(monitor.state().health,'watching');
  assert.equal(monitor.state().events,0);
  await monitor.offer(1, 100);
  assert.equal(monitor.state().events, 1);
  assert.equal(monitor.ringStarts.length, 1);

  monitor.click('silenceChime');
  monitor.compact(true);
  monitor.click('themeToggle');
  assert.equal(monitor.controllerTheme, 'light');
  monitor.setHidden(true);
  assert.equal(monitor.state().health, 'background-limited');
  monitor.setHidden(false);

  for (let sequence = 2; sequence <= 33; sequence++) {
    monitor.click('compactSilence');
    if (sequence === 12) monitor.setOnline(false);
    if (sequence === 13) monitor.setOnline(true);
    if (sequence === 18) monitor.setPhoneStatus(503);
    if (sequence === 19) monitor.setPhoneStatus(200);
    if (sequence === 25) monitor.setAudioState('suspended');
    await monitor.offer(sequence, 900000 + (sequence % 5) * 93);
    assert.equal(monitor.state().events, sequence);
    assert.equal(monitor.state().armed, true);
    if (sequence === 25) {
      assert.equal(monitor.ringStarts.length, sequence - 1, 'PC output is suspended');
      assert.ok(monitor.phoneEvents.includes(monitor.events.at(-1)), 'Phone dispatch proceeds while PC audio is unavailable');
      monitor.setAudioState('running');
    }
    await monitor.sample(2000);
    assert.equal(monitor.state().events, sequence, 'Unchanged frames do not create fresh activity');
    assert.equal(monitor.ringStarts.length, sequence, 'PC output dispatches or retries the fresh event');
  }
  assert.ok(monitor.elapsedHours >= 8);
  assert.equal(monitor.sourceSelections, 1);
  assert.equal(new Set(monitor.events).size, 33);
  assert.equal(monitor.phoneEvents.length, 32, 'The expired offline event is never sent later');
  assert.equal(new Set(monitor.phoneEvents).size, 32, 'Unknown provider acceptance is never retried as a second ring');
  assert.equal(monitor.state().health, 'watching');
  assert.ok(monitor.collectorSize <= 40);

  monitor.compact(false);
  monitor.click('resetArea');
  monitor.click('cancelArea');
  assert.equal(monitor.state().armed, true);
  monitor.click('stop');
  assert.equal(monitor.closeTrack.readyState, 'ended');
  await monitor.offer(34, 500);
  assert.equal(monitor.state().armed, false);
  assert.equal(monitor.state().events, 33);
  t.diagnostic(`${monitor.elapsedHours.toFixed(2)} virtual hours. Synthetic frames, Web Audio sources and phone receipts. No external notifications.`);
});


test('picker cancellation keeps the previous watcher running; Stop discards an outstanding first selection', async () => {
  const monitor=createMonitor();
  const cancelled=()=>{const error=new Error('picker cancelled');error.name='NotAllowedError';throw error;};
  monitor.setPicker(cancelled);
  monitor.click('arm');await settle();
  assert.equal(monitor.state().armed,false);
  assert.match(monitor.status(),/picker was cancelled/i);

  monitor.setPicker(async()=>monitor.stream);
  monitor.click('arm');await settle();
  await monitor.hold(2500);
  assert.equal(monitor.state().health,'watching');
  assert.match(monitor.area(),/32 × 16/);
  monitor.setPicker(cancelled);
  monitor.click('connect');await settle();
  assert.equal(monitor.state().armed,true);
  await monitor.offer(1,100);
  assert.equal(monitor.ringStarts.length,1);
  monitor.click('stop');

  const pending=createMonitor();let resolve;
  pending.setPicker(()=>new Promise(r=>{resolve=r;}));
  pending.click('arm');pending.click('stop');
  resolve(pending.stream);await settle();
  assert.equal(pending.state().armed,false);
  assert.equal(pending.closeTrack.readyState,'ended');
  assert.equal(pending.ringStarts.length,0);
});

test('a shared window resize automatically covers the new screen and seeds a fresh frame', async () => {
  const monitor=createMonitor();
  monitor.click('arm');await settle();
  await monitor.hold(2500);
  await monitor.offer(1,100);
  assert.equal(monitor.state().events,1);
  monitor.click('compactSilence');
  monitor.resize(40,24);
  await monitor.sample(100);
  monitor.paintScene('ready');
  await monitor.hold(2500);
  assert.match(monitor.area(),/40 × 24/);
  assert.equal(monitor.state().events,1);
  await monitor.offer(2,100);
  assert.equal(monitor.state().events,2);
  assert.equal(monitor.ringStarts.length,2);
  assert.equal(monitor.sourceSelections,1);
  monitor.click('stop');
});

test('the six primary actions reuse the actual Queue controls', async () => {
  const monitor = createMonitor();
  monitor.click('quickPhone');
  assert.equal(monitor.isOpen('phonePanel'), true);
  assert.equal(monitor.isOpen('pairDetails'), true);
  monitor.click('quickArea');
  assert.equal(monitor.isOpen('advanced'), true);
  assert.equal(monitor.isOpen('areaEditor'), true);
  monitor.click('quickTest');
  await settle();
  assert.equal(monitor.audioStarts.length, 1);
  assert.equal(monitor.phoneEvents.length, 0);
  monitor.click('arm');
  await settle();
  await monitor.hold(1800);
  await monitor.offer(1, 100);
  assert.equal(monitor.ringStarts.length, 1);
  monitor.click('quickAcknowledge');
  await monitor.offer(2, 100);
  assert.equal(monitor.ringStarts.length, 2);
  monitor.click('pauseWatch');
  assert.equal(monitor.state().health, 'paused');
  assert.equal(monitor.state().sourceLive, true);
  monitor.click('stopCapture');
  assert.equal(monitor.closeTrack.readyState, 'ended');
});

test('the owner can pause after capture is revoked without reopening the screen picker', async () => {
  const monitor = createMonitor();
  monitor.click('arm');
  await settle();
  await monitor.hold(1800);
  monitor.closeTrack.stop();
  await monitor.hold(100);
  assert.equal(monitor.state().health, 'needs-source');
  monitor.click('pauseWatch');
  assert.equal(monitor.state().armed, false);
  assert.equal(monitor.state().health, 'paused');
  assert.equal(monitor.sourceSelections, 1);
});

test('a phone receipt survives reload for its exact pairing, independently of PC and network status', async () => {
  const savedStorage = new Map();
  const monitor = createMonitor({savedStorage});
  monitor.click('quickPhone');
  monitor.click('testPhone');
  await settle();
  assert.equal(monitor.isDisabled('phoneConfirmed'), false);
  assert.equal(monitor.state().phoneVerified, false, 'Provider acceptance is not device receipt');
  assert.equal(monitor.text('quickPhoneState'), 'Test needed');
  monitor.change('phoneConfirmed', true);
  // Web Crypto completes on a native thread and is deliberately asynchronous.
  for (let tries = 0; tries < 50 && ![...savedStorage.keys()].some(key=>key.endsWith('phone-receipt-v1')); tries++) {
    await new Promise(resolve=>setTimeout(resolve,5));
  }
  const receiptKey = [...savedStorage.keys()].find(key=>key.endsWith('phone-receipt-v1'));
  assert.ok(receiptKey);
  assert.match(monitor.text('lastPhoneReceipt'), /Last locked-phone test confirmed/);

  const reloaded = createMonitor({savedStorage});
  for (let tries = 0; tries < 50 && reloaded.text('quickPhoneState') !== 'Last test confirmed'; tries++) {
    await new Promise(resolve=>setTimeout(resolve,5));
  }
  assert.equal(reloaded.text('quickPhoneState'), 'Last test confirmed');
  assert.equal(reloaded.state().phoneVerified, false, 'A saved receipt is historical, not a new device test');
  reloaded.click('arm');
  await settle();
  await reloaded.hold(1800);
  reloaded.setOnline(false);
  assert.equal(reloaded.text('quickPhoneState'), 'Offline');
  assert.equal(reloaded.state().health, 'watching');
  reloaded.setOnline(true);
  assert.equal(reloaded.text('quickPhoneState'), 'Last test confirmed');
  reloaded.change('topic', 'fictional-replacement-topic-123');
  assert.equal(reloaded.text('quickPhoneState'), 'Test needed');
  assert.equal(savedStorage.has(receiptKey), false);
  reloaded.click('stop');
});
