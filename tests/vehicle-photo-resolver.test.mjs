import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createContext, runInContext} from 'node:vm';
import {Document, Event} from './helpers/admin-dom.cjs';
import {createVehicleMediaService} from '../lib/vehicle-media.mjs';

const resolver = readFileSync(new URL('../lib/vehicle-photo-resolver.js', import.meta.url), 'utf8');
const manual = readFileSync(new URL('../lib/vehicle-photo.js', import.meta.url), 'utf8');
const VIN = '7MMVABDM3RN123456', OTHER = '7MMVABDM3RN123457';
const DATA = 'data:image/webp;base64,YWN0dWFsLXZlaGljbGU=';
const MODEL = 'data:image/png;base64,bW9kZWwtcGhvdG8=';
const VEHICLE = {vin: VIN, year: '2024', make: 'Mazda', model: 'CX-50'};
const OEM = 'https://www.mazdausa.com/siteassets/vehicles/2024/cx-50.png';
const flush = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };
function result(vehicle = VEHICLE, extra = {}) {
  return {version: 1, ...vehicle, image: {url: OEM, sourceUrl: 'https://www.mazdausa.com/vehicles/cx-50', sourceName: 'Mazda USA', match: 'year-make-model'},
    color: null, colorStatus: 'not-configured', ...extra};
}
function fixture({vehicle = VEHICLE, withModel = false, uploaded = false, modelChoice = false, importing = false, library = null} = {}) {
  const doc = new Document(), manager = new Document();
  doc.body.innerHTML = '<div id="liveSlideFrame"><svg><text>Existing presentation</text></svg></div>';
  manager.body.innerHTML = '<div id="vxHeaderNavigation"></div><section id="vxUnifiedVehicle"><input data-vx-vehicle-field="vin"></section>';
  let epoch = 1, clock = 0, timerId = 0;
  const timers = new Map(), storage = new Map(), requests = [], images = [], calls = {native: 0, manager: 0, finish: 0, libraryMount: 0, libraryOpen: 0};
  const key = v => [v.year, v.make, v.model].join(':');
  if (uploaded) storage.set('vinoryx.vehicle-photo.v1.' + vehicle.vin, JSON.stringify({version: 1, vin: vehicle.vin, data: DATA}));
  if (modelChoice) storage.set('vinoryx.model-photo.v1.' + key(vehicle), MODEL);
  const make = doc.createElement.bind(doc);
  doc.createElement = tag => {
    const node = make(tag);
    if (tag === 'canvas') { node.getContext = () => ({fillRect() {}, drawImage() {}}); node.toDataURL = () => DATA; }
    return node;
  };
  const native = Object.freeze({modelKey: key, mount: () => 'model-editor', show(frame, step, value) {
    calls.native++; frame.querySelector('.vx-model-photo')?.remove();
    const chosen = storage.get('vinoryx.model-photo.v1.' + key(value));
    if ((!withModel && !chosen) || step?.label !== 'Welcome') return;
    const figure = doc.createElement('figure'); figure.className = 'vx-model-photo';
    const image = doc.createElement('img'); image.setAttribute('src', chosen || 'native-model-image');
    const caption = doc.createElement('figcaption'); caption.textContent = chosen ? 'Model illustration' : 'Manufacturer model illustration';
    figure.append(image, caption); frame.appendChild(figure);
  }});
  class TestURL extends URL { static createObjectURL() { return 'blob:local'; } static revokeObjectURL() {} }
  const context = createContext({document: doc, console, URL: TestURL, URLSearchParams, AbortController,
    Date: class extends Date { static now() { return clock; } },
    setTimeout(fn, delay = 0) { const id = ++timerId; timers.set(id, {id, fn, at: clock + delay}); return id; },
    clearTimeout(id) { timers.delete(id); },
    state: {form: {...vehicle}}, v59QC: {importBusy: importing},
    VXDealSession: {get epoch() { return epoch; }, finish() { calls.finish++; return 'finished'; }},
    VXModelPhotos: native,
    VXVehiclePhotoLibrary: library && {
      list: typeof library === 'function' ? library : () => library,
      mount() { calls.libraryMount++; }, open() { calls.libraryOpen++; return true; },
    },
    liveState: {index: 0, steps: [{label: 'Welcome'}, {label: 'Coverage'}, {label: 'Welcome'}], f: {...vehicle}, vxDealEpoch: epoch},
    v38Manager: {closed: false, document: manager},
    v38RenderManager() { calls.manager++; return 'manager-render'; }, v38OpenManager: () => 'manager-open',
    v38RenderMenu: () => 'menu-render', v34SyncCoreDealData: () => 'core-synchronized',
    v46LiveSetInput: () => false,
    localStorage: {getItem: k => storage.get(k) || null, setItem: (k, v) => storage.set(k, v), removeItem: k => storage.delete(k)},
    Image: class {constructor() { this.naturalWidth = 1600; this.naturalHeight = 900; images.push(this); } set src(value) { this.url = value; }},
    fetch(url, options) { return new Promise((resolve, reject) => { requests.push({url, options,
      respond(payload, ok = true) { resolve({ok, json: async () => payload}); }, reject}); }); },
  });
  runInContext(manual, context); runInContext(resolver, context);
  const frame = doc.getElementById('liveSlideFrame');
  return {context, api: context.VXVehicleMedia, doc, manager, frame, requests, calls, timers, storage, images, native,
    status: () => manager.querySelector('[data-vx-oem-status]').textContent,
    photo: () => frame.querySelector('.vx-model-photo'),
    show() { context.VXModelPhotos.show(frame, context.liveState.steps[context.liveState.index], context.liveState.f); },
    async advance(ms) {
      const until = clock + ms;
      for (;;) {
        const task = [...timers.values()].filter(item => item.at <= until).sort((a, b) => a.at - b.at || a.id - b.id)[0];
        if (!task) break;
        timers.delete(task.id); clock = task.at; task.fn(); await flush();
      }
      clock = until; await flush();
    },
    async respond(payload = result(), index = requests.length - 1) { requests[index].respond(payload); await flush(); },
    next(next = {...vehicle, vin: OTHER}, {replace = true, syncDeck = true, bump = true} = {}) {
      if (bump) epoch++;
      if (replace) context.state.form = {...next}; else Object.assign(context.state.form, next);
      if (syncDeck) { context.liveState.f = {...next}; context.liveState.vxDealEpoch = epoch; }
    },
  };
}

test('Mazda receives a background OEM fallback without a paint API key, with explicit color status', async () => {
  const f = fixture(), svg = f.frame.querySelector('svg');
  assert.equal(f.photo(), null, 'no generic car is invented while loading');
  await f.advance(249); assert.equal(f.requests.length, 0);
  await f.advance(1); assert.equal(f.requests.length, 1);
  assert.equal(f.requests[0].url, '/app/vehicle-media');
  assert.equal(f.requests[0].options.method, 'POST');
  assert.equal(f.requests[0].options.credentials, 'same-origin');
  assert.deepEqual(Object.fromEntries(new URLSearchParams(f.requests[0].options.body)), VEHICLE);
  await f.respond();
  assert.equal(f.photo().querySelector('img').getAttribute('src'), OEM);
  assert.equal(f.photo().querySelector('img').referrerPolicy, 'no-referrer');
  assert.equal(f.photo().querySelector('figcaption').textContent, 'OEM model photo · Color may vary');
  assert.match(f.status(), /VIN color source not connected/);
  assert.equal(f.frame.querySelector('svg'), svg, 'existing slide is not rebuilt');
  assert.equal(f.context.liveState.index, 0);
  assert.equal(f.context.VXModelPhotos.mount, f.native.mount, 'model editor remains available');
});

test('verified exact-VIN color only labels the customer image when its paint metadata also matches', async () => {
  for (const matched of [true, false]) {
    const f = fixture(); await f.advance(250);
    await f.respond(result(VEHICLE, {
      colorStatus: 'verified', color: {name: 'Polymetal Gray Metallic', code: '47C', sourceName: 'VIN build record', sourceUrl: 'https://api.auto.dev/vin/' + VIN},
      image: {...result().image, match: 'vin-color', colorName: matched ? 'Polymetal Gray Metallic' : 'Soul Red Crystal Metallic', colorCode: matched ? '47C' : '46V'},
    }));
    assert.equal(f.photo().querySelector('figcaption').textContent, matched ? 'OEM photo · Polymetal Gray Metallic' : 'OEM model photo · Color may vary');
    assert.match(f.status(), /VIN paint: Polymetal Gray Metallic/);
  }
  const catalog = fixture(); await catalog.advance(250);
  await catalog.respond(result(VEHICLE, {image: {...result().image, match: 'vin-color', colorName: 'Soul Red Crystal Metallic', colorCode: '46V'},
    color: {name: 'Soul Red Crystal Metallic', code: '46V'}, colorStatus: 'not-configured'}));
  assert.equal(catalog.photo().querySelector('figcaption').textContent, 'OEM model photo · Color may vary');
  assert.doesNotMatch(catalog.status(), /Soul Red|VIN paint:/);
});

test('wrong VIN, wrong model year, and wrong model cannot replace native illustrations', async () => {
  for (const replacement of [{vin: OTHER}, {year: '2025'}, {model: 'CX-5'}]) {
    const f = fixture({withModel: true}); const nativePhoto = f.photo(); await f.advance(250);
    await f.respond(result({...VEHICLE, ...replacement}));
    assert.equal(f.photo(), nativePhoto);
    assert.equal(f.frame.querySelector('[data-vx-oem-photo]'), null);
    assert.match(f.status(), /temporarily unavailable/);
  }
});

test('a new deal or replacement form ignores late responses even for the same year/make/model', async () => {
  for (const next of [{...VEHICLE, vin: OTHER}, VEHICLE]) {
    const f = fixture(); await f.advance(250);
    f.next(next); f.context.v38RenderManager();
    assert.equal(f.requests[0].options.signal.aborted, true);
    await f.respond(result(), 0); assert.equal(f.photo(), null);
    await f.advance(250); assert.equal(f.requests.length, 2);
    await f.respond(result(next), 1);
    assert.equal(f.photo().querySelector('img').getAttribute('src'), OEM);
  }
  const replaced = fixture(); await replaced.advance(250);
  replaced.next(VEHICLE, {bump: false}); replaced.context.v38RenderManager();
  await replaced.respond(result(), 0); assert.equal(replaced.photo(), null, 'form identity also fences stale work');
});

test('a stale live deck is cleared and neither later Welcome pages nor ordinary slides receive a photo', async () => {
  const f = fixture({withModel: true}); await f.advance(250); await f.respond();
  f.next({...VEHICLE, vin: OTHER}, {syncDeck: false}); f.context.v38RenderManager();
  assert.equal(f.photo(), null);
  f.next(VEHICLE); f.context.liveState.index = 2; f.show(); assert.equal(f.photo(), null);
  f.context.liveState.index = 1; f.show(); assert.equal(f.photo(), null);
});

test('Manager refreshes reuse the fallback and fetched image; a lookup is single-flight and expires without polling', async () => {
  const f = fixture({withModel: true}), initial = f.photo();
  for (let n = 0; n < 12; n++) { f.context.v38RenderManager(); f.context.v38OpenManager(); f.show(); }
  assert.equal(f.photo(), initial); assert.equal(f.calls.native, 1);
  await f.advance(250);
  for (let n = 0; n < 12; n++) f.context.v38RenderManager();
  assert.equal(f.requests.length, 1);
  await f.respond(); const remote = f.photo();
  for (let n = 0; n < 12; n++) f.context.v38RenderManager();
  assert.equal(f.photo(), remote); assert.equal(f.requests.length, 1);
  await f.advance(300000); assert.equal(f.requests.length, 1, 'cache expiry does not create a poll');
  f.context.v38RenderManager(); await f.advance(250); assert.equal(f.requests.length, 2);
  assert.equal(f.manager.querySelectorAll('[data-vx-oem-refresh]').length, 1);
  assert.equal(f.manager.querySelectorAll('[data-vx-oem-status]').length, 1);
});

test('network failure and timeout leave the presentation usable and respect a retry cooldown', async () => {
  for (const mode of ['network', 'timeout']) {
    const f = fixture({withModel: true}); await f.advance(250);
    if (mode === 'network') { f.requests[0].reject(Error('offline')); await flush(); }
    else { await f.advance(9000); assert.equal(f.requests[0].options.signal.aborted, true); }
    assert.equal(f.photo().querySelector('img').getAttribute('src'), 'native-model-image');
    assert.match(f.status(), /temporarily unavailable/);
    for (let n = 0; n < 10; n++) f.context.v38RenderManager();
    await f.advance(1000); assert.equal(f.requests.length, 1);
    await f.advance(60000); assert.equal(f.requests.length, 1);
    f.context.v38RenderManager(); await f.advance(250); assert.equal(f.requests.length, 2);
  }
});

test('uploaded VIN images stay first and removing one restores the cached OEM photo immediately', async () => {
  const f = fixture({uploaded: true}); await f.advance(250);
  const actual = f.photo(); await f.respond();
  assert.equal(f.photo(), actual); assert.equal(f.photo().querySelector('img').getAttribute('src'), DATA);
  assert.equal(f.photo().hasAttribute('data-vx-vehicle-photo'), true);
  assert.match(f.status(), /Your VIN photo is selected/);
  f.context.VXVehiclePhoto.remove();
  assert.equal(f.photo().querySelector('img').getAttribute('src'), OEM);
  assert.equal(f.requests.length, 1); assert.equal(f.context.liveState.index, 0);
  const svg = f.frame.querySelector('svg');
  const upload = f.context.VXVehiclePhoto.saveFile({type: 'image/jpeg', size: 20000});
  f.images.at(-1).onload(); await upload;
  assert.equal(f.photo().querySelector('img').getAttribute('src'), DATA);
  assert.equal(f.frame.querySelector('svg'), svg);
});

test('a failed remote image falls back once and manual refresh can retry it', async () => {
  const f = fixture({withModel: true}); await f.advance(250); await f.respond();
  f.photo().querySelector('img').onerror(); const fallback = f.photo();
  assert.equal(fallback.querySelector('img').getAttribute('src'), 'native-model-image');
  for (let n = 0; n < 20; n++) f.context.v38RenderManager();
  assert.equal(f.photo(), fallback); assert.equal(f.requests.length, 1);
  assert.match(f.status(), /OEM image unavailable/);
  f.manager.querySelector('[data-vx-oem-refresh]').onclick(); await f.advance(0);
  assert.equal(f.requests.length, 2); await f.respond();
  assert.equal(f.photo().querySelector('img').getAttribute('src'), OEM);
});

test('an explicitly selected model illustration remains editable and takes priority over catalog results', async () => {
  const f = fixture({modelChoice: true}); await f.advance(250); await f.respond();
  assert.equal(f.photo().querySelector('img').getAttribute('src'), MODEL);
  assert.match(f.status(), /Your model illustration is selected/);
  f.storage.delete('vinoryx.model-photo.v1.2024:Mazda:CX-50'); f.show();
  assert.equal(f.photo().querySelector('img').getAttribute('src'), OEM);
});

test('a blank VIN can get an exact-YMM OEM model photo, but invalid VINs and missing identity do not query', async () => {
  const blank = fixture({vehicle: {...VEHICLE, vin: ''}}); await blank.advance(250);
  await blank.respond(result({...VEHICLE, vin: ''}));
  assert.equal(blank.photo().querySelector('figcaption').textContent, 'OEM model photo · Color may vary');
  for (const vehicle of [{...VEHICLE, vin: 'NOTAVIN'}, {...VEHICLE, year: ''}, {...VEHICLE, make: 'Not confirmed'}, {...VEHICLE, model: ''}]) {
    const f = fixture({vehicle}); await f.advance(1000);
    assert.equal(f.requests.length, 0); assert.equal(f.photo(), null);
    assert.equal(f.manager.querySelector('[data-vx-oem-refresh]').disabled, true);
  }
});

test('screenshot import waits for its final settled canonical vehicle and input changes schedule a bounded refresh', async () => {
  const f = fixture({importing: true}); await f.advance(1000); assert.equal(f.requests.length, 0);
  f.next({...VEHICLE, vin: OTHER}); f.context.v59QC.importBusy = false;
  assert.equal(f.context.VXDealSession.finish(), 'finished'); await f.advance(250);
  assert.equal(f.requests.length, 1); assert.equal(new URLSearchParams(f.requests[0].options.body).get('vin'), OTHER);
  await f.respond(result({...VEHICLE, vin: OTHER}));
  f.next({...VEHICLE, year: '2025'});
  f.manager.querySelector('input').dispatchEvent(new Event('change', {bubbles: true}));
  await f.advance(250); assert.equal(f.requests.length, 2);
  assert.equal(new URLSearchParams(f.requests[1].options.body).get('year'), '2025');
});

test('the in-memory cache stays bounded across many vehicles', async () => {
  const f = fixture(); await f.advance(250); await f.respond();
  for (let n = 0; n < 25; n++) {
    const vehicle = {...VEHICLE, vin: '7MMVABDM3RN' + String(200000 + n)};
    f.next(vehicle); f.context.v38RenderManager(); await f.advance(250); await f.respond(result(vehicle));
  }
  const count = f.requests.length;
  f.next(VEHICLE); f.context.v38RenderManager(); await f.advance(250);
  assert.equal(f.requests.length, count + 1, 'the oldest VIN cache entry is evicted');
});

const TLX = {vin: '19UUB3F69LA999999', year: '2020', make: 'Acura', model: 'TLX'};
const tlxResult = vehicle => createVehicleMediaService({fetcher: async () => {throw Error('No provider required');}})(vehicle || TLX);

test('2020 TLX loads a local car picture and changes color from the controller without rebuilding or leaving the slide', async () => {
  const f = fixture({vehicle: TLX}), svg = f.frame.querySelector('svg');
  const originalForm = JSON.stringify(f.context.state.form);
  const payload = await tlxResult();
  await f.advance(250); await f.respond(payload);
  assert.equal(f.photo().querySelector('img').getAttribute('src'), payload.image.url);
  assert.equal(f.photo().querySelector('figcaption').textContent, 'OEM model photo · Color may vary');
  assert.match(f.photo().querySelector('img').alt, /OEM/);
  assert.match(f.status(), /OEM model photo ready/);
  const select = f.manager.querySelector('[data-vx-photo-color]');
  assert.equal(select.closest('#vxHeaderNavigation').id, 'vxHeaderNavigation');
  assert.equal(select.disabled, false);
  assert.equal(select.children.length, 9, 'eight sourced colors plus Auto');
  assert.equal(f.api.colors().length, 8);
  select.value = 'BLACK';
  // Production Manager captures input before the select's change handler. A
  // false-return native capture used to remount and reset this value to Auto.
  const event = new Event('input', {target: select});
  assert.equal(f.context.v46LiveSetInput(event), true);
  assert.equal(select.value, 'BLACK');
  select.onchange();
  const black = f.photo();
  assert.equal(black.querySelector('img').getAttribute('src'), '/vehicle-images/acura/2020-tlx/front-three-quarter-black.png');
  assert.match(black.querySelector('figcaption').textContent, /Black selected/);
  assert.doesNotMatch(black.querySelector('figcaption').textContent, /OEM|Majestic|NH-893/);
  assert.match(f.status(), /selected by you/);
  assert.doesNotMatch(f.status(), /VIN paint:/);
  assert.equal(f.frame.querySelector('svg'), svg);
  assert.equal(f.context.liveState.index, 0);
  assert.equal(JSON.stringify(f.context.state.form), originalForm, 'picture choices never rewrite deal/vehicle data');
  assert.equal(f.requests.length, 1, 'color changes use the loaded catalog without another provider request');
  assert.equal(f.api.setColor('NOT-A-CATALOG-COLOR'), false);
  assert.equal(f.photo(), black, 'unsupported color leaves the available vehicle image intact');
  f.context.liveState.index = 1; f.show(); assert.equal(f.photo(), null);
  assert.equal(f.api.setColor('R568P'), true); assert.equal(f.photo(), null, 'ordinary slides do not gain a vehicle photo');
  f.context.liveState.index = 0; f.show();
  assert.match(f.photo().querySelector('img').getAttribute('src'), /performance-red-pearl/);
  assert.equal(f.api.setColor(''), true);
  assert.equal(f.photo().querySelector('img').getAttribute('src'), payload.image.url);
});

test('manual picture color stays separate from verified VIN paint and Auto restores the verified picture', async () => {
  const f = fixture({vehicle: TLX}), payload = await tlxResult();
  payload.colorStatus = 'verified';
  payload.color = {name: 'Modern Steel Metallic', code: 'NH-797M', sourceName: 'VIN build record', sourceUrl: 'https://api.auto.dev/build/synthetic'};
  payload.image = {...payload.colors.find(color => color.code === 'NH-797M'), match: 'vin-color', colorName: payload.color.name, colorCode: payload.color.code};
  await f.advance(250); await f.respond(payload);
  assert.equal(f.photo().querySelector('figcaption').textContent, 'Model photo · Modern Steel Metallic');
  f.api.setColor('BLACK');
  assert.match(f.status(), /Display color: Black, selected by you/);
  assert.match(f.status(), /VIN paint: Modern Steel Metallic/);
  assert.match(f.photo().querySelector('figcaption').textContent, /selected/);
  f.api.setColor('');
  assert.equal(f.photo().querySelector('figcaption').textContent, 'Model photo · Modern Steel Metallic');
  assert.equal([...f.storage.keys()].some(key => key.startsWith('vinoryx.vehicle-media-color.')), false);
});

test('picture color is remembered for its VIN while stale handlers and later deals cannot carry it across', async () => {
  const f = fixture({vehicle: TLX}), payload = await tlxResult();
  await f.advance(250); await f.respond(payload); f.api.setColor('BLACK');
  const select = f.manager.querySelector('[data-vx-photo-color]'), staleChange = select.onchange;
  const next = {...TLX, vin: '19UUB3F69LA999998'};
  f.next(next); f.context.v38RenderManager(); await f.advance(250); await f.respond(await tlxResult(next));
  select.value = 'R568P'; staleChange();
  assert.equal(f.photo().querySelector('img').getAttribute('src'), payload.image.url, 'the stale handler is fenced by form, epoch and vehicle');
  assert.doesNotMatch(f.status(), /Display color:/);
  f.next(TLX); f.context.v38RenderManager();
  assert.match(f.photo().querySelector('img').getAttribute('src'), /front-three-quarter-black/, 'returning to the same VIN recalls its own choice');
  const blank = {...TLX, vin: ''};
  f.next(blank); f.context.v38RenderManager(); await f.advance(250); await f.respond(await tlxResult(blank));
  f.api.setColor('R568P');
  f.next(blank); f.context.v38RenderManager();
  assert.equal(f.photo().querySelector('img').getAttribute('src'), payload.image.url, 'a no-VIN choice is limited to the current deal');
});

test('unavailable selected-color and default files fail over through known model images without blanking the slide', async () => {
  const f = fixture({vehicle: TLX}), payload = await tlxResult();
  payload.colors = payload.colors.filter(color => color.name === 'Black' || color.code === 'R-568P');
  await f.advance(250); await f.respond(payload); f.api.setColor('R568P');
  f.photo().querySelector('img').onerror();
  assert.equal(f.photo().querySelector('img').getAttribute('src'), payload.image.url);
  assert.match(f.status(), /Selected color image unavailable/);
  f.photo().querySelector('img').onerror();
  assert.equal(f.photo().querySelector('img').getAttribute('src'), payload.fallbacks[0].url, 'attributed stock picture remains when the manufacturer image fails');
  assert.equal(f.photo().querySelector('figcaption').textContent, 'Model photo · Color may vary');
  assert.equal(f.requests.length, 1);
  assert.equal(f.context.liveState.index, 0);
});

test('a failed verified-color image uses the official model fallback before another catalog color', async () => {
  const f=fixture({vehicle:TLX}),payload=await tlxResult();
  const official={...payload.image};
  payload.colorStatus='verified';
  payload.color={name:'Modern Steel Metallic',code:'NH-797M',sourceName:'VIN build record',sourceUrl:'https://api.auto.dev/build/synthetic'};
  payload.image={...payload.colors.find(color=>color.code==='NH-797M'),match:'vin-color',colorName:'Modern Steel Metallic',colorCode:'NH-797M'};
  payload.fallbacks=[official,...payload.fallbacks];
  await f.advance(250);await f.respond(payload);
  f.photo().querySelector('img').onerror();
  assert.equal(f.photo().querySelector('img').getAttribute('src'),official.url);
  assert.equal(f.photo().querySelector('figcaption').textContent,'OEM model photo · Color may vary');
  assert.equal(f.requests.length,1);
});

test('quick color selection preserves VIN uploads and explicitly selected model illustrations', async () => {
  for (const mode of ['uploaded', 'modelChoice']) {
    const f = fixture({vehicle: TLX, [mode]: true}), payload = await tlxResult();
    await f.advance(250); await f.respond(payload);
    const photo = f.photo(), select = f.manager.querySelector('[data-vx-photo-color]');
    assert.equal(select.disabled, true);
    assert.equal(f.api.setColor('BLACK'), false);
    assert.equal(f.photo(), photo);
    if (mode === 'uploaded') f.context.VXVehiclePhoto.remove();
    else {f.storage.delete('vinoryx.model-photo.v1.2020:Acura:TLX');f.show();}
    assert.equal(select.disabled, false);
    assert.equal(f.api.setColor('BLACK'), true);
    assert.match(f.photo().querySelector('img').getAttribute('src'), /front-three-quarter-black/);
  }
});

test('the browser rejects unbounded relative image paths and relative source-evidence links', async () => {
  for (const replacement of [
    {url: '/app/vehicle-media'}, {url: '//evil.example/car.png'},
    {url: DATA},
    {url: '/vehicle-images/acura/2020-tlx/../car.png'},
    {url: '/vehicle-images/acura/2020-tlx/%2e%2e.png'},
    {url: '/vehicle-images/acura/2020-tlx/car.svg'},
    {sourceUrl: '/vehicle-images/acura/2020-tlx/car.png'},
  ]) {
    const f = fixture({vehicle: TLX, withModel: true}), payload = await tlxResult();
    payload.image = {...payload.image, ...replacement};
    await f.advance(250); await f.respond(payload);
    assert.equal(f.photo().querySelector('img').getAttribute('src'), 'native-model-image');
    assert.equal(f.api.colors().length, 0);
  }
});

const libraryPhoto = (id, name, url = DATA) => ({id:'library:' + id,name,code:'',url,sourceName:'Your photo library',imageKind:'model',matchPaint:false});
const emptyCatalog = vehicle => result(vehicle, {image:null,colors:[],catalogStatus:'not-configured'});

test('reusable photos work for an unsupported brand before lookup and stay available without a connected catalog', async () => {
  const vehicle = {vin:'',year:'2024',make:'Lancia',model:'Ypsilon'};
  const library = [libraryPhoto('silver-model','Silver'),libraryPhoto('blue-model','Blue',MODEL)];
  const f = fixture({vehicle,library}), formBefore = JSON.stringify(f.context.state.form), svg = f.frame.querySelector('svg');
  assert.equal(f.photo().querySelector('img').getAttribute('src'),DATA);
  assert.equal(f.photo().querySelector('figcaption').textContent,'Model photo · Color may vary');
  assert.equal(f.api.colors().length,2);
  assert.ok(f.calls.libraryMount > 0);
  const add = f.manager.querySelector('[data-vx-photo-add]');
  assert.equal(add.disabled,false); assert.equal(add.onclick(new Event('click')),true); assert.equal(f.calls.libraryOpen,1);
  assert.equal(f.api.setColor(library[1].id),true);
  assert.equal(f.photo().querySelector('img').getAttribute('src'),MODEL);
  assert.equal(f.photo().querySelector('figcaption').textContent,'Model photo · Blue selected');
  const buttons = f.manager.querySelectorAll('[data-vx-photo-choice]');
  assert.equal(buttons.length,2);
  assert.equal(buttons[1].getAttribute('aria-pressed'),'true');
  assert.match(buttons[1].getAttribute('aria-label'),/Blue.*your photo library/);
  assert.equal(buttons[1].querySelector('img').getAttribute('src'),MODEL);
  assert.match(f.manager.querySelector('[data-vx-photo-summary]').textContent,/2 picture choices · Blue · Your photo library/);
  assert.equal(f.requests.length,0,'local choices do not wait for a network response');
  assert.equal(f.storage.size,0,'a no-VIN picture selection stays in the current deal');
  await f.advance(250); await f.respond(emptyCatalog(vehicle));
  assert.equal(f.photo().querySelector('img').getAttribute('src'),MODEL);
  assert.equal(f.manager.querySelector('[data-vx-photo-color]').disabled,false);
  assert.equal(JSON.stringify(f.context.state.form),formBefore);
  assert.equal(f.frame.querySelector('svg'),svg);
});

test('catalog and local colors share one selector while Auto and custom-photo priority stay intact', async () => {
  const library = [libraryPhoto('personal-red','My red model')], f = fixture({vehicle:TLX,library});
  await f.advance(250); const payload = await tlxResult(); await f.respond(payload);
  assert.equal(f.api.colors().length,9);
  assert.equal(f.photo().querySelector('img').getAttribute('src'),payload.image.url);
  const button = f.manager.querySelectorAll('[data-vx-photo-choice]').find(node => node.value === library[0].id);
  assert.equal(f.context.v46LiveSetInput(new Event('input',{target:button})),true);
  assert.equal(f.photo().querySelector('img').getAttribute('src'),DATA);
  assert.match(f.status(),/Your model photo: My red model, selected by you/);
  assert.equal(f.api.setColor(''),true);
  assert.equal(f.photo().querySelector('img').getAttribute('src'),payload.image.url);
  for (const mode of ['uploaded','modelChoice']) {
    const custom = fixture({vehicle:TLX,library,[mode]:true}), initial = custom.photo();
    assert.equal(custom.api.setColor(library[0].id),false);
    assert.equal(custom.manager.querySelector('[data-vx-photo-color]').disabled,true);
    assert.equal(custom.manager.querySelector('[data-vx-photo-choice]').disabled,true);
    assert.equal(custom.photo(),initial);
  }
});

test('local photo changes respect deal epochs, deletion and exact vehicle identity', async () => {
  const library = [libraryPhoto('first-model','Silver'),libraryPhoto('second-model','Blue',MODEL)];
  const f = fixture({library:vehicle => vehicle.make === VEHICLE.make && vehicle.model === VEHICLE.model ? library : []});
  f.api.setColor(library[1].id);
  const staleButton = f.manager.querySelectorAll('[data-vx-photo-choice]')[1], staleClick = staleButton.onclick;
  const staleAdd = f.manager.querySelector('[data-vx-photo-add]').onclick;
  f.next(); f.api.mount();
  assert.equal(staleClick(new Event('click')),false);
  assert.equal(staleAdd(new Event('click')),false);
  assert.equal(f.calls.libraryOpen,0);
  assert.equal(f.photo().querySelector('img').getAttribute('src'),DATA,'a new VIN starts with its own automatic picture');
  f.api.setColor(library[1].id); library.pop(); f.api.mount();
  assert.equal(f.photo().querySelector('img').getAttribute('src'),DATA,'deleting a selected variant restores the remaining picture');
  assert.equal(f.manager.querySelector('[data-vx-photo-color]').value,'');
  f.next({...VEHICLE,model:'CX-5'}); f.api.mount();
  assert.equal(f.photo(),null,'another model never receives a reusable photo for this model');
  assert.equal(f.api.colors().length,0);
});

test('editing punctuation in a model name does not carry an exact-library choice through a normalized catalog key', () => {
  const library = [libraryPhoto('exact-model','Silver')];
  const f = fixture({library:vehicle => vehicle.model === 'CX-50' ? library : []});
  const staleClick = f.manager.querySelector('[data-vx-photo-choice]').onclick;
  f.next({...VEHICLE,model:'CX 50'},{replace:false,bump:false}); f.api.mount();
  assert.equal(f.api.colors().length,0);
  assert.equal(f.photo(),null);
  assert.equal(staleClick(new Event('click')),false);
});

test('failed local images can fall back before lookup and a newly saved photo recovers without stale failure flags', () => {
  const library = [libraryPhoto('first-model','Silver'),libraryPhoto('second-model','Blue',MODEL)];
  const f = fixture({library,withModel:true});
  f.photo().querySelector('img').onerror();
  assert.equal(f.photo().querySelector('img').getAttribute('src'),MODEL);
  f.photo().querySelector('img').onerror();
  assert.equal(f.photo().querySelector('img').getAttribute('src'),'native-model-image');
  library.push(libraryPhoto('third-model','Green','data:image/webp;base64,Z3JlZW4=')); f.api.mount();
  assert.equal(f.api.setColor('library:third-model'),true);
  assert.equal(f.photo().querySelector('img').getAttribute('src'),library[2].url);
  assert.equal(f.requests.length,0);
});

test('only the scoped local library may supply bounded data URLs; remote catalog colors cannot', async () => {
  const valid = libraryPhoto('valid-model','Silver');
  const library = [valid,{...valid},libraryPhoto('bad-type','HTML','data:text/html;base64,PGgxPg=='),libraryPhoto('bad-remote','Remote','https://example.com/car.png'),libraryPhoto('too-large','Large','data:image/webp;base64,' + 'A'.repeat(300000))];
  const f = fixture({library});
  await f.advance(250);
  await f.respond(result(VEHICLE,{image:null,colors:[{...valid,id:undefined,sourceUrl:'https://example.com/model',sourceName:'Remote catalog'}]}));
  assert.equal(f.api.colors().length,1);
  assert.equal(f.api.colors()[0].id,valid.id);
  assert.equal(f.photo().querySelector('img').getAttribute('src'),DATA);
  assert.equal(f.api.setColor('SILVER'),false);
});

test('global catalog missing states give a concrete add-photo action without implying coverage', async () => {
  const f = fixture({library:[]}); await f.advance(250); await f.respond(emptyCatalog(VEHICLE));
  assert.match(f.status(),/Global catalog not connected; add a model photo for this vehicle\./);
  assert.equal(f.manager.querySelector('[data-vx-photo-summary]').textContent,'Global catalog not connected; add a model photo for this vehicle.');
  assert.equal(f.manager.querySelector('[data-vx-photo-add]').disabled,false);
  assert.equal(f.photo(),null);
});

test('quick picture controls use the visible compact header while preserving launch and audio rows', () => {
  const f = fixture({library:[libraryPhoto('visible-model','Silver')]});
  const header = f.manager.createElement('header'), bar = f.manager.createElement('div'), audio = f.manager.createElement('div');
  bar.className = 'bar'; bar.innerHTML = '<button id="v38ShowSlides">Launch</button><button id="v38ShowMenu">Menu</button>';
  audio.id = 'vxManagerAudio'; audio.textContent = 'Sound';
  const legacy = f.manager.getElementById('vxHeaderNavigation'); legacy.hidden = true;
  header.append(bar,audio,legacy); f.manager.body.prepend(header); f.api.mount();
  const quick = f.manager.getElementById('vxVehiclePhotoQuick');
  assert.equal(quick.parentElement,header);
  assert.equal(quick.previousElementSibling,bar);
  assert.equal(quick.nextElementSibling,audio);
  assert.equal(legacy.querySelector('[data-vx-photo-color]'),null);
  assert.equal(bar.querySelectorAll('button').length,2);
  f.api.mount(); assert.equal(f.manager.querySelectorAll('#vxVehiclePhotoQuick').length,1);
  audio.remove(); f.api.mount(); assert.equal(quick.previousElementSibling,bar,'the control also mounts before audio is initialized');
});

test('provider renders retain untouched output and use requested-color captions instead of OEM or VIN-photo claims', async () => {
  const source = {sourceUrl:'https://docs.imagin.studio/',sourceName:'IMAGIN.studio vehicle render',imageKind:'render',untouched:true};
  const primary = {...source,url:'https://cdn.imagin.studio/getImage?make=mazda&modelFamily=cx-50',match:'year-make-model'};
  const colors = [
    {...source,url:primary.url + '&paintId=red',name:'Crimson Red',code:'R1',match:'provider-color',colorSwatch:'#A52230'},
    {...source,url:primary.url + '&paintId=blue',name:'Midnight Blue',code:'B1',match:'provider-color',colorSwatch:'blue; background:url(evil)'},
  ];
  const f = fixture(), setAttributes = [], create = f.doc.createElement.bind(f.doc);
  f.doc.createElement = tag => {
    const node = create(tag);
    if (tag === 'img') {const set = node.setAttribute.bind(node);node.setAttribute = (name,value) => {setAttributes.push(name);set(name,value);};}
    return node;
  };
  await f.advance(250);
  await f.respond(result(VEHICLE,{image:primary,colors,catalogStatus:'ready',catalogProvider:'IMAGIN.studio',colorStatus:'verified',
    color:{name:'Soul Red Crystal Metallic',code:'46V',sourceName:'VIN build record',sourceUrl:'https://api.auto.dev/build/example'}}));
  assert.equal(f.photo().querySelector('figcaption').textContent,'Vehicle render · Color and equipment may vary');
  assert.equal(f.photo().querySelector('img').hasAttribute('data-vx-photo-untouched'),true);
  assert.ok(setAttributes.indexOf('data-vx-photo-untouched') < setAttributes.indexOf('src'),'untouched marker is present before the image is loaded');
  assert.equal(f.api.setColor('R1'),true);
  assert.equal(f.photo().querySelector('figcaption').textContent,'Vehicle render · Crimson Red requested; equipment may vary');
  assert.doesNotMatch(f.photo().querySelector('img').alt,/OEM|VIN/);
  assert.match(f.status(),/Display color: Crimson Red, requested from the catalog; equipment may vary/);
  assert.match(f.status(),/VIN paint: Soul Red Crystal Metallic/,'genuine build evidence remains separate from the selected render');
  const buttons = f.manager.querySelectorAll('[data-vx-photo-choice]');
  assert.equal(buttons[0].getAttribute('aria-pressed'),'true');
  assert.equal(buttons[0].querySelector('[data-vx-photo-swatch]').style.backgroundColor,'#A52230');
  assert.equal(buttons[1].querySelector('[data-vx-photo-swatch]'),null,'unknown colors are never invented from a name');
  assert.equal(buttons[1].querySelector('img').getAttribute('src'),colors[1].url);
  assert.equal(buttons[1].querySelector('img').hasAttribute('data-vx-photo-untouched'),true);
  assert.match(f.manager.querySelector('[data-vx-photo-summary]').textContent,/2 picture choices · Crimson Red · IMAGIN.studio vehicle render/);
});

test('a provider render cannot become a verified VIN paint image through a forged match field', async () => {
  const f = fixture(); await f.advance(250);
  await f.respond(result(VEHICLE,{image:{...result().image,imageKind:'render',untouched:true,match:'vin-color',colorName:'Red',colorCode:'R1'},
    colorStatus:'verified',color:{name:'Red',code:'R1',sourceName:'VIN build record',sourceUrl:'https://api.auto.dev/build/example'}}));
  assert.equal(f.photo().querySelector('figcaption').textContent,'Vehicle render · Color and equipment may vary');
  assert.match(f.status(),/Picture color may vary/);
});

test('Unicode manufacturer and model names can use an exact reusable photo and query the catalog unchanged', async () => {
  const vehicle = {vin:'',year:'2025',make:'比亚迪',model:'海豹'};
  const f = fixture({vehicle,library:[libraryPhoto('unicode-model','蓝色')]}), original = JSON.stringify(f.context.state.form);
  assert.equal(f.api.setColor('library:unicode-model'),true);
  assert.equal(f.photo().querySelector('figcaption').textContent,'Model photo · 蓝色 selected');
  await f.advance(250);
  assert.deepEqual(Object.fromEntries(new URLSearchParams(f.requests[0].options.body)),vehicle);
  await f.respond(emptyCatalog(vehicle));
  assert.equal(f.photo().querySelector('img').getAttribute('src'),DATA);
  assert.equal(JSON.stringify(f.context.state.form),original);
});

test('the actual resolver displays the licensed Australian example and preserves its credits, live hide and restore', async () => {
  const vehicle={vin:'',year:'2017',make:'Holden',model:'Commodore',trim:'SV6',bodyStyle:'sedan',vehicleMarket:'Australia'};
  const f=fixture({vehicle}),resolve=createVehicleMediaService();
  f.show(); await f.advance(250);
  const query=Object.fromEntries(new URLSearchParams(f.requests[0].options.body));
  assert.equal(query.market,'Australia');assert.equal(query.trim,'SV6');
  await f.respond(await resolve(query));
  assert.match(f.photo().querySelector('img').getAttribute('src'),/holden\/2017-commodore\/reference.webp$/);
  assert.match(f.photo().querySelector('figcaption').textContent,/AU SV6 sedan/);
  assert.equal(f.photo().querySelector('a').href,'/vehicle-images/reference-credits.html');
  const toggle=f.manager.querySelector('[data-vx-photo-visibility]');
  toggle.onclick();assert.equal(f.photo(),null);assert.equal(toggle.textContent,'Show photo');
  toggle.onclick();assert.ok(f.photo());assert.equal(toggle.textContent,'Hide photo');
  toggle.onclick();f.next({...vehicle,year:'2016'});f.api.mount();
  assert.equal(toggle.textContent,'Hide photo','the next deal has its own photo choice');
});

test('same-deal market and trim corrections invalidate cached and in-flight model examples', async () => {
  const vehicle={vin:VIN,year:'2013',make:'Honda',model:'Accord',trim:'EX-L',market:'CA',bodyStyle:'sedan'};
  const f=fixture({vehicle}),resolve=createVehicleMediaService();
  f.show();await f.advance(250);const first=Object.fromEntries(new URLSearchParams(f.requests[0].options.body));
  f.next({...vehicle,market:'US',trim:'LX'},{replace:false,bump:false});
  f.api.mount();await f.advance(250);
  await f.respond(await resolve(first),0);
  assert.equal(f.photo(),null);
  const second=Object.fromEntries(new URLSearchParams(f.requests[1].options.body));assert.equal(second.market,'US');
  await f.respond(await resolve(second),1);assert.equal(f.photo(),null);
});
