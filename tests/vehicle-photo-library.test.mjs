import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createContext, runInContext} from 'node:vm';
import {Document} from './helpers/admin-dom.cjs';

const code = readFileSync(new URL('../lib/vehicle-photo-library.js', import.meta.url), 'utf8');
const VEHICLE = {year: '2025', make: '比亚迪', model: '海豹', vin: ''};
const DATA = 'data:image/webp;base64,c2F2ZWQtcGhvdG8=';
const SECOND = 'data:image/png;base64,c2Vjb25kLXBob3Rv';
const FILE = {type: 'image/jpeg', size: 500000};
function fixture({vehicle = VEHICLE, records = {}, noHost = false} = {}) {
  const doc = new Document(), manager = new Document(), map = new Map(Object.entries(records)), images = [], canvases = [], revoked = [];
  manager.body.innerHTML = noHost ? '<div></div>' : '<section id="vxUnifiedVehicle"><details id="vxVinPhoto"><summary>Vehicle photo</summary></details></section>';
  let epoch = 1, failStorage = false, output = DATA;
  const calls = {mount: 0, choices: [], draws: 0, id: 0};
  const create = doc.createElement.bind(doc);
  doc.createElement = tag => {
    const element = create(tag);
    if (tag === 'canvas') {
      element.getContext = () => ({drawImage() {calls.draws++;}});
      element.toDataURL = (format, quality) => {element.format = format; element.quality = quality; return output;};
      canvases.push(element);
    }
    return element;
  };
  const context = createContext({document: doc, console, setTimeout, clearTimeout,
    state: {form: {...vehicle}}, v59QC: {importBusy: false}, VXDealSession: {get epoch() {return epoch;}},
    v38Manager: {closed: false, document: manager},
    VXVehicleMedia: {mount() {calls.mount++;}, setColor(id) {calls.choices.push(id);}},
    localStorage: {getItem: key => map.get(key) || null, setItem(key, value) {if (failStorage) throw Error('quota'); map.set(key, value);}, removeItem(key) {if (failStorage) throw Error('quota'); map.delete(key);}},
    crypto: {randomUUID: () => 'abcdef00-0000-4000-8000-' + String(++calls.id).padStart(12, '0')},
    URL: {createObjectURL: () => 'blob:local-test', revokeObjectURL: url => revoked.push(url)},
    Image: class {constructor() {this.naturalWidth = 1600; this.naturalHeight = 900; images.push(this);} set src(value) {this.url = value;}},
  });
  runInContext(code, context);
  const api = context.VXVehiclePhotoLibrary;
  return {context, api, doc, manager, map, images, canvases, revoked, calls,
    ready() {images.at(-1).onload();}, fail() {images.at(-1).onerror();}, output(value) {output = value;}, storageFails() {failStorage = true;},
    next(next = vehicle, {bump = true, replace = true} = {}) {if (bump) epoch++; if (replace) context.state.form = {...next}; else Object.assign(context.state.form, next); api.mount();},
    async save(name = 'Pearl White', file = FILE) {const pending = api.saveFile(file, name); images.at(-1).onload(); return pending;},
  };
}
const plain = value => JSON.parse(JSON.stringify(value));

test('any exact YMM including Unicode models saves without a VIN and reuses across deals', async () => {
  const f = fixture(), id = await f.save();
  assert.match(id, /^library:/);
  assert.equal(f.map.size, 1);
  const saved = JSON.parse([...f.map.values()][0]);
  assert.deepEqual(saved.vehicle, {year: '2025', make: '比亚迪', model: '海豹'});
  assert.equal(saved.images[0].data, DATA);
  assert.equal('vin' in saved.vehicle, false);
  assert.equal(f.canvases[0].width, 1000);
  assert.equal(f.canvases[0].height, 563);
  assert.equal(f.canvases[0].format, 'image/webp');
  assert.equal(f.calls.draws, 1);
  assert.deepEqual(f.revoked, ['blob:local-test']);
  assert.deepEqual(f.calls.choices, [id]);
  f.next({...VEHICLE, vin: '7MMVABDM3RN123456'});
  assert.deepEqual(plain(f.api.list(f.context.state.form)), [{id, name: 'Pearl White', code: '', url: DATA, sourceName: 'Your photo library', imageKind: 'model', matchPaint: false}]);
  assert.match(f.manager.querySelector('[data-vx-library-info]').textContent, /Saved on this browser for this account/);
});

test('model pictures cannot bleed across model years, makes, punctuation, or different Unicode models', async () => {
  const f = fixture(); await f.save();
  for (const value of [{year: '2024'}, {make: 'BMW'}, {model: '海豚'}]) assert.equal(f.api.list({...VEHICLE, ...value}).length, 0);
  const separate = fixture({vehicle: {year: '2024', make: 'Example', model: 'AB-C'}}); await separate.save();
  assert.equal(separate.api.list({year: '2024', make: 'EXAMPLE', model: 'AB C'}).length, 0);
  assert.equal(separate.api.list({year: '2024', make: '  example  ', model: 'ab-c'}).length, 1, 'case and outer spaces normalize');
});

test('reusing a label replaces that picture atomically and preserves its stable selection ID', async () => {
  const f = fixture(), first = await f.save('Pearl White');
  f.output(SECOND);
  const replacement = await f.save(' PEARL WHITE ');
  assert.equal(replacement, first);
  assert.equal(f.api.list(VEHICLE).length, 1);
  assert.equal(f.api.list(VEHICLE)[0].url, SECOND);
  assert.equal(f.api.list(VEHICLE)[0].name, 'PEARL WHITE');
  const other = await f.save('Blue');
  assert.notEqual(other, first);
  assert.equal(f.api.list(VEHICLE).length, 2);
});

test('late upload decode rejects a new deal, a replaced form, changed YMM or an import without writing', async () => {
  for (const change of ['epoch', 'form', 'vehicle', 'import']) {
    const f = fixture(), pending = f.api.saveFile(FILE, 'White');
    if (change === 'epoch') f.next(VEHICLE);
    if (change === 'form') f.next(VEHICLE, {bump: false});
    if (change === 'vehicle') f.next({...VEHICLE, model: '海豚'}, {bump: false, replace: false});
    if (change === 'import') f.context.v59QC.importBusy = true;
    f.ready(); await assert.rejects(pending, /Vehicle changed/);
    assert.equal(f.map.size, 0);
    assert.equal(f.calls.mount, 0);
    assert.deepEqual(f.revoked, ['blob:local-test']);
  }
});

test('another save or removal cancels earlier decodes and stale remove cannot touch a same-model new deal', async () => {
  const f = fixture(), id = await f.save();
  const scope = f.api.capture(), pending = f.api.saveFile(FILE, 'Blue');
  assert.equal(f.api.remove(id, scope), true);
  f.ready(); await assert.rejects(pending, /Vehicle changed/);
  assert.equal(f.api.list(VEHICLE).length, 0);
  const newer = await f.save('Silver');
  const stale = f.api.capture(); f.next();
  assert.equal(f.api.remove(newer, stale), false);
  assert.equal(f.api.list(VEHICLE).length, 1);
});

test('storage failure preserves the exact earlier record and never selects the failed replacement', async () => {
  const f = fixture(), id = await f.save();
  const before = [...f.map.entries()]; f.storageFails(); f.output(SECOND);
  const pending = f.api.saveFile(FILE, 'Pearl White'); f.ready();
  await assert.rejects(pending, /storage is full or unavailable/);
  assert.deepEqual([...f.map.entries()], before);
  assert.equal(f.api.list(VEHICLE)[0].url, DATA);
  assert.deepEqual(f.calls.choices, [id]);
  assert.throws(() => f.api.remove(id), /storage is full or unavailable/);
  assert.deepEqual([...f.map.entries()], before);
});

test('invalid vehicles, labels and file types do not allocate images or alter storage', async () => {
  for (const value of [{year:'1899'}, {year:'2100'}, {make:'Unknown'}, {model:'N/A'}, {make:'<img>'}, {model:'Model\u0000x'}, {make:'- -'}, {model:'X'.repeat(81)}]) {
    const f = fixture({vehicle:{...VEHICLE, ...value}});
    assert.equal(f.api.capture(), null);
    assert.equal(f.manager.querySelector('[data-vx-library-add]').disabled, true);
    await assert.rejects(f.api.saveFile(FILE,'Blue'), /Vehicle changed/);
    assert.equal(f.images.length, 0);
  }
  const f = fixture();
  for (const name of ['', '<b>Blue</b>', 'x'.repeat(81), 'Blue\nWhite']) await assert.rejects(f.api.saveFile(FILE,name), /color or label/);
  for (const file of [{type:'image/svg+xml',size:100}, {type:'image/jpeg',size:9*1024*1024}, {type:'image/png',size:0}]) await assert.rejects(f.api.saveFile(file,'Blue'), /PNG, JPEG or WebP/);
  assert.equal(f.images.length, 0); assert.equal(f.map.size, 0);
});

test('bounded images and eight variants retain existing data when the limit is reached', async () => {
  const f = fixture();
  for (let i = 0; i < 8; i++) await f.save('Color ' + i);
  const before = [...f.map.entries()];
  await assert.rejects(f.api.saveFile(FILE, 'Ninth'), /up to eight/);
  assert.deepEqual([...f.map.entries()], before);
  await f.save('Color 0');
  assert.equal(f.api.list(VEHICLE).length, 8);
  const large = fixture(); large.output('data:image/webp;base64,' + 'A'.repeat(300000));
  const pending = large.api.saveFile(FILE, 'Blue'); large.ready();
  await assert.rejects(pending, /smaller photo/);
  assert.equal(large.calls.draws, 3);
  assert.equal(large.map.size, 0);
});

test('corrupt or mismatched saved metadata, foreign image URLs and duplicate IDs never enter the picker', async () => {
  const f = fixture(); await f.save();
  const [key, raw] = [...f.map.entries()][0], original = JSON.parse(raw);
  for (const record of ['{', JSON.stringify({...original, vehicle:{...VEHICLE, year:'2020'}}), JSON.stringify({...original, images:[{...original.images[0],data:'https://example.com/car.png'}]}), JSON.stringify({...original, images:[{...original.images[0],name:'<svg>'}]})]) {
    f.map.set(key, record); assert.equal(f.api.list(VEHICLE).length, 0);
  }
  f.map.set(key, JSON.stringify({...original, images:[original.images[0], {...original.images[0],name:'Blue'}]}));
  assert.equal(f.api.list(VEHICLE).length, 1);
  f.map.set(key, raw); const returned = f.api.list(VEHICLE); returned[0].name = 'Tampered';
  assert.equal(f.api.list(VEHICLE)[0].name, 'Pearl White', 'callers cannot mutate internal records');
});

test('open reveals the compact panel, repeated mounts preserve typed input, and late picker events leave the new deal untouched', async () => {
  const f = fixture();
  assert.equal(f.api.open(), true);
  assert.equal(f.manager.getElementById('vxVinPhoto').open, true);
  assert.equal(f.manager.getElementById('vxModelPhotoLibrary').open, true);
  const name = f.manager.querySelector('[data-vx-library-name]');
  assert.equal(f.manager.activeElement, name);
  name.value = 'Deep Blue';
  for (let i = 0; i < 4; i++) f.api.mount();
  assert.equal(name.value, 'Deep Blue');
  assert.equal(f.manager.querySelectorAll('#vxModelPhotoLibrary').length, 1);
  assert.equal(f.manager.querySelectorAll('#vxModelPhotoLibraryStyle').length, 1);
  f.manager.querySelector('[data-vx-library-add]').onclick();
  f.next({...VEHICLE, year: '2026'});
  const picker = f.manager.querySelector('[data-vx-library-file]'); picker.files = [FILE];
  await picker.onchange();
  assert.equal(f.images.length, 0);
  assert.equal(f.manager.querySelector('[data-vx-library-status]').textContent, '');
  const absent = fixture({noHost:true}); assert.equal(absent.api.open(), false);
});

test('decode failures release blob URLs without writing or selecting a failed picture', async () => {
  const f = fixture(), pending = f.api.saveFile(FILE, 'Blue'); f.fail();
  await assert.rejects(pending, /could not be opened/);
  assert.equal(f.map.size, 0);
  assert.equal(f.calls.choices.length, 0);
  assert.deepEqual(f.revoked, ['blob:local-test']);
});
