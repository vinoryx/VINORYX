import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createContext, runInContext} from 'node:vm';
import {Document, Event} from './helpers/admin-dom.cjs';
import {installUsedCoverageMountHook} from '../lib/hosted-program.mjs';

const code = readFileSync(new URL('../lib/used-coverage.js', import.meta.url), 'utf8');
const native = process.env.VINORYX_CURRENT_BUILD ? readFileSync(process.env.VINORYX_CURRENT_BUILD, 'utf8') : null;
const copy = value => JSON.parse(JSON.stringify(value));
const vehicle = {
  vin: '1C4RJKBG2N8598210', darwinDealNumber: '146366', vehiclecondition: 'USED', ownershipstatus: 'SUBSEQUENT',
  year: '2022', make: 'Jeep', model: 'Grand Cherokee L', odometer: '45009', inservice: '2022-07-11', transaction: '2026-11-19',
  basicyears: '36', basicmiles: '36000', poweryears: '60', powermiles: '60000', techyears: '36', techmiles: '36000',
  planbasis: 'TODAY', milebasis: 'TOTAL', planyears: '84', planmiles: '100000', plandeductible: '$100', customer: 'Test Customer',
};
const warranty = (extra = {}) => ({id: 'included-jma', name: 'JM&A Limited Warranty', category: 'vsc', price: 0, v40ShowSlides: true, ...extra});

// Sequence tests use real serialized frame strings and a small attribute-only
// XML adapter. Actual rendering tests below execute the protected SVG renderer.
function xmlParse(source) {
  const attrs = new Map([...source.matchAll(/\b(data-[\w-]+)="([^"]*)"/g)].map(m => [m[1], m[2]]));
  return {source, attrs, documentElement: {setAttribute(key, value) {attrs.set(key, String(value));}}};
}
function xmlText(doc) {
  let text = doc.source;
  for (const [key, value] of doc.attrs) {
    const expression = new RegExp('\\b' + key + '="[^"]*"');
    text = expression.test(text) ? text.replace(expression, key + '="' + value + '"') : text.replace(/^<([^\s>]+)/, '<$1 ' + key + '="' + value + '"');
  }
  return text;
}
function between(text, start, end) {
  const a = text.indexOf(start), b = text.indexOf(end, a);
  assert.ok(a >= 0 && b > a, 'Native source block is available: ' + start);
  return text.slice(a, b);
}
function fixture({fields = {}, products = [], manager = false, withMenu = false, nativeSale = false} = {}) {
  const document = new Document(), managerDoc = manager ? new Document() : null;
  if (withMenu) document.body.innerHTML = '<div id="v34IncludedList"></div>';
  if (managerDoc) {
    managerDoc.body.className = 'vx-private';
    managerDoc.body.innerHTML = '<main><div id="vxManagerDetailsColumn"><section id="vxUnifiedVehicle"><section id="vxSaleDesignation"><div class="vx-sale-line"><button type="button" data-vx-as-is>Mark AS-IS</button></div><p data-vx-sale-status></p></section></section><section id="finance"></section><details id="reference"><details id="vxCPOControls"><summary>CPO enrollment</summary><input type="checkbox" data-vx-cpo-enabled><input id="certificate" value="unchanged"></details></details></div><div id="v38ManagerProducts"></div></main>';
  }
  const calls = {render: 0, save: 0, slides: 0, cpo: 0, cpoJump: 0}, queued = []; let epoch = 1, context;
  context = createContext({document, console, queueMicrotask: callback => queued.push(callback), state: {form: {...vehicle, ...fields}, inserviceEstimated: false},
    v34Deal: {facts: {...vehicle, ...fields}, products: copy(products)}, v34Dirty: false, v59QC: {importBusy: false}, v49Restoring: false,
    v38Manager: managerDoc ? {document: managerDoc, closed: false} : null,
    VXDealSession: {get epoch() {return epoch;}, mark(key, value) {context.state.form._vxManualFields = {...context.state.form._vxManualFields, [key]: copy(value)};}},
    VXManagerLayout: {jump(doc, id) {calls.cpoJump++;assert.equal(doc, managerDoc);assert.equal(id, 'vxCPOControls');return true;}},
    VXSaleDesignation: {setAsIs(on) {context.state.form.soldasis = on ? 'YES' : 'NO';}},
    v38RenderManager: () => calls.render++, v38OpenManager: () => true, v38RenderMenu: () => true, v38RenderBoard: () => true,
    v49ScheduleSave: () => calls.save++, v46ScheduleVisibleSlides: () => calls.slides++, v40SyncDeck: () => true,
    collectForm: () => copy(context.state.form), calc: () => ({used: context.state.form.vehiclecondition === 'USED', factorySkipped: false}),
    v38SetProduct(id, key, value) {const p = context.v34Deal.products.find(p => p.id === id);if (p) p[key] = key === 'price' ? Number(value) : value;},
    v54CustomProductRows: () => context.v34Deal.products,
    v54AppendCoverageReveals: () => true, xmlParse, xmlText, shapeMap: () => ({}),
    v40Category: p => p.category, v40OrderedSlideRows: () => context.v34Deal.products.filter(p => !p.deleted && p.v40ShowSlides !== false),
    canonicalModel: model => model, VX_GROUP1_APPROVED_LOGO: 'data:image/svg+xml,logo',
    cpoOptions: f => f.make === 'Jeep' ? [{id: 'jeep', name: 'Jeep certified program', coverage: 'Use the program certificate.', url: 'https://www.jeep.com/certified-pre-owned.html'}] : [],
    cpoScreen: () => 'Confirm eligibility and enrollment.', cpoSlideBenefits: () => 'Confirmed program benefits', cpoSlideLimit: () => 'Confirmed limits',
    v32OverviewMarkup: (meta, f, c) => '<svg><text x="81" y="198">Coverage ended</text><text x="64" y="307">Old introduction</text><text x="970" y="417">Native graph note</text></svg>',
  });
  if (managerDoc) managerDoc.querySelector('[data-vx-cpo-enabled]').addEventListener('change', event => {
    calls.cpo++;context.state.form.ownershipstatus = event.target.checked ? 'CPO' : 'SUBSEQUENT';context.state.form.cpoverified = 'NO';
  });
  runInContext(`
    function vxOEMMileage(f,key){const raw=String(f[key]??'').replace(/,/g,'');const unlimited=/^unlimited$/i.test(raw)||f[key+'_unlimited']===true;const miles=/^\\d+$/.test(raw)?Number(raw):null;return {unlimited,miles,valid:unlimited||miles>0};}
    function vxEffectiveCoverageBasis(f){return {time:f.vehiclecondition==='NEW'?'TODAY':f.planbasis,miles:f.milebasis};}
    const isLimited=p=>/^jmalimited(?:powertrain)?warranty$/.test(String(p.name).toLowerCase().replace(/[^a-z0-9]/g,''));
    const positive=v=>Number(v)>0?Number(v):null;
    globalThis.VXCoverageTerms={isLimited,offer:p=>({months:positive(p.v59CleanupTermManual?p.v45TermMonths:p.v59CapturedCoverage?.v45TermMonths??p.v38CoverageTerm??p.v45TermMonths)||1,miles:positive(p.vxMileageManual?p.v45TermMiles:p.v59CapturedCoverage?.v45TermMiles??p.v38CoverageMiles??p.v45TermMiles)||1000,unlimited:!!p.vxUnlimitedMiles}),getPresentedOffer:()=>v40OrderedSlideRows().find(p=>p.category==='vsc'&&!isLimited(p))};
  `, context);
  if (native) {
    runInContext(between(native, 'function vxOEMMileage(form,key)', 'function remainingText'), context);
    runInContext(between(native, 'function vxEffectiveCoverageBasis(f,product)', 'function v32RenderOverview'), context);
    const a = native.indexOf("const normalize=value=>String(value??'').toLowerCase().replace(/[^a-z0-9]/g,'');", native.indexOf('VINORYX') + 1);
    const b = native.indexOf('function syncNative(){', a);
    assert.ok(a > 0 && b > a);
    runInContext('(function(){const VX_STANDARD_VSC_DEDUCTIBLE="$100";' + native.slice(a, b) + ';globalThis.VXCoverageTerms={isLimited,offer,getPresentedOffer};})();', context);
    context.warrantyProfile = () => ({});context.canonicalMake = make => make;
    context.OEM_TERMS = [['basicyears','basicmiles'],['poweryears','powermiles'],['techyears','techmiles']];
    runInContext(between(native, 'function v59CleanupValidDate(value)', 'globalThis.V59CleanupCoverage='), context);
    context.V59CleanupCoverage = Object.freeze({issues: context.v59CleanupCoverageIssues, rememberOEM: () => 'preserved', applyVSCDefault: () => 'preserved'});
  }
  const nativeCoverageIssues = context.V59CleanupCoverage?.issues, nativeRememberOEM = context.V59CleanupCoverage?.rememberOEM;
  let capturedSaleRender, capturedSaleMount, capturedPrivateFocus;
  if (nativeSale) {
    assert.ok(native && managerDoc, 'native sale mounting requires the actual source and Manager');
    managerDoc.getElementById('vxSaleDesignation').remove();
    const oldVehicle = managerDoc.createElement('section');oldVehicle.id = 'vxVehicleVerify';oldVehicle.hidden = true;
    oldVehicle.innerHTML = '<div class="vx-vehicle-fields"><label>In service<input data-vx-verify="inservice"></label></div><form data-vx-vehicle-editor hidden></form><button data-vx-edit-vehicle>Edit</button><button data-vx-vehicle-cancel>Cancel</button><small data-vx-date-note></small>';
    managerDoc.getElementById('vxManagerDetailsColumn').append(oldVehicle);
    const script = installUsedCoverageMountHook(native).match(/<script id="vxSaleDesignationIntegration">([\s\S]*?)<\/script>/)[1];
    delete context.VXSaleDesignation;
    context.VXPrivateVehicle = {open: () => true, focusIssue: () => false};
    runInContext(script, context);
    capturedSaleRender = context.v38RenderManager;capturedSaleMount = context.VXSaleDesignation.mount;capturedPrivateFocus = context.VXPrivateVehicle.focusIssue;
  }
  runInContext(code, context);
  return {context, api: context.VXUsedCoverage, document, manager: managerDoc, calls, nativeCoverageIssues, nativeRememberOEM, queued, capturedSaleRender, capturedSaleMount, capturedPrivateFocus,
    replace(fields = {}, nextProducts = []) {epoch++;context.state.form = {...vehicle, ...fields};context.v34Deal.facts = {...vehicle, ...fields};context.v34Deal.products = copy(nextProducts);context.VXUsedCoverage.synchronize();},
    snapshot() {return copy({form: context.state.form, products: context.v34Deal.products});},
  };
}

test('used Jeep preserves remaining powertrain while its basic and high-tech limits expire', () => {
  const f = fixture(), status = f.api.factoryStatus();
  assert.deepEqual(copy(status.rows.map(row => row.status)), ['expired', 'active', 'expired']);
  assert.equal(status.allExpired, false);assert.equal(status.rows[1].miles, 14991);
  assert.ok(status.rows[1].months > 7 && status.rows[1].months < 9);
  assert.equal(f.api.asIs(), false);assert.equal(f.context.state.form.ownershipstatus, 'SUBSEQUENT');
  assert.equal(f.context.calc(f.context.state.form).factorySkipped, false);
});

test('factory expiry uses whichever calendar-time or mileage limit arrives first', () => {
  const f = fixture({fields: {transaction: '2027-07-11', odometer: '10000'}});
  assert.equal(f.api.factoryStatus().allExpired, true, 'exact 60-month anniversary is expired');
  assert.equal(f.api.asIs(), true);assert.equal(f.context.calc(f.context.state.form).factorySkipped, true);
  f.context.state.form.transaction = '2027-07-10';assert.equal(f.api.factoryStatus().rows[1].status, 'active');
  f.context.state.form.odometer = '60000';assert.equal(f.api.factoryStatus().allExpired, true, 'mileage limit does not wait for the anniversary');
  f.context.state.form.inservice = '';assert.equal(f.api.factoryStatus().allExpired, true, 'known exceeded mileage is enough without an in-service date');
});

test('unknown data never becomes expiry, while a proven exceeded limit remains expired', () => {
  const f = fixture({fields: {inservice: '', odometer: '12000'}});
  assert.equal(f.api.factoryStatus().allExpired, false);assert.equal(f.api.factoryStatus().unknown, true);assert.equal(f.api.asIs(), false);
  f.context.state.form.inservice = '2022-02-30';assert.equal(f.api.factoryStatus().remaining, false);
  f.context.state.form.inservice = '2022-07-11';f.context.state.inserviceEstimated = true;
  assert.equal(f.api.factoryStatus().rows[1].status, 'unknown', 'estimated dates do not establish expiry');
  f.context.state.inserviceEstimated = false;f.context.state.form.odometer = '';f.context.state.form.transaction = '2029-07-11';
  assert.equal(f.api.factoryStatus().allExpired, true, 'known elapsed terms establish expiry despite missing odometer');
  Object.assign(f.context.state.form, {poweryears: '', powermiles: ''});assert.equal(f.api.factoryStatus().allExpired, false);
});

test('AS-IS and CPO remain independent of factory balances and explicit selections survive', () => {
  const f = fixture({fields: {soldasis: 'YES'}, manager: true});
  assert.equal(f.api.asIs(), true);assert.equal(f.manager.querySelector('[data-vx-as-is]').textContent, 'AS-IS selected');
  assert.match(f.manager.querySelector('[data-vx-sale-status]').textContent, /Factory coverage remains: Powertrain/);
  assert.equal(f.context.state.form.ownershipstatus, 'SUBSEQUENT');
  f.api.setOptions({asIs: false});assert.equal(f.api.asIs(), false);
  Object.assign(f.context.state.form, {odometer: '90000'});assert.equal(f.api.asIs(), false, 'explicit manager override survives recalculation');
  f.replace({ownershipstatus: 'CPO', cpoverified: 'YES', odometer: '90000'});
  assert.equal(f.api.asIs(), false);assert.equal(f.context.state.form.cpoverified, 'YES');assert.equal(f.api.limited().shown, false);
});

test('eligible used deals receive 1/1000 without creating a priced product or changing finance', () => {
  const f = fixture({fields: {priceTerm: '60', priceApr: '7.99', priceDown: '3000'}, products: [{id: 'vsc', category: 'vsc', name: 'GMC VSC', price: 4000, v45TermMonths: 84, v45TermMiles: 100000}]});
  const before = f.snapshot();const offer = f.api.limited();
  assert.equal(offer.shown, true);assert.equal(offer.months, 1);assert.equal(offer.miles, 1000);assert.equal(offer.price, 0);
  f.api.synchronize();assert.deepEqual(f.snapshot(), before);
  assert.equal(f.context.v34Deal.products.length, 1);assert.equal(f.context.state.form.priceApr, '7.99');
  f.replace({vehiclecondition: 'NEW'});assert.equal(f.api.limited().shown, false);
  f.replace({vin: '', stock: '', year: '', make: '', model: ''});assert.equal(f.api.limited().shown, false);
});

test('actual captured JM&A contract terms win, are always no charge, and are not a second VSC', () => {
  const f = fixture({products: [warranty({price: 399, v59CapturedCoverage: {v45TermMonths: 3, v45TermMiles: 3000}}), {id: 'vsc', name: 'VSC', category: 'vsc', price: 4000}]});
  assert.equal(f.api.limited().months, 3);assert.equal(f.api.limited().miles, 3000);
  assert.equal(f.context.v34Deal.products[0].price, 0);assert.equal(f.context.v34Deal.products[1].price, 4000);
  assert.deepEqual(copy(f.context.v54CustomProductRows().map(p => p.id)), ['vsc']);
  f.context.v38SetProduct('included-jma', 'price', '599');assert.equal(f.context.v34Deal.products[0].price, 0);
  f.context.v38SetProduct('vsc', 'price', '4100');assert.equal(f.context.v34Deal.products[1].price, 4100);
  f.api.setOptions({months: 2, miles: 2000});assert.equal(f.api.limited().months, 2);assert.equal(f.api.limited().miles, 2000);
  assert.equal(f.context.v34Deal.products[0].v59CapturedCoverage.v45TermMonths, 3, 'source contract evidence is retained');
});

test('new paperwork does not add a default warranty but preserves an expressly presented source agreement', () => {
  const blank = fixture({fields: {vehiclecondition: 'NEW'}});assert.equal(blank.api.limited().shown, false);
  const captured = fixture({fields: {vehiclecondition: 'NEW'}, products: [warranty({v45TermMonths: 2, v45TermMiles: 2000})]});
  assert.equal(captured.api.limited().shown, true);assert.equal(captured.api.limited().months, 2);
  captured.api.setOptions({included: false});assert.equal(captured.api.limited().shown, false);
  blank.api.setOptions({included: true, months: 3, miles: 3000});assert.equal(blank.api.limited().shown, true);
});

test('presets, custom terms, exclusions and inspection override persist with a saved deal', () => {
  const f = fixture({products: [warranty()]});
  assert.equal(f.api.setOptions({months: 2, miles: 2000}).ok, true);assert.equal(f.api.limited().months, 2);
  assert.equal(f.api.setOptions({months: 3, miles: 3000}).ok, true);assert.equal(f.api.limited().miles, 3000);
  assert.equal(f.api.setOptions({months: 4, miles: 4500, inspected: false, included: false}).ok, true);
  const saved = f.snapshot();f.replace({vin: '1M8GDM9AXKP042788'});
  assert.equal(f.api.limited().months, 1);assert.equal(f.api.limited().shown, true);assert.equal(f.api.limited().inspected, true);
  f.replace(saved.form, saved.products);assert.equal(f.api.limited().shown, false);assert.equal(f.api.limited().months, 4);assert.equal(f.api.limited().miles, 4500);assert.equal(f.api.limited().inspected, false);
  assert.equal(f.api.setOptions({miles: -1}).ok, false);assert.equal(f.api.limited().miles, 4500);
  assert.equal(f.api.setOptions({months: 'two'}).ok, false);assert.equal(f.api.limited().months, 4);
  f.api.setOptions({included: true});assert.equal(f.api.limited().shown, true);
});

test('late edits and old deal snapshots cannot borrow current-deal JM&A contract terms', () => {
  const f = fixture(), scope = {form: f.context.state.form, epoch: 1}, old = copy(f.context.state.form);
  f.replace({vin: '1M8GDM9AXKP042788'}, [warranty({v45TermMonths: 3, v45TermMiles: 3000})]);
  assert.equal(f.api.setOptions({months: 2, miles: 2000}, scope).ok, false);assert.equal(f.api.limited().months, 3);
  assert.equal(f.api.limited(old).months, 1, 'the old snapshot cannot borrow the current vehicle contract');
  f.context.v59QC.importBusy = true;assert.equal(f.api.setOptions({included: false}).ok, false);assert.equal(f.api.limited().shown, true);
});

test('explicit source exclusion stays off until the manager elects the included program', () => {
  for (const source of [warranty({v40ShowSlides: false}), warranty({v38OriginalDecision: 'excluded'}), warranty({deleted: true})]) {
    const f = fixture({products: [source]});assert.equal(f.api.limited().shown, false);
    f.api.setOptions({included: true});assert.equal(f.api.limited().shown, true);
    assert.equal(f.context.v34Deal.products.length, 1);assert.equal(f.context.v34Deal.products[0].price, 0);
  }
});

test('manager puts CPO beside AS-IS and opens the existing certificate and quick reference', () => {
  const f = fixture({manager: true});const nativePanel = f.manager.getElementById('vxCPOControls'), cert = f.manager.getElementById('certificate');
  f.api.mount();f.context.v38RenderManager();
  assert.equal(nativePanel.previousElementSibling.id, 'vxUnifiedVehicle');
  assert.equal(f.manager.querySelectorAll('#vxUsedCoverageControls').length, 1);
  assert.equal(f.manager.querySelectorAll('#vxCPOControls').length, 1);assert.equal(f.manager.getElementById('certificate'), cert);
  const cpo = f.manager.querySelector('[data-vx-used-cpo]');cpo.checked = true;cpo.dispatchEvent(new Event('change', {bubbles: true}));
  assert.equal(f.calls.cpo, 1);assert.equal(f.context.state.form.ownershipstatus, 'CPO');assert.equal(f.context.state.form.cpoverified, 'NO');
  f.manager.querySelector('[data-vx-cpo-reference]').click();assert.equal(nativePanel.open, true);assert.equal(f.calls.cpoJump, 1);
  assert.match(f.manager.getElementById('vxCPOQuickReference').textContent, /Jeep certified program/);
  assert.equal(f.manager.getElementById('vxCPOQuickReference').open, true);
  assert.equal(f.manager.querySelector('[data-vx-used-cpo]').parentElement.parentElement.className, 'vx-sale-line');
});

test('the included reveal appears once before Premium Wrap, while all original step XML stays intact', () => {
  const f = fixture({fields: {odometer: '90000'}}), steps = [
    {xml: '<p:sld data-v32-view="factory" data-v32-stage="0"><artwork id="a"/></p:sld>', label: 'Factory'},
    {xml: '<p:sld data-v32-view="package" data-v32-slot="-1"><artwork id="b"/></p:sld>', label: 'Premium Wrap'},
    {xml: '<p:sld data-v32-view="package" data-v32-slot="0"><artwork id="c"/></p:sld>', label: 'VSC'},
  ];
  const original = copy(steps), c = {};f.context.v54AppendCoverageReveals(steps, f.context.state.form, c);
  assert.equal(steps.length, 4);assert.equal(steps[1].label, 'Included JM&A limited powertrain');assert.match(steps[1].xml, /data-v32-view="jma"/);
  assert.equal(steps[0].label, 'AS-IS · factory coverage expired');assert.equal(c.vxIncludedLimited.price, 0);
  assert.equal(steps[0].xml, original[0].xml);assert.equal(steps[2].xml, original[1].xml);assert.equal(steps[3].xml, original[2].xml);
  f.api.appendSequence(steps, f.context.state.form, c);assert.equal(steps.length, 4);
  f.api.setOptions({included: false});const off = copy(original);f.api.appendSequence(off, f.context.state.form, {});assert.equal(off.length, 3);
});

test('menu uses one free included note or annotates the existing product, never adding a product', () => {
  const f = fixture({withMenu: true, products: [warranty({v45TermMonths: 2, v45TermMiles: 2000})]});
  f.context.v38RenderMenu();f.context.v38RenderBoard();
  assert.equal(f.document.querySelectorAll('#vxIncludedWarrantyMenu').length, 1);assert.match(f.document.getElementById('vxIncludedWarrantyMenu').textContent, /no charge.*2 months \/ 2,000/);
  const area = f.document.getElementById('v34IncludedList');area.innerHTML = '<article data-v38-product="included-jma">JM&amp;A Limited Warranty</article>';
  f.api.includedMenu();f.api.includedMenu();assert.equal(f.document.getElementById('vxIncludedWarrantyMenu'), null);assert.equal(area.querySelectorAll('[data-vx-included-warranty]').length, 1);
  assert.equal(f.context.v34Deal.products.length, 1);assert.equal(f.context.v34Deal.products[0].price, 0);
  f.api.setOptions({included: false});assert.equal(area.querySelector('[data-vx-included-warranty]'), null);
});

test('native cards and timelines show component expiry and preserve active powertrain despite a hidden factory flag', {skip: !native}, () => {
  const f = fixture({fields: {soldasis: 'YES', factoryremaining: 'NO'}}), c = {used: true, factorySkipped: true, vsc: false};
  const svg = f.context.v32OverviewMarkup({view: 'package', slot: -1, stage: 2}, f.context.state.form, c);
  assert.equal((svg.match(/>Expired<\/text>/g) || []).length, 2);
  assert.match(svg, /data-vx-time-row="1" data-vx-factory-status="active"/);
  assert.match(svg, /14,991 miles left/);assert.doesNotMatch(svg, /Coverage not shown|Factory not shown/);
  assert.match(svg, /Test Customer/);assert.match(svg, /Grand Cherokee L/);
});

test('native expired factory view shows all three cards; missing facts do not get an expired narrative', {skip: !native}, () => {
  const f = fixture({fields: {odometer: '90000'}}), c = {used: true, factorySkipped: true, vsc: false};
  const svg = f.context.v32OverviewMarkup({view: 'factory', stage: 0}, f.context.state.form, c);
  assert.equal((svg.match(/>Expired<\/text>/g) || []).length, 3);assert.match(svg, /Factory coverage: Expired/);assert.match(svg, /AS-IS factory-coverage starting point/);
  Object.assign(f.context.state.form, {inservice: '', odometer: '12000'});
  const unknown = f.context.v32OverviewMarkup({view: 'factory', stage: 2}, f.context.state.form, c);
  assert.match(unknown, /Confirm coverage/);assert.doesNotMatch(unknown, /Factory coverage: Expired|data-vx-factory-expired/);
  const jma = f.context.v32OverviewMarkup({view: 'jma'}, f.context.state.form, c);
  assert.doesNotMatch(jma, /separate from expired factory coverage/);assert.match(jma, /Factory and dealer coverage are reviewed separately/);
});

test('native presentation recognizes proven time expiry even with missing odometer and protects the camera corner', {skip: !native}, () => {
  const f = fixture({fields: {odometer: '', transaction: '2029-07-11'}}), c = {used: true, factorySkipped: true, vsc: false};
  const svg = f.context.v32OverviewMarkup({view: 'jma'}, f.context.state.form, c);
  assert.equal((svg.match(/>Expired<\/text>/g) || []).length, 3);
  assert.match(svg, /1 month \/ 1,000 additional miles/);assert.match(svg, /INCLUDED AT NO CHARGE/);assert.match(svg, /Inspected and reconditioned by your dealership/);
  assert.doesNotMatch(svg, />Your Premium Wrap</, 'the dedicated included reveal has no empty next-stage heading');
  assert.doesNotMatch(svg, /Coverage not shown|cheapest|guaranteed/i);
  const added = f.api.limitedMarkup(f.context.state.form, f.api.limited(), f.api.factoryStatus());
  for (const m of added.matchAll(/<text\b[^>]*\bx="([\d.]+)"[^>]*\by="([\d.]+)"/g)) assert.ok(Number(m[1]) < 900 || Number(m[2]) <= 445, 'new coverage text stays outside the lower-right camera region');
  f.api.setOptions({inspected: false});const updated = f.context.v32OverviewMarkup({view: 'jma'}, f.context.state.form, c);assert.doesNotMatch(updated, /Inspected and reconditioned/);
});

test('native presentation checks accept proven automatic factory-expired flow without asserting a legal sale designation', {skip: !native}, () => {
  const f = fixture({fields: {odometer: '65001', soldasis: 'UNKNOWN'}});
  const nativeIssues = f.nativeCoverageIssues();assert.ok(nativeIssues.some(issue => issue.field === 'soldasis'), 'native regression is reproduced');
  assert.equal(f.api.asIs(), true);assert.equal(f.context.V59CleanupCoverage.issues().some(issue => issue.field === 'soldasis'), false);
  assert.equal(f.context.v59CleanupCoverageIssues().some(issue => issue.field === 'soldasis'), false);
  assert.equal(f.context.state.form.soldasis, 'UNKNOWN', 'the program does not fabricate a legal sale designation');
  assert.equal(f.context.V59CleanupCoverage.rememberOEM, f.nativeRememberOEM, 'other native coverage tools are retained');
  f.context.state.form.model = '';
  assert.ok(f.context.V59CleanupCoverage.issues().some(issue => issue.field === 'model'), 'unrelated coverage checks remain');
  f.context.state.form.inservice = '';
  assert.ok(f.context.V59CleanupCoverage.issues().some(issue => issue.field === 'inservice'), 'unknown source data remains reviewable');
});

test('native sale-designation checks remain for partial coverage, unknown inputs, CPO and manager overrides', {skip: !native}, () => {
  const needsDesignation = f => f.context.V59CleanupCoverage.issues().some(issue => issue.field === 'soldasis');
  assert.equal(needsDesignation(fixture({fields: {soldasis: 'UNKNOWN'}})), true, 'remaining powertrain is not the automatic expired flow');
  assert.equal(needsDesignation(fixture({fields: {soldasis: 'UNKNOWN', inservice: '', odometer: ''}})), true, 'missing inputs are not proof of expiry');
  assert.equal(needsDesignation(fixture({fields: {soldasis: 'UNKNOWN', ownershipstatus: 'CPO', odometer: '65001'}})), true, 'CPO uses its own review');
  const off = fixture({fields: {soldasis: 'UNKNOWN', odometer: '65001'}});off.api.setOptions({asIs: false});assert.equal(needsDesignation(off), true);
  const manual = fixture({fields: {soldasis: 'UNKNOWN', odometer: '65001', _vxManualFields: {soldasis: 'UNKNOWN'}}});assert.equal(needsDesignation(manual), true);
});

test('actual native captured and queued mounts cannot hide AS-IS/CPO after launch, review or redraw', {skip: !native}, () => {
  const f = fixture({fields: {soldasis: 'UNKNOWN', odometer: '65001'}, manager: true, nativeSale: true});
  const sale = f.manager.getElementById('vxSaleDesignation'), cpo = sale.querySelector('[data-vx-used-cpo]'), factory = sale.querySelector('[data-vx-sale-factory]');
  const draft = f.manager.querySelector('[data-vx-jma-miles]');draft.value = '2500';draft.focus();
  const staysVisible = () => {
    assert.equal(sale.parentElement.id, 'vxUnifiedVehicle');
    assert.equal(sale.querySelector('[data-vx-as-is]').textContent, 'AS-IS / factory expired');
    assert.equal(sale.querySelector('[data-vx-as-is]').getAttribute('aria-pressed'), 'true');
    assert.match(sale.querySelector('[data-vx-sale-status]').textContent, /factory coverage: Expired/);
    assert.equal(sale.querySelector('[data-vx-used-cpo]'), cpo);assert.equal(sale.querySelector('[data-vx-sale-factory]'), factory);
    assert.equal(draft.value, '2500', 'an active draft is not overwritten');
    for (let node = sale; node; node = node.parentElement) assert.equal(node.hidden, false, 'the unified controls have no hidden ancestor');
  };
  staysVisible();
  f.capturedSaleRender();staysVisible();
  f.capturedSaleMount();staysVisible();
  assert.equal(f.capturedPrivateFocus(f.manager, 'soldasis'), false);staysVisible();
  f.manager.querySelector('[data-vx-edit-vehicle]').click();assert.equal(f.queued.length, 1);
  f.queued.shift()();staysVisible();
  f.context.v38RenderManager();staysVisible();
  assert.equal(f.manager.querySelectorAll('#vxSaleDesignation').length, 1);assert.equal(f.manager.querySelectorAll('[data-vx-used-cpo]').length, 1);
  assert.equal(factory.listeners.change.length, 1, 'the native factory-change listener survives without duplication');
});

test('donor coverage arrows reveal in factory component pairs using real time and mileage limits', {skip: !native}, () => {
  for (const [condition, designation] of [['NEW','ORIGINAL'],['USED','SUBSEQUENT'],['USED','CPO']]) {
    const f = fixture({fields:{vehiclecondition:condition,ownershipstatus:designation,odometer:'12000',
      inservice:'2026-01-01',transaction:'2026-11-19',planbasis:'TODAY',milebasis:'ADDITIONAL',
      planyears:'84',planmiles:'120000',vsctype:'COMPREHENSIVE'}});
    const calc = {used:condition === 'USED',vsc:true,planMonths:84,planMiles:120000,selected:[],v32Titles:{},terms:{}};
    for (let stage=0;stage<=3;stage++) {
      const svg = f.context.v32OverviewMarkup({view:'package',slot:0,stage},f.context.state.form,calc);
      assert.equal((svg.match(/<polygon [^>]*fill="#087f70"/g)||[]).length,stage*2);
      assert.equal((svg.match(/data-vx-time-vsc="extension"/g)||[]).length,stage);
      assert.equal((svg.match(/data-vx-mile-vsc="extension"/g)||[]).length,stage);
      assert.equal((svg.match(/data-vx-lane="vsc" class="v32-new"/g)||[]).length,stage?2:0);
      assert.match(svg,/animation:v32draw .7s ease-out both/);
      assert.match(svg,/prefers-reduced-motion:reduce/);
      if (stage > 0) {
        assert.match(svg,/VSC 84 months/);
        assert.match(svg,/VSC 120,000 miles/);
      }
    }
    f.context.state.form.vsctype='POWERTRAIN';
    const restricted = f.context.v32OverviewMarkup({view:'package',slot:0,stage:3},f.context.state.form,calc);
    assert.equal((restricted.match(/<polygon [^>]*fill="#087f70"/g)||[]).length,2);
    f.context.state.form.planmiles='';
    const incomplete = f.context.v32OverviewMarkup({view:'package',slot:0,stage:3},f.context.state.form,{...calc,planMiles:null});
    assert.doesNotMatch(incomplete,/<polygon [^>]*fill="#087f70"/);
    assert.match(incomplete,/Confirm VSC mileage/);
  }
});
