import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createContext, runInContext} from 'node:vm';
import {Document} from './helpers/admin-dom.cjs';

const code = readFileSync(new URL('../lib/vehicle-photo.js', import.meta.url), 'utf8');
const VIN = '1C4RJKBG2N8598210', OTHER = '1C4RJKBG2N8598211';
const DATA = 'data:image/webp;base64,YWN0dWFsLXZlaGljbGU=';
const file = {type: 'image/jpeg', size: 500000};
function fixture({saved = {}, storedRecords = {}, withModel = true, currentVIN = VIN} = {}) {
  const doc = new Document(), manager = new Document();
  doc.body.innerHTML = '<div id="liveSlideFrame"></div>';
  manager.body.innerHTML = '<section id="vxUnifiedVehicle"></section>';
  const map = new Map(Object.entries(saved).map(([vin, data]) => ['vinoryx.vehicle-photo.v1.' + vin, JSON.stringify({version: 1, vin, data})]));
  for (const [vin, record] of Object.entries(storedRecords)) map.set('vinoryx.vehicle-photo.v1.' + vin, JSON.stringify(record));
  const images = [], revoked = [], calls = {native: 0, manager: 0};
  let epoch = 1, failStorage = false;
  const make = doc.createElement.bind(doc);
  doc.createElement = tag => {
    const node = make(tag);
    if (tag === 'canvas') {node.getContext = () => ({fillRect() {}, drawImage() {}}); node.toDataURL = () => DATA;}
    return node;
  };
  const originalMount = () => 'original-model-editor';
  const native = Object.freeze({modelKey: vehicle => [vehicle.year, vehicle.make, vehicle.model].join(':'), mount: originalMount,
    show(frame, step) {
      calls.native++; frame.querySelector('.vx-model-photo')?.remove();
      if (!withModel || step?.label !== 'Welcome') return;
      const figure = doc.createElement('figure'); figure.className = 'vx-model-photo';
      const image = doc.createElement('img'); image.setAttribute('src', 'manufacturer-model-image');
      const caption = doc.createElement('figcaption'); caption.textContent = 'Manufacturer model illustration';
      figure.append(image, caption); frame.appendChild(figure);
    }});
  const vehicle = {vin: currentVIN, year: '2022', make: 'Jeep', model: 'Grand Cherokee L'};
  const context = createContext({document: doc, console, state: {form: {...vehicle}},
    VXDealSession: {get epoch() {return epoch;}}, VXModelPhotos: native,
    liveState: {index: 0, steps: [{label: 'Welcome'}], f: {...vehicle}, vxDealEpoch: 1},
    v38Manager: {closed: false, document: manager},
    v38RenderManager() {calls.manager++; return 'manager-result';}, v38OpenManager: () => 'open-result',
    localStorage: {getItem: key => map.get(key) || null, setItem(key, value) {if (failStorage) throw Error('quota'); map.set(key, value);}, removeItem: key => map.delete(key)},
    URL: {createObjectURL: () => 'blob:local-test', revokeObjectURL: url => revoked.push(url)},
    Image: class {constructor() {this.naturalWidth = 1600; this.naturalHeight = 900; images.push(this);} set src(value) {this.url = value;}},
  });
  runInContext(code, context);
  return {context, api: context.VXVehiclePhoto, doc, manager, map, images, revoked, calls, native,
    frame: doc.getElementById('liveSlideFrame'),
    ready() {images.at(-1).onload();},
    next(vin = OTHER) {epoch++; context.state.form = {...vehicle, vin}; context.liveState.f = {...vehicle, vin}; context.liveState.vxDealEpoch = epoch;},
    bump() {epoch++;}, storageFails() {failStorage = true;}};
}

test('an actual photo follows its VIN and never another vehicle with the same model', () => {
  const f = fixture({saved: {[VIN]: DATA}});
  f.context.VXModelPhotos.show(f.frame, {label: 'Welcome'}, f.context.liveState.f);
  const photo = f.frame.querySelector('.vx-model-photo');
  assert.equal(photo.querySelector('img').getAttribute('src'), DATA);
  assert.equal(photo.querySelector('figcaption').textContent, 'Vehicle photo');
  assert.equal(f.calls.native, 0);
  f.context.VXModelPhotos.show(f.frame, {label: 'Welcome'}, f.context.liveState.f);
  assert.equal(f.frame.querySelector('.vx-model-photo'), photo, 'unchanged image is reused');
  f.next(); f.context.VXModelPhotos.show(f.frame, {label: 'Welcome'}, f.context.liveState.f);
  assert.equal(f.frame.querySelector('img').getAttribute('src'), 'manufacturer-model-image');
  assert.equal(f.frame.querySelector('figcaption').textContent, 'Manufacturer model illustration');
  assert.equal(f.frame.querySelector('[data-vx-vehicle-photo]'), null);
});

test('native model editor and model captions are preserved, with no invented photo when unavailable', () => {
  const f = fixture();
  assert.equal(f.context.VXModelPhotos.mount, f.native.mount);
  f.api.show(f.frame, {label: 'Welcome'}, f.context.liveState.f);
  assert.equal(f.frame.querySelector('figcaption').textContent, 'Manufacturer model illustration');
  const empty = fixture({withModel: false});
  empty.api.show(empty.frame, {label: 'Welcome'}, empty.context.liveState.f);
  assert.equal(empty.frame.querySelector('img'), null);
});

test('only the opening slide uses the saved VIN photo and older deal renders show no current photo', () => {
  const f = fixture({saved: {[VIN]: DATA}});
  f.api.show(f.frame, {label: 'Coverage'}, f.context.liveState.f);
  assert.equal(f.frame.querySelector('.vx-model-photo'), null);
  f.api.show(f.frame, {label: 'Welcome'}, f.context.liveState.f);
  f.bump(); f.api.show(f.frame, {label: 'Welcome'}, f.context.liveState.f);
  assert.equal(f.frame.querySelector('.vx-model-photo'), null, 'stale epoch cannot show a new photo');
  const cleared = fixture({saved: {[VIN]: DATA}});
  cleared.context.state.form.vin = '';
  cleared.api.show(cleared.frame, {label: 'Welcome'}, cleared.context.liveState.f);
  assert.equal(cleared.frame.querySelector('.vx-model-photo'), null, 'clearing current VIN removes an earlier photo');
});

test('new deal or replacement form during photo decode prevents any write or repaint', async () => {
  for (const kind of ['next-deal', 'replacement-form']) {
    const f = fixture(), pending = f.api.saveFile(file, f.api.capture());
    if (kind === 'next-deal') f.next(); else f.context.state.form = {...f.context.state.form};
    f.ready();
    await assert.rejects(pending, /Vehicle changed/);
    assert.equal(f.map.size, 0); assert.equal(f.frame.querySelector('img'), null);
    assert.deepEqual(f.revoked, ['blob:local-test']);
  }
});

test('upload reduces the image, stores it only under the current VIN, and redraws without restarting the deck', async () => {
  const f = fixture(), pending = f.api.saveFile(file, f.api.capture());
  f.ready(); assert.equal(await pending, true);
  const stored = JSON.parse(f.map.get('vinoryx.vehicle-photo.v1.' + VIN));
  assert.equal(stored.vin, VIN); assert.equal(stored.data, DATA);
  assert.equal(f.context.liveState.index, 0);
  assert.equal(f.frame.querySelector('figcaption').textContent, 'Vehicle photo');
  assert.equal(f.manager.querySelectorAll('#vxVinPhoto').length, 1);
  assert.deepEqual(f.revoked, ['blob:local-test']);
  assert.equal(f.api.remove(), true);
  assert.equal(f.map.has('vinoryx.vehicle-photo.v1.' + VIN), false);
  assert.equal(f.frame.querySelector('figcaption').textContent, 'Manufacturer model illustration');
});

test('removing or replacing an upload cancels earlier decoding and storage failures do not claim success', async () => {
  const f = fixture(), pending = f.api.saveFile(file, f.api.capture());
  f.api.remove(); f.ready(); await assert.rejects(pending, /Vehicle changed/);
  assert.equal(f.map.size, 0);
  const blocked = fixture(); blocked.storageFails();
  const attempt = blocked.api.saveFile(file); blocked.ready();
  await assert.rejects(attempt, /quota/);
  assert.equal(blocked.frame.querySelector('img'), null);
  assert.deepEqual(blocked.revoked, ['blob:local-test']);
});

test('invalid VIN, wrong file types, or mismatched persisted VIN cannot masquerade as an actual vehicle image', async () => {
  const f = fixture({currentVIN: 'UNKNOWN'});
  assert.equal(f.manager.querySelector('[data-vx-photo-choose]').disabled, true);
  await assert.rejects(f.api.saveFile(file), /Vehicle changed/);
  const valid = fixture();
  await assert.rejects(valid.api.saveFile({type: 'image/svg+xml', size: 10}), /PNG, JPEG or WebP/);
  assert.equal(valid.images.length, 0);
  const mismatched = fixture({storedRecords: {[VIN]: {version: 1, vin: OTHER, data: DATA}}});
  mismatched.api.show(mismatched.frame, {label: 'Welcome'}, mismatched.context.liveState.f);
  assert.equal(mismatched.frame.querySelector('figcaption').textContent, 'Manufacturer model illustration');
});

test('broken actual image recovers to the native illustration and manager mounts stay idempotent', () => {
  const f = fixture({saved: {[VIN]: DATA}});
  f.api.show(f.frame, {label: 'Welcome'}, f.context.liveState.f);
  f.frame.querySelector('img').onerror();
  assert.equal(f.frame.querySelector('figcaption').textContent, 'Manufacturer model illustration');
  for (let i = 0; i < 4; i++) {assert.equal(f.context.v38RenderManager(), 'manager-result'); assert.equal(f.context.v38OpenManager(), 'open-result');}
  assert.equal(f.manager.querySelectorAll('#vxVinPhoto').length, 1);
  assert.equal(f.manager.querySelectorAll('#vxVinPhotoStyles').length, 1);
});
