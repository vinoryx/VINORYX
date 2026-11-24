import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createContext, runInContext} from 'node:vm';
import {Document} from './helpers/admin-dom.cjs';

const addon = readFileSync(new URL('../lib/group1-logo.js', import.meta.url), 'utf8') + '\n' + readFileSync(new URL('../lib/opening-cover.js', import.meta.url), 'utf8');
const LOGO = 'data:image/png;base64,iVBORw0KGgo=';
const VIN = '1HGCM82633A004352', NEXT_VIN = '1M8GDM9AXKP042788';
const plain = value => JSON.parse(JSON.stringify(value));

function fixture({form = {}, steps, index = 0, epoch = 1, liveEpoch = 1, introOnly = false} = {}) {
  const document = new Document();
  document.createElementNS = (_namespace, tag) => document.createElement(tag);
  const originalCreate = document.createElement.bind(document);
  document.createElement = tag => {
    const node = originalCreate(tag);
    if (tag === 'canvas') node.getContext = () => ({font: '', measureText(value) {return {width: String(value).length * (parseFloat(this.font.split(' ')[1]) || 16) * .56};}});
    return node;
  };
  document.body.innerHTML = '<img class="vx-group1-logo" alt="Group 1" src="' + LOGO + '"><div id="liveSlideFrame"></div>';
  const frame = document.getElementById('liveSlideFrame');
  const calls = {native: [], menu: 0, manager: 0, contacts: 0, sets: 0, catalog: 0, custom: 0};
  const initial = {customer: 'Alex Morgan', year: '2022', make: 'Jeep', model: 'Grand Cherokee L', trim: 'Limited', manager: 'Christopher Craig', vin: VIN, stock: 'STOCK-A', darwinDealNumber: '100', ...form};
  let currentEpoch = epoch, context;
  const stepList = steps || [
    {label: 'Welcome', xml: '<slide>BIND_welcome_customer</slide>', introOnly},
    {label: 'Coverage at a glance', xml: '<slide>Factory coverage</slide>'},
    {label: 'Service contract', kind: 'catalog'},
    {label: 'My product', kind: 'custom'}
  ];
  context = createContext({document, console,
    state: {form: {...initial}}, v34Deal: {facts: {...initial}},
    liveState: {f: {...initial}, c: {manager: initial.manager}, index, steps: stepList, vxDealEpoch: liveEpoch},
    VXDealSession: {get epoch() {return currentEpoch;}},
    VXCustomerPersonalization: {identity() {return {names: context.state.form.customer || ''};}},
    canonicalMakeDisplay: value => String(value || '').trim(),
    canonicalModel: value => String(value || '').trim(),
    canonicalTrim: value => String(value || '').trim(),
    liveRenderSlide(xml, ...args) {calls.native.push({xml, args, receiver: this}); const node = document.createElementNS('', 'svg'); node.setAttribute('data-native-slide', ''); node.textContent = xml; return node;},
    v21RenderCatalogSlide(step) {calls.catalog++; const node = document.createElement('svg'); node.textContent = 'Catalog: ' + step.label; return node;},
    v21RenderCustomProductSlide(step) {calls.custom++; const node = document.createElement('svg'); node.textContent = 'Custom: ' + step.label; return node;},
    v38RenderMenu() {calls.menu++; return 'menu';},
    v38RenderManager() {calls.manager++; return 'manager';},
    v41SetContact(key, value) {calls.contacts++; context.state.form[key] = value; context.v34Deal.facts[key] = value; return 'contact';},
    v46LiveSetInput(event) {context.state.form[event.key] = event.value; context.v34Deal.facts[event.key] = event.value; return true;},
    liveSetStep(next) {
      calls.sets++; context.liveState.index = next;
      const step = context.liveState.steps[next];
      const output = step.kind === 'catalog' ? context.v21RenderCatalogSlide(step) : step.kind === 'custom' ? context.v21RenderCustomProductSlide(step) : context.liveRenderSlide(step.xml);
      frame.replaceChildren(output); return 'step';
    }
  });
  const original = {catalog: context.v21RenderCatalogSlide, custom: context.v21RenderCustomProductSlide};
  runInContext(addon, context);
  return {context, document, frame, calls, original, api: context.VXOpeningCover,
    launch() {return context.liveSetStep(context.liveState.index);},
    nextEpoch() {currentEpoch++;},
    field(key) {return frame.querySelector('[data-vx-cover-field="' + key + '"]');}
  };
}

test('only the opening Welcome is replaced; later native, catalog and custom slides retain their render paths', () => {
  const f = fixture();
  assert.equal(f.launch(), 'step');
  assert.ok(f.frame.querySelector('svg.vx-opening-art'));
  assert.equal(f.calls.native.length, 0);
  assert.equal(f.frame.classList.contains('vx-opening-cover'), true);
  f.context.liveSetStep(1);
  assert.equal(f.calls.native.length, 1);
  assert.equal(f.frame.textContent, '<slide>Factory coverage</slide>');
  assert.equal(f.frame.classList.contains('vx-opening-cover'), false);
  f.context.liveSetStep(2); f.context.liveSetStep(3);
  assert.equal(f.calls.catalog, 1); assert.equal(f.calls.custom, 1);
  assert.equal(f.context.v21RenderCatalogSlide, f.original.catalog);
  assert.equal(f.context.v21RenderCustomProductSlide, f.original.custom);
  f.context.liveState.steps[1] = {label: 'Welcome', xml: '<slide>BIND_welcome_customer</slide>'};
  f.context.liveSetStep(1);
  assert.equal(f.calls.native.length, 2, 'a later matching label still uses the original renderer');
  assert.equal(f.frame.querySelector('svg.vx-opening-art'), null);
});

test('a non-Welcome first slide or first custom/catalog slide is not mistaken for the opening cover', () => {
  for (const step of [
    {label: 'Coverage', xml: '<slide>Coverage</slide>'},
    {label: 'Welcome', kind: 'catalog'},
    {label: 'Welcome', kind: 'custom'}
  ]) {
    const f = fixture({steps: [step]}); f.launch();
    assert.equal(f.frame.querySelector('svg.vx-opening-art'), null);
    assert.equal(f.frame.classList.contains('vx-opening-cover'), false);
  }
  const f = fixture({steps: [{label: 'Introduction', xml: '<slide>Congratulations on your new vehicle</slide>'}]});
  f.launch(); assert.ok(f.frame.querySelector('svg.vx-opening-art'), 'legacy welcome XML remains recognized');
});

test('a later native call preserves its receiver, arguments and returned node', () => {
  const f = fixture({index: 1}), receiver = {origin: 'native'};
  const output = f.context.liveRenderSlide.call(receiver, '<slide>Other</slide>', 'argument', 9);
  assert.equal(output.getAttribute('data-native-slide'), '');
  assert.equal(f.calls.native[0].receiver, receiver);
  assert.deepEqual(plain(f.calls.native[0].args), ['argument', 9]);
});

test('cover contains the approved concise message with a separate bold customer and year/make/model header', () => {
  const f = fixture(); f.launch();
  assert.doesNotMatch(f.frame.textContent, /Prepared for|\bWelcome\b|01\s*\//i);
  assert.equal(f.field('customer').textContent, 'Alex Morgan');
  assert.equal(f.field('customer').getAttribute('font-weight'), '700');
  assert.equal(f.field('header-vehicle').textContent, '2022 Jeep Grand Cherokee L');
  assert.doesNotMatch(f.field('header-vehicle').textContent, /Limited/);
  assert.equal(f.field('vehicle').textContent, '2022 Jeep Grand Cherokee L');
  assert.equal(f.context.state.form.trim, 'Limited', 'stored trim remains available to the deal workflow');
  assert.doesNotMatch(f.field('vehicle').textContent, /Limited|Premium Package/);
  assert.equal(f.field('manager-title').textContent, 'Your Virtual Finance & Insurance Manager');
  assert.equal(f.field('manager').textContent, 'Christopher Craig');
  assert.equal(f.field('count').textContent, '1 / 4');
});

test('customer correction, long co-buyer names and deliberate clearing refresh the existing text without restarting the slide', () => {
  const f = fixture(); f.launch();
  const svg = f.frame.querySelector('svg'), node = f.field('customer');
  const longName = 'Alexandra Montgomery & Christopher Huntington-Smythe';
  assert.equal(f.context.v41SetContact('customer', longName), 'contact');
  assert.equal(node.textContent, longName);
  assert.ok(Number(node.getAttribute('font-size')) < 34, 'long names fit the allocated header width');
  assert.equal(f.frame.querySelector('svg'), svg); assert.equal(f.field('customer'), node);
  assert.equal(f.calls.sets, 1); assert.equal(f.context.liveState.index, 0);
  assert.equal(f.context.v46LiveSetInput({key: 'customer', value: ''}), true);
  assert.equal(node.textContent, '', 'clearing must not restore the deck snapshot name');
  assert.equal(f.calls.sets, 1);
});

test('a stale deck clears customer and vehicle identity and removes its photo after the deal epoch changes', () => {
  const f = fixture(); f.launch();
  const photo = f.document.createElement('figure'); photo.className = 'vx-model-photo'; f.frame.appendChild(photo);
  f.nextEpoch();
  f.context.state.form = {customer: 'Next Buyer', year: '2026', make: 'Honda', model: 'Civic', vin: NEXT_VIN};
  f.context.v34Deal.facts = {...f.context.state.form};
  f.context.v38RenderManager();
  for (const key of ['customer', 'vehicle', 'header-vehicle']) assert.equal(f.field(key).textContent, '');
  assert.equal(f.frame.querySelector('.vx-model-photo'), null);
  assert.doesNotMatch(f.frame.textContent, /Alex Morgan|Next Buyer|Jeep|Honda/);
});

test('identity changes during an import cannot put the next buyer onto the old vehicle, even before an epoch update', () => {
  for (const [key, value] of [['vin', NEXT_VIN], ['stock', 'STOCK-B'], ['darwinDealNumber', '101']]) {
    const f = fixture(); f.launch();
    f.context.state.form.customer = 'Next Buyer';
    f.context.v34Deal.facts = {...f.context.v34Deal.facts, customer: 'Next Buyer', [key]: value};
    f.context.v38RenderMenu();
    assert.equal(f.field('customer').textContent, '', key);
    assert.equal(f.field('vehicle').textContent, '', key);
    assert.doesNotMatch(f.frame.textContent, /Next Buyer/, key);
  }
});

test('an intro-only placeholder never borrows an active customer or vehicle', () => {
  const f = fixture({introOnly: true}); f.launch();
  for (const key of ['customer', 'vehicle', 'header-vehicle']) assert.equal(f.field(key).textContent, '');
  assert.equal(f.field('manager').textContent, 'Christopher Craig');
});

test('manager and Zoom presentation cue sit above the camera while the larger vehicle photo stays on the left', () => {
  const f = fixture(); f.launch();
  // Prior actual screenshots put the opaque shoulder at ~62% at the slide bottom.
  // Reserve everything right of 55%, below 48%, including movement clearance.
  const cameraLeft = 1600 * .55, cameraTop = 900 * .48;
  for (const key of ['manager-title', 'manager', 'live']) {
    const node = f.field(key), size = Number(node.getAttribute('font-size'));
    const estimatedRight = Number(node.getAttribute('x')) + node.textContent.length * size * .56;
    const estimatedBottom = Number(node.getAttribute('y')) + size * .24;
    assert.ok(estimatedRight < cameraLeft || estimatedBottom < cameraTop, key + ' stays outside the camera footprint');
    assert.ok(estimatedRight <= 1536, key + ' stays inside the slide margin');
  }
  assert.equal(f.field('live').textContent, 'Zoom presentation');
  const badge = f.frame.querySelector('[data-vx-cover-live-badge]');
  assert.ok(Number(badge.getAttribute('y')) + Number(badge.getAttribute('height')) < cameraTop);
  const css = f.document.getElementById('vxOpeningCoverStyle').textContent;
  const photoRule = css.match(/\.vx-model-photo\s*\{([^}]+)\}/)[1];
  const percentage = key => Number(photoRule.match(new RegExp(key + ':([\\d.]+)%'))[1]);
  assert.ok(percentage('left') + percentage('width') <= 55, 'photo stays left of the reserved camera area');
  assert.ok(percentage('width') >= 50 && percentage('height') >= 50, 'vehicle has a larger dedicated image area');
  assert.ok(percentage('top') + percentage('height') <= 95, 'photo stays above the footer');
  assert.ok(Number(f.field('customer').getAttribute('y')) / 900 < .2, 'customer name stays above the camera');
});

test('approved logo is reused exactly, and no decorative diagonal precedes the congratulations heading', () => {
  const f = fixture(); f.launch();
  const logos = Array.from(f.frame.querySelectorAll('image')).filter(node => node.getAttribute('aria-label') === 'Group 1');
  assert.equal(logos.length, 1); assert.equal(logos[0].getAttribute('href'), LOGO);
  assert.equal(logos[0].getAttribute('aria-label'), 'Group 1');
  for (const line of f.frame.querySelectorAll('line')) {
    assert.ok(line.getAttribute('x1') === line.getAttribute('x2') || line.getAttribute('y1') === line.getAttribute('y2'), 'rules remain horizontal or vertical');
  }
  assert.equal(f.field('congratulations').textContent, 'Congratulations!');
});

test('deal fields render as inert text without creating markup or event attributes', () => {
  const payload = '<img src=x onerror=alert(1)> & "Guest"\u0000';
  const f = fixture({form: {customer: payload, manager: payload, model: payload, trim: payload}}); f.launch();
  for (const key of ['customer', 'manager', 'header-vehicle', 'vehicle']) {
    const node = f.field(key);
    assert.equal(node.children.length, 0, key + ' is a text node, not parsed HTML');
    assert.doesNotMatch(node.textContent, /[<>\u0000]/);
    assert.equal(node.getAttribute('onerror'), null);
  }
  assert.equal(f.frame.querySelectorAll('img').length, 0);
  assert.equal(f.frame.querySelectorAll('script').length, 0);
});
