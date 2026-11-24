import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createContext, runInContext} from 'node:vm';
import {Document} from './helpers/admin-dom.cjs';

const addon = readFileSync(new URL('../lib/group1-logo.js', import.meta.url), 'utf8') + '\n' + readFileSync(new URL('../lib/dealership-branding.js', import.meta.url), 'utf8');
const approvedGroup1 = 'data:image/png;base64,iVBORw0KGgo=';
const source = process.env.VINORYX_CURRENT_BUILD ? readFileSync(process.env.VINORYX_CURRENT_BUILD, 'utf8') : null;
const nativeIdentity = source?.match(/<script\b[^>]*\bid="vxDealerIdentityIntegration"[^>]*>([\s\S]*?)<\/script>/)?.[1] ||
  readFileSync(new URL('../lib/dealer-identity.js', import.meta.url), 'utf8');

function fixture({storeId = '101', directory = [], name = 'Sample Chevrolet', epoch = 1, liveEpoch = 1} = {}) {
  const document = new Document();
  document.createElementNS = (_namespace, tag) => document.createElement(tag);
  document.body.innerHTML = '<img class="vx-group1-logo" alt="Group 1" src="' + approvedGroup1 + '"><div id="liveSlideFrame"><svg class="live-svg"><image data-artwork="original"></image></svg><div id="vxOemClean"><img src="approved-emblem"><span>Chevrolet</span></div></div><div id="vxOemHeader"></div>';
  const bundled = document.createElement('script'); bundled.id = 'vxCompactManagerModule';
  const stores = [{id: '101', name}, {id: '202', name: 'Sample Honda'}];
  const regions = {'101': {value: 'South', conflict: false}, '202': {value: 'East', conflict: false}};
  bundled.textContent = 'const sourceRegions=' + JSON.stringify(regions) + ', sourceStores=' + JSON.stringify(stores) + ';';
  document.body.appendChild(bundled);
  let currentEpoch = epoch, context;
  const calls = {steps: 0, manager: 0, menu: 0, saves: 0, deck: 0};
  context = createContext({document, console, queueMicrotask,
    state: {form: {darwinStoreId: storeId, make: 'Chevrolet'}}, v34Deal: {facts: {darwinStoreId: storeId}},
    v57Directory: directory, v59QC: {importBusy: false}, v49Restoring: false,
    liveState: {index: 7, reveal: 2, vxDealEpoch: liveEpoch, steps: [{}]},
    VXDealSession: {get epoch() {return currentEpoch;}, mark() {}},
    v38RenderMenu: () => {calls.menu++; return 'menu';}, v38RenderManager: () => {calls.manager++; return 'manager';},
    v38OpenManager: () => 'manager', v41AfterImport: () => 'imported', v49ScheduleSave: () => calls.saves++,
    liveSetStep: index => {calls.steps++; context.liveState.index = index; return 'step';},
    v41RefreshDeckInPlace: () => calls.deck++
  });
  runInContext(nativeIdentity, context);
  const frame = document.getElementById('liveSlideFrame'), host = document.getElementById('vxOemClean');
  const label = host.querySelector('[data-vx-dealer-name]'), svg = frame.querySelector('svg'), image = host.querySelector('img');
  runInContext(addon, context);
  return {context, document, frame, host, label, svg, image, calls, api: context.VXDealershipBranding,
    nextEpoch() {currentEpoch++;},
    clearDeal() {currentEpoch++; context.state.form = {}; context.v34Deal.facts = {};}
  };
}

test('the resolved dealership appears beneath the retained emblem without changing slide artwork or state', () => {
  const f = fixture();
  assert.equal(f.api.currentName(), 'Sample Chevrolet');
  assert.equal(f.label.textContent, 'Sample Chevrolet'); assert.equal(f.label.hidden, false);
  assert.equal(f.document.getElementById('vxSlideDealershipName'), f.label);
  assert.equal(f.frame.querySelector('svg'), f.svg); assert.equal(f.host.querySelector('img'), f.image);
  assert.equal(f.image.getAttribute('src'), 'approved-emblem');
  assert.equal(f.context.liveState.index, 7); assert.equal(f.context.liveState.reveal, 2);
  assert.equal(f.calls.deck, 0);
});

test('the menu uses the branded current dealership even when an old presentation is intentionally blanked', () => {
  const f = fixture({name:'Group 1 Chevrolet Spring'});
  const label=f.document.createElement('small');label.id='vxDealerMenuName';f.document.body.appendChild(label);
  f.nextEpoch();f.api.refresh();
  assert.equal(f.label.hidden,true,'the old slide still cannot acquire current deal branding');
  assert.equal(label.getAttribute('aria-label'),'Group 1 Chevrolet Spring');
  assert.equal(label.querySelectorAll('.vx-dealer-group1-logo').length,1);
  f.context.VXDealerIdentity.selectStore('202');f.api.refresh();
  assert.equal(label.textContent,'Sample Honda');
  assert.equal(label.querySelector('.vx-dealer-group1-logo'),null,'changing dealers removes prior brand artwork');
});

test('menu vehicle identity shows year make model without altering the stored trim or finance data', () => {
  const f=fixture();
  const label=f.document.createElement('span');label.id='v34MenuVehicle';label.textContent='Old trim';f.document.body.appendChild(label);
  Object.assign(f.context.v34Deal.facts,{year:'2024',make:'Mazda',model:'CX-50',trim:'Premium Package',term:60});
  f.context.VXOpeningCover={yearMakeModel:value=>[value.year,value.make,value.model].filter(Boolean).join(' ')};
  const before=JSON.stringify(f.context.v34Deal.facts);
  f.context.v38RenderMenu();
  assert.equal(label.textContent,'2024 Mazda CX-50');
  assert.equal(JSON.stringify(f.context.v34Deal.facts),before);
});

test('changing the current store updates the same label without relaunching the deck', () => {
  const f = fixture();
  assert.equal(f.context.VXDealerIdentity.selectStore('202'), true);
  assert.equal(f.label.textContent, 'Sample Honda');
  assert.equal(f.host.querySelectorAll('[data-vx-dealer-name]').length, 1);
  assert.equal(f.frame.querySelector('svg'), f.svg); assert.equal(f.host.querySelector('img'), f.image);
  assert.equal(f.context.liveState.index, 7); assert.equal(f.context.liveState.reveal, 2);
  assert.equal(f.calls.steps, 0); assert.equal(f.calls.deck, 0);
});

test('unknown or conflicting stores never display a manufacturer guess or the prior dealership', () => {
  for (const options of [{storeId: ''}, {storeId: '999'}, {directory: [{id: '101', name: 'Dealer A'}, {id: '101', name: 'Dealer B'}]}]) {
    const f = fixture(options);
    assert.equal(f.label.textContent, ''); assert.equal(f.label.hidden, true);
    assert.equal(f.api.currentName(), ''); assert.equal(f.image.getAttribute('src'), 'approved-emblem');
  }
  const f = fixture(); f.clearDeal(); f.context.v38RenderManager();
  assert.equal(f.label.textContent, ''); assert.equal(f.label.hidden, true);
  assert.equal(f.host.querySelectorAll('[data-vx-dealer-name]').length, 1);
});

test('placeholder dealership names stay off the presentation', () => {
  for (const name of ['Not confirmed', 'Unknown', 'N/A', 'Empty', 'Dealership name', '—']) {
    const f = fixture({name});
    assert.equal(f.label.textContent, '', name); assert.equal(f.label.hidden, true, name);
  }
});

test('confirmed names render as plain text with full accessible text retained for long labels', () => {
  const f = fixture({storeId: '999'}), name = 'A & B <North> Chevrolet and Commercial Vehicle Service Center of the Greater Metropolitan Area';
  f.context.VXDealerIdentity.save({storeId: '999', name, region: 'North'});
  assert.equal(f.label.textContent, name); assert.equal(f.label.title, name);
  assert.equal(f.label.querySelector('script'), null); assert.equal(f.label.querySelector('North'), null);
  const css = f.document.getElementById('vxDealershipBrandingStyle').textContent;
  assert.match(css, /white-space:nowrap/); assert.match(css, /text-overflow:ellipsis/);
  assert.match(css, /width:200%/);
  assert.equal(f.frame.querySelector('svg'), f.svg); assert.equal(f.context.liveState.index, 7);
});

test('an older deck and an intro-only deck cannot display the new deal dealership', () => {
  const f = fixture({liveEpoch: 0});
  assert.equal(f.label.hidden, true);
  f.context.liveState.vxDealEpoch = 1; f.context.liveSetStep(8);
  assert.equal(f.label.textContent, 'Sample Chevrolet');
  f.nextEpoch(); f.context.v38RenderMenu(); assert.equal(f.label.hidden, true);
  f.context.liveState.vxDealEpoch = 2; f.context.liveState.steps = [{introOnly: true}];
  f.context.liveSetStep(0); assert.equal(f.label.hidden, true);
  f.context.liveState.steps = [{}]; f.context.liveSetStep(1);
  assert.equal(f.label.textContent, 'Sample Chevrolet');
});

test('native render paths retain their results and reuse one label and one stylesheet', () => {
  const f = fixture();
  for (let i = 0; i < 4; i++) {
    assert.equal(f.context.v38RenderMenu(), 'menu'); assert.equal(f.context.v38RenderManager(), 'manager');
    assert.equal(f.context.v38OpenManager(), 'manager'); assert.equal(f.context.v41AfterImport(), 'imported');
    assert.equal(f.context.liveSetStep(7), 'step'); f.api.refresh();
  }
  runInContext(addon, f.context);
  assert.equal(f.host.querySelectorAll('[data-vx-dealer-name]').length, 1);
  assert.equal(f.document.querySelectorAll('#vxDealershipBrandingStyle').length, 1);
  assert.equal(f.document.getElementById('vxSlideDealershipName'), f.label);
  assert.equal(f.calls.deck, 0);
});

test('manufacturer text fallback keeps its own label and artwork untouched', () => {
  const f = fixture(), manufacturer = f.host.querySelector('span');
  f.image.hidden = true; manufacturer.textContent = 'Chevrolet';
  f.context.v38RenderManager();
  assert.equal(manufacturer.textContent, 'Chevrolet'); assert.equal(f.image.hidden, true);
  assert.equal(f.label.textContent, 'Sample Chevrolet'); assert.equal(f.label.hidden, false);
});

test('Group 1 dealership wording uses the existing official artwork with a complete accessible name', () => {
  const f = fixture({name: 'Group 1 Chevrolet Spring'});
  const logo = f.label.querySelector('.vx-dealer-group1-logo');
  assert.ok(logo); assert.equal(logo.getAttribute('src'), approvedGroup1);
  assert.equal(logo.getAttribute('alt'), ''); assert.equal(logo.getAttribute('aria-hidden'), 'true');
  assert.equal(f.label.textContent, ' Chevrolet Spring');
  assert.equal(f.label.getAttribute('role'), 'img');
  assert.equal(f.label.getAttribute('aria-label'), 'Group 1 Chevrolet Spring');
  assert.equal(f.label.title, 'Group 1 Chevrolet Spring');
  assert.equal(f.host.querySelector('img'), f.image);
  assert.equal(f.image.getAttribute('src'), 'approved-emblem');
  f.api.refresh(); assert.equal(f.label.querySelector('.vx-dealer-group1-logo'), logo, 'unchanged branding reuses its image');
  const css = f.document.getElementById('vxDealershipBrandingStyle').textContent;
  assert.match(css, /\.vx-dealer-group1-logo\{[^}]*height:1em!important/);
});

test('native header repaint restores the branded dealer line and changing dealers clears it', () => {
  const f = fixture({name: 'Group 1 Chevrolet Spring'});
  f.label.textContent = 'Group 1 Chevrolet Spring';
  f.context.v38RenderManager();
  assert.equal(f.label.querySelectorAll('.vx-dealer-group1-logo').length, 1);
  assert.equal(f.label.getAttribute('aria-label'), 'Group 1 Chevrolet Spring');
  assert.equal(f.context.VXDealerIdentity.selectStore('202'), true);
  assert.equal(f.label.textContent, 'Sample Honda');
  assert.equal(f.label.querySelector('.vx-dealer-group1-logo'), null);
  assert.equal(f.label.getAttribute('role'), null); assert.equal(f.label.getAttribute('aria-label'), null);
  assert.equal(f.image.getAttribute('src'), 'approved-emblem');
  assert.equal(f.calls.deck, 0);
});

test('only whole Group 1 brand tokens are replaced and stale deals remove all dealer artwork', () => {
  for (const name of ['GROUP1 Chevrolet Spring', 'Group One Chevrolet Spring']) {
    const f = fixture({name});
    assert.equal(f.label.querySelectorAll('.vx-dealer-group1-logo').length, 1, name);
    assert.equal(f.label.getAttribute('aria-label'), name);
    f.clearDeal(); f.context.v38RenderManager();
    assert.equal(f.label.textContent, ''); assert.equal(f.label.hidden, true);
    assert.equal(f.label.querySelector('.vx-dealer-group1-logo'), null);
  }
  const f = fixture({name: 'Group 12 Chevrolet'});
  assert.equal(f.label.textContent, 'Group 12 Chevrolet');
  assert.equal(f.label.querySelector('.vx-dealer-group1-logo'), null);
});


test('a captured dealership stays under the emblem and on the menu while its store number is unresolved', () => {
  const f = fixture({storeId: ''});
  const menu = f.document.createElement('small'); menu.id = 'vxDealerMenuName'; f.document.body.appendChild(menu);
  f.context.v34Deal.facts.vxCapturedStoreName = 'Group 1 Chevrolet Spring';
  f.context.v34Deal.facts.vxStoreMatchReview = 'Dealership name read. Search to choose its store number and region.';
  f.context.v38RenderManager();
  assert.equal(f.api.currentName(), 'Group 1 Chevrolet Spring');
  assert.equal(f.label.hidden, false);
  assert.equal(f.label.getAttribute('aria-label'), 'Group 1 Chevrolet Spring');
  assert.equal(menu.getAttribute('aria-label'), 'Group 1 Chevrolet Spring');
  assert.equal(f.label.querySelectorAll('.vx-dealer-group1-logo').length, 1);
  assert.equal(f.context.VXDealerIdentity.snapshot().storeId, '', 'display fallback does not invent a store number');
  assert.equal(f.context.VXDealerIdentity.snapshot().region, '', 'display fallback does not invent a region');
  assert.equal(f.calls.deck, 0);
});

test('current-deal captured and explicitly manual names can display without a directory entry', () => {
  const captured = fixture({storeId: '999'});
  captured.context.v34Deal.facts.vxCapturedStoreName = 'A & B Chevrolet';
  captured.context.v38RenderMenu();
  assert.equal(captured.label.textContent, 'A & B Chevrolet');
  const manual = fixture({storeId: ''});
  manual.context.state.form._vxManualFields = {dealershipName: 'Confirmed Chevrolet'};
  manual.context.v38RenderManager();
  assert.equal(manual.label.textContent, 'Confirmed Chevrolet');
  assert.equal(manual.api.currentName(), 'Confirmed Chevrolet');
});

test('captured-name fallback rejects conflicting, ambiguous and placeholder dealership evidence', () => {
  const f = fixture({storeId: ''});
  f.context.v34Deal.facts.vxCapturedStoreName = 'Sample Chevrolet';
  for (const review of ['The screenshot contains conflicting dealership identities.', 'More than one dealership matches this name.']) {
    f.context.v34Deal.facts.vxStoreMatchReview = review;
    f.context.v38RenderManager();
    assert.equal(f.label.hidden, true, review);
  }
  delete f.context.v34Deal.facts.vxStoreMatchReview;
  f.context.state.form.vxCapturedStoreName = 'Other Chevrolet';
  f.context.v38RenderManager();
  assert.equal(f.label.hidden, true, 'disagreeing current-deal names are not guessed');
  delete f.context.state.form.vxCapturedStoreName;
  f.context.v34Deal.facts.vxCapturedStoreName = 'Not confirmed';
  f.context.v38RenderManager();
  assert.equal(f.label.hidden, true);
  const conflicted = fixture({directory:[{id:'101',name:'A Chevrolet'},{id:'101',name:'B Chevrolet'}]});
  conflicted.context.v34Deal.facts.vxCapturedStoreName = 'A Chevrolet';
  conflicted.context.v38RenderManager();
  assert.equal(conflicted.label.hidden, true, 'directory conflicts remain blocked');
});

test('captured-name fallback never leaks into an older deck or the next deal', () => {
  const f = fixture({storeId: '', liveEpoch: 0});
  f.context.v34Deal.facts.vxCapturedStoreName = 'Current Chevrolet';
  f.context.v38RenderManager();
  assert.equal(f.label.hidden, true);
  f.context.liveState.vxDealEpoch = 1;
  f.context.liveSetStep(1);
  assert.equal(f.label.textContent, 'Current Chevrolet');
  f.clearDeal();
  f.context.liveState.vxDealEpoch = 2;
  f.context.v38RenderManager();
  assert.equal(f.label.hidden, true);
  assert.equal(f.api.currentName(), '');
});
