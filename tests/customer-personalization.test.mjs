import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createContext, runInContext} from 'node:vm';
import {Document, Event} from './helpers/admin-dom.cjs';

const addon = readFileSync(new URL('../lib/customer-personalization.js', import.meta.url), 'utf8');
const source = process.env.VINORYX_CURRENT_BUILD ? readFileSync(process.env.VINORYX_CURRENT_BUILD, 'utf8') : null;
const VIN = '1HGCM82633A004352', OTHER = '1M8GDM9AXKP042788';
const plain = value => JSON.parse(JSON.stringify(value));
const nodeValue = node => ({tag: node.tagName, attrs: node.attrs, dataset: node.dataset, text: node._text, children: node.children.map(nodeValue)});
function extract(start, end) {
  const from = source.indexOf(start), to = source.indexOf(end, from);
  assert.ok(from >= 0 && to > from, 'Native source function available: ' + start);
  return source.slice(from, to);
}

function fixture({form = {}, facts = {}, busy = false, manager = false} = {}) {
  const doc = new Document(), calls = {deck: 0, saved: 0, committed: 0, menu: 0, scheduled: 0};
  let managerDoc = null, managerWindow = null;
  if (manager) {
    managerDoc = new Document(); managerWindow = {document: managerDoc, closed: false};
    managerDoc.body.innerHTML = '<section id="v41ContactFields"><input data-v41-contact="customer"><input data-v41-contact="coBuyer"><input data-v41-contact="email"></section>';
    const iframe = doc.createElement('iframe'); iframe.id = 'vxControllerFrame'; iframe.contentWindow = managerWindow; doc.body.append(iframe);
    for (const input of managerDoc.querySelectorAll('[data-v41-contact]')) input.value = String(form[input.dataset.v41Contact] || facts[input.dataset.v41Contact] || '');
  }
  for (const key of ['customer', 'coBuyer', 'manager', 'year', 'make', 'model']) {
    const node = doc.createElement('input'); node.id = 'fld_' + key; node.dataset.key = key;
    node.value = key === 'customer' ? '' : String(form[key] || ''); doc.body.append(node);
  }
  const frame = doc.createElement('div'); frame.id = 'liveSlideFrame'; doc.body.append(frame);
  let currentEpoch = 1, context;
  const session = {
    get epoch() {return currentEpoch;},
    mark(key, value) {context.state.form._vxManualFields = {...context.state.form._vxManualFields, [key]: value};},
    committed(token) {
      if (token.epoch !== currentEpoch) throw Object.assign(Error('Earlier screenshot ignored'), {vxStale: true});
      calls.committed++; token.imported = plain({form: context.state.form, facts: context.v34Deal.facts});
    }
  };
  context = createContext({document: doc, console, state: {form: {...form}}, v34Deal: {facts: {...facts}},
    liveState: {f: {...form}, c: {vehicle: '2024 Honda Accord', replacements: {}}, steps: [{}], index: 2, slideSize: {w: 13.333333, h: 7.5}},
    v34MenuOpen: true, v34Dirty: false, v59QC: {importBusy: busy}, v20Busy: false, v49Restoring: false, v46LiveInput: false, v38Manager: managerWindow,
    VXDealSession: session, LIVE_SVG_NS: 'http://www.w3.org/2000/svg', VX_GROUP1_APPROVED_LOGO: 'approved-logo',
    P: 'presentation', A: 'drawing', EMU: 914400,
    V41_CONTACT: [['customer', 'Buyer'], ['coBuyer', 'Co-buyer'], ['email', 'Email'], ['phone', 'Phone']],
    canonicalPerson: value => String(value || '').trim().replace(/\b\w+/g, word => word[0].toUpperCase() + word.slice(1).toLowerCase()),
    canonicalModel: value => String(value || ''), canonicalTrim: value => String(value || ''), canonicalMakeDisplay: value => String(value || ''),
    shapeName: shape => shape.name, readShape: shape => shape.text, setShape: (shape, value) => {shape.text = String(value);},
    liveSvg: (tag, attrs = {}) => {const node = doc.createElement(tag); for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value); return node;},
    liveNum: (value, fallback = 0) => Number(value) || fallback,
    liveDirect: (node, ns, key) => node?.[key] || null,
    liveFillValue: () => 'none',
    liveNativeText(svg, body, x, y, w, h, name) {
      const node = doc.createElement('text');
      for (const [key, value] of Object.entries({x, y, width: w, height: h, 'data-original-shape': name})) node.setAttribute(key, value);
      node.textContent = body.shape.text; svg.appendChild(node);
    },
    v21CatalogCategoryLabel: category => category,
    v32CoverageModel: () => ({rows: []}), vxEffectiveCoverageBasis: () => ({time: 'TODAY', miles: 'TOTAL'}),
    vxOEMMileage: () => ({valid: false, miles: 0, unlimited: false}), validateCPO: () => {},
    vx57ReadCondition: () => ({}), v33ReadCPOStatus: () => ({}), v35NormalizeVIN: value => value,
    v35VINFromText: () => '', v18CanonicalMake: value => value, v20NormalizeDate: value => value,
    v33CleanScreenshotValue: value => String(value ?? '').replace(/\b(?:Empty|None|Null|N\/?A|Not available|Not provided)\b/gi, ' ').trim(),
    v58ReadSections: lines => ({left: lines.map(row => row.text).join('\n'), mid: '', right: '', all: lines.map(row => row.text).join('\n')}),
    v34ParseDealFacts(left) {const fields = context.v20ParseOCRText(left); return {fields, facts: {...fields}};},
    v57MergeOverview: () => {}, vxVehicleDateCell: () => null, v34Num: value => value === undefined || value === '' ? null : Number(value),
    v58AnchoredValue: () => null, v55ApplyLeaseFacts: () => {}, vxReadFinanceRows: () => ({}), vxFinanceRows: () => [], vxApplyFinance: () => {},
    v50ParseDarwinHeader: () => ({}), vx57PurchasedVehicle: () => ({}), vxVehicleVINRows: () => [],
    vxVehicleRow: (lines, role) => role === 'purchased' ? {panel: lines, local: lines, value: {text: VIN}} : null,
    vxRepairScreenshotVIN: value => value,
    num: (f, key) => Number(f[key]) || 0, productKeys: [], productTermKeys: {}, productNames: {},
    flag: (f, key, fallback) => f[key] === undefined ? fallback : f[key] === 'YES', formatNum: value => String(value), remainingText: () => '',
    v41ManagerMessage: () => {}, v49ScheduleSave: () => calls.saved++,
    v46ScheduleVisibleSlides: () => calls.scheduled++,
    v41RefreshDeckInPlace: async () => {calls.deck++; return true;},
    v38RenderMenu: () => {calls.menu++; return context.v59MenuIdentity();}, v38RenderManager: () => {},
    v34SyncCoreDealData: () => {if (context.state.form.customer) context.v34Deal.facts.customer = context.state.form.customer;},
    v49Snapshot: () => plain({form: context.state.form, facts: context.v34Deal.facts}),
    $: id => doc.getElementById(id)
  });
  runInContext(`
    function v59DisplayText(v){const s=String(v??'').trim();return /^(?:unknown|empty|n\\/?a|none|null|undefined)$/i.test(s)?'':s;}
    function v59PersonDisplay(v){const s=v59DisplayText(v);return /^(?:customer|customer name|buyer|co-buyer|your customer|phone|mobile|e-mail)$/i.test(s)?'':canonicalPerson(s);}
    function v59MenuIdentity(){return {names:state.form.customer||'',vehicle:[state.form.year,state.form.make,state.form.model].filter(Boolean).join(' ')};}
    function v20ParseOCRText(){return {customer:'Alex Morg',customerPartial:'Alex Morg',stock:'SYNTHETIC-STOCK'};}
    function vxApplyVehicleRows(read,lines){const name=lines.find(row=>/^customer:/i.test(row.text))?.text.replace(/^customer:\\s*/i,'');if(name)read.facts.customer=read.fields.customer=name;}
    function v58ExtractDeal(result,words,lines){const read=v34ParseDealFacts(lines.map(row=>row.text).join('\\n'));vxApplyVehicleRows(read,lines);return read;}
    function collectForm(){for(const el of document.querySelectorAll('[data-key]'))state.form[el.dataset.key]=el.value;return {...state.form};}
    function calc(f){return {customer:f.customer,vehicle:[f.year,f.make,f.model].filter(Boolean).join(' '),replacements:{BIND_header:'',BIND_customer_line:'',BIND_welcome_customer:''}};}
    function liveDrawShape(svg,shape){const g=shape.geometry;liveNativeText(svg,shape.txBody,g.x,g.y,g.w,g.h,shape.name);}
    function v32OverviewMarkup(meta,f,c){return '<svg><image href="approved-logo"/><text x="1530" y="53">'+f.model+'</text><text x="1530" y="82" text-anchor="end">'+c.customer+'</text></svg>';}
    function v21RenderCatalogSlide(){const s=liveSvg('svg');s.appendChild(liveSvg('image',{href:VX_GROUP1_APPROVED_LOGO}));return s;}
    function v21RenderCustomProductSlide(){const s=liveSvg('svg');s.appendChild(liveSvg('image',{href:VX_GROUP1_APPROVED_LOGO}));return s;}
    function v41SetContact(key,value){v34Deal.facts[key]=value;state.form[key]=value;const field=document.getElementById('fld_'+key);if(field)field.value=value;v38RenderMenu();if(key==='customer')v41RefreshDeckInPlace();}
    function v46LiveSetInput(e){const input=e.target,key=input?.dataset?.v41Contact;if(!key||!input.closest('#v41ContactFields'))return false;v46LiveInput=true;try{v34Deal.facts[key]=input.value;state.form[key]=input.value;const field=document.getElementById('fld_'+key);if(field)field.value=input.value;v38RenderMenu();}finally{v46LiveInput=false;}v46ScheduleVisibleSlides();return true;}
  `, context);
  if (source) {
    for (const [start, end] of [
      ['function canonicalPerson(', 'function canonicalModel('],
      ['function v20CleanPerson(', '// Extract only the fields'],
      ['function vxApplyVehicleRows(', '// Sparse OCR sometimes'],
      ['function v58ExtractDeal(', 'async function v58RecheckNames('],
      ['function v59DisplayText(', 'function v59AppearanceVariant('],
      ['function collectForm(', 'function buildProduct('],
      ['function liveDrawShape(', '// V32: one consistent'],
      ['function v32OverviewMarkup(', 'function v32RenderOverview('],
      ['function v21RenderCatalogSlide(', '(function v21Wire('],
      ['function v41SetContact(', 'async function v41RefreshDeckInPlace('],
      ['function v46LiveSetInput(e)', 'const v46OriginalOpenManager']
    ]) runInContext(extract(start, end), context);
  }
  // Native session wrapper records contact authority after the live renderer.
  // The regression must exercise that real ordering, including its old value.
  runInContext(`
    const sessionLiveInput=v46LiveSetInput;
    v46LiveSetInput=function(e){const result=sessionLiveInput.apply(this,arguments),key=e.target?.dataset?.v41Contact;if(result&&key)VXDealSession.mark(key,state.form[key]);return result;};
  `, context);
  if (managerDoc) for (const type of ['input', 'change']) managerDoc.addEventListener(type, event => {if (context.v46LiveSetInput(event)) event.stopImmediatePropagation();}, true);
  const originals = Object.fromEntries(['v32OverviewMarkup', 'v21RenderCatalogSlide', 'v21RenderCustomProductSlide'].map(key => [key, context[key]]));
  runInContext(addon, context);
  return {context, calls, doc, frame, session, originals, managerDoc, api: context.VXCustomerPersonalization,
    newDeal() {currentEpoch++; context.state.form = {}; context.v34Deal.facts = {}; context.liveState.f = {}; context.liveState.c = null; context.liveState.steps = []; frame.replaceChildren(); context.v38RenderMenu();}}
}

function shape(name, text = '', x = 5.5, y = .22, w = 7.2, h = .4) {
  const value = {name, text, geometry: {x, y, w, h}, spPr: {xfrm: {off: {getAttribute: key => ({x: x * 914400, y: y * 914400})[key]}, ext: {getAttribute: key => ({cx: w * 914400, cy: h * 914400})[key]}}}};
  value.txBody = {shape: value}; return value;
}

test('a captured name survives missing make/VIN and the hidden setup collector', () => {
  const f = fixture({form: {customer: ''}, facts: {customer: 'ALEX MORGAN'}});
  assert.equal(f.context.state.form.customer, 'Alex Morgan');
  assert.equal(f.doc.getElementById('fld_customer').value, 'Alex Morgan');
  assert.equal(f.context.collectForm().customer, 'Alex Morgan');
  assert.equal(f.context.v59MenuIdentity().names, 'Alex Morgan');
  assert.equal(f.context.v49Snapshot().facts.customer, 'Alex Morgan');
});

test('commit synchronizes the native undo snapshot before import-busy clears', () => {
  const f = fixture({form: {customer: ''}, facts: {customer: 'Alex Morgan'}, busy: true});
  assert.equal(f.context.state.form.customer, '');
  const token = {epoch: 1}; f.session.committed(token);
  assert.equal(f.context.state.form.customer, 'Alex Morgan');
  assert.equal(token.imported.form.customer, 'Alex Morgan');
});

test('no VIN cannot make the next buyer inherit a prior form name or co-buyer', () => {
  const f = fixture({form: {customer: 'Prior Buyer', coBuyer: 'Prior Co-buyer'}, facts: {customer: 'Alex Morgan'}});
  assert.deepEqual(plain(f.api.identity()), {customer: 'Alex Morgan', coBuyer: '', names: 'Alex Morgan'});
  const unknown = fixture({form: {customer: 'Prior Buyer'}, facts: {stock: 'NEW-STOCK'}});
  assert.equal(unknown.api.identity().names, '');
});

test('names never cross conflicting vehicle identities, stale capture, or New deal', () => {
  const f = fixture({form: {vin: VIN, customer: 'Prior Buyer', _vxManualFields: {customer: 'Prior Buyer'}}, facts: {vin: OTHER, customer: 'Alex Morgan'}});
  assert.equal(f.api.identity().names, 'Alex Morgan');
  f.newDeal(); f.context.v34Deal.facts.customer = 'Sam Rivera';
  assert.throws(() => f.session.committed({epoch: 1}), /Earlier screenshot/);
  assert.equal(f.context.state.form.customer, ''); assert.equal(f.calls.committed, 0);
  delete f.context.v34Deal.facts.customer; f.api.synchronize();
  assert.equal(f.api.identity().names, ''); assert.equal(f.doc.getElementById('fld_customer').value, '');
});

test('manual corrections and deliberate clearing remain authoritative on the same deal', () => {
  const f = fixture({form: {vin: VIN, customer: 'Alex Morgan', _vxManualFields: {customer: 'Alex Morgan'}}, facts: {vin: VIN, customer: 'Alec Morgan'}});
  assert.equal(f.api.identity().names, 'Alex Morgan');
  f.context.v41SetContact('customer', '');
  f.context.v34Deal.facts.customer = 'Alec Morgan';
  assert.equal(f.context.collectForm().customer, '');
  assert.equal(f.api.identity().names, '');
});

test('both buyers personalize the native calculation and duplicate names appear once', () => {
  const f = fixture({facts: {customer: 'ALEX MORGAN', coBuyer: 'SAM RIVERA'}});
  const c = f.context.calc({...f.context.state.form, year: '2024', make: 'Honda', model: 'Accord'}, {presentation: true});
  assert.equal(c.customer, 'Alex Morgan & Sam Rivera');
  assert.equal(c.replacements.BIND_welcome_customer, 'Prepared for: Alex Morgan & Sam Rivera');
  assert.equal(c.replacements.BIND_customer_line, c.replacements.BIND_welcome_customer);
  assert.equal(c.replacements.BIND_header, '2024 Honda Accord • Alex Morgan & Sam Rivera');
  f.context.v41SetContact('coBuyer', 'alex morgan');
  assert.equal(f.api.identity().names, 'Alex Morgan');
});

test('placeholder names, truncated surnames and contact data never become slide identity', () => {
  const f = fixture({facts: {customer: 'ALEX MORG...', coBuyer: 'Empty', phone: '555-555-0101', email: 'private@example.test', address: 'PRIVATE STREET'}});
  assert.equal(f.api.identity().names, 'Alex');
  assert.equal(f.api.cleanName('Alex Morgan…'), 'Alex');
  assert.equal(f.api.cleanName('Morg...'), '');
  for (const value of ['Your customer', 'Customer name', 'Co-buyer', 'Phone', '555-555-0101', 'private@example.test']) assert.equal(f.api.cleanName(value), '');
  const output = JSON.stringify(f.api.identity());
  assert.doesNotMatch(output, /555|private|PRIVATE|email|address/);
});

test('native OCR retains a readable first name without inventing a truncated surname', () => {
  const f = fixture();
  const partial = f.context.v20ParseOCRText('Buyer ALEX Empty MORG...\nPhone 555-555-0101');
  assert.equal(partial.customer, 'Alex'); assert.equal(partial.customerPartial, 'Alex');
  const single = f.context.v20ParseOCRText('Buyer ALEX Empty Empty');
  assert.equal(single.customer, 'Alex');
  const complete = f.context.v20ParseOCRText('Buyer ALEX Empty MORGAN');
  assert.equal(complete.customer, 'Alex Morgan');
  const ambiguous = f.context.v20ParseOCRText('Buyer ALEX MORGAN\nBuyer SAM RIVERA');
  assert.equal(ambiguous.customer, '');
  const hidden = f.context.v20ParseOCRText('Buyer MORG...');
  assert.equal(hidden.customer, '');
  if (source) assert.equal(f.context.v20ParseOCRText('Co-buyer SAM RIVERA').customer, undefined);
});

test('the native full-screen spatial parser cannot restore an unverified truncated surname', () => {
  const f = fixture(), lines = [{text: 'Customer: ALEX MORG...', words: [], y: 20}];
  const read = f.context.v58ExtractDeal({}, [], lines, null);
  assert.equal(read.facts.customer, 'Alex'); assert.equal(read.fields.customer, 'Alex');
  const later = {facts: {}, fields: {}};
  f.context.vxApplyVehicleRows(later, [{text: 'Customer: SAM RIVE...', words: [], y: 20}]);
  assert.equal(later.facts.customer, 'Sam'); assert.equal(later.fields.customer, 'Sam');
});

test('OCR-only Empty aliases stay out of buyer/co-buyer names without changing manual names', () => {
  const f = fixture();
  for (const alias of ['Emply', 'Emptv', 'Empt)', 'Ernpty', 'EMPLY']) {
    const read = {facts: {coBuyer: alias + ' Empty Empty'}, fields: {coBuyer: alias}};
    f.context.vxApplyVehicleRows(read, []);
    assert.equal(read.facts.coBuyer, '', alias); assert.equal(read.fields.coBuyer, '', alias);
    f.context.v41SetContact('coBuyer', alias);
    assert.equal(f.context.state.form.coBuyer, f.api.cleanName(alias), 'A manager edit is not OCR evidence: ' + alias);
  }
  const buyer = f.context.v20ParseOCRText('Buyer ALEX Emply MORGAN');
  assert.equal(buyer.customer, 'Alex Morgan');
  const named = {facts: {customer: 'TEMPLE MORGAN', coBuyer: 'ALEX ERNPTYSON'}, fields: {customer: 'TEMPLE MORGAN', coBuyer: 'ALEX ERNPTYSON'}};
  f.context.vxApplyVehicleRows(named, []);
  assert.equal(named.facts.customer, 'Temple Morgan'); assert.equal(named.facts.coBuyer, 'Alex Ernptyson');
});

test('render-time name synchronization is stable across the native launch revision boundary', () => {
  const f = fixture({form: {customer: '', year: '2024', make: 'Honda', model: 'Accord'}, facts: {customer: 'ALEX MORGAN', coBuyer: 'SAM RIVERA'}});
  const copy = {...f.context.collectForm()}; f.context.calc(copy, {presentation: true});
  const revision = () => JSON.stringify([f.context.state.form, f.context.v34Deal.products || []]);
  const before = revision();
  for (let i = 0; i < 4; i++) {f.context.v38RenderMenu(); f.context.v38RenderManager(); f.context.v49Snapshot(); f.context.v59MenuIdentity(); f.api.refreshPresentation();}
  assert.equal(revision(), before);
  f.context.v41SetContact('coBuyer', 'Taylor Reed');
  assert.notEqual(revision(), before, 'A real edit during ZIP preparation must still invalidate the old deck');
});

test('PPTX welcome and repeated header bindings preserve original coordinates and unbound shapes', () => {
  const f = fixture({facts: {customer: 'Alex Morgan', coBuyer: 'Sam Rivera'}}), svg = f.context.liveSvg('svg');
  f.context.liveState.f = {};
  const untouched = shape('BIND_vehicle', '2024 Honda Accord');
  for (const name of ['BIND_welcome_customer', 'BIND_customer_line', 'BIND_header']) f.context.liveDrawShape(svg, shape(name, 'OLD BUYER'));
  f.context.liveDrawShape(svg, untouched);
  assert.equal(svg.querySelectorAll('[data-vx-customer-binding]').length, 3);
  assert.match(svg.textContent, /Prepared for: Alex Morgan & Sam Rivera/); assert.doesNotMatch(svg.textContent, /OLD BUYER/);
  assert.equal(untouched.text, '2024 Honda Accord');
  for (const node of svg.querySelectorAll('text')) {
    assert.equal(Number(node.getAttribute('x')), 5.5); assert.equal(Number(node.getAttribute('y')), .22);
    assert.equal(Number(node.getAttribute('width')), 7.2); assert.equal(Number(node.getAttribute('height')), .4);
  }
});

test('coverage overview keeps the original vehicle, logo, animation and content while adding both names', () => {
  const f = fixture({form: {year: '2024', make: 'Honda', model: 'Accord'}, facts: {customer: 'Alex Morgan', coBuyer: 'Sam Rivera'}});
  const form = {...f.context.state.form}, calc = {customer: 'ORIGINAL', selected: [], vsc: false};
  const baseline = f.originals.v32OverviewMarkup({}, form, calc);
  const personalized = f.context.v32OverviewMarkup({}, form, calc);
  const escapedNames = source ? 'Alex Morgan &amp; Sam Rivera' : 'Alex Morgan & Sam Rivera';
  assert.ok(personalized.includes(escapedNames)); assert.match(personalized, /data-vx-customer-name="overview"/);
  assert.equal(personalized.replace(' data-vx-customer-name="overview"', '').replace(escapedNames, 'ORIGINAL'), baseline);
});

test('catalog and custom fallback paths add only the name in the available header space', () => {
  const f = fixture({facts: {customer: 'Alex Morgan'}});
  for (const key of ['v21RenderCatalogSlide', 'v21RenderCustomProductSlide']) {
    const step = {products: [{name: 'Protection', category: 'other'}], product: {name: 'Protection', issuer: 'DEALER'}};
    const baseline = f.originals[key](step), personalized = f.context[key](step), marker = personalized.querySelector('[data-vx-customer-name]');
    assert.equal(personalized.querySelectorAll('[data-vx-customer-name="fallback"]').length, 1);
    assert.equal(marker.textContent, 'Prepared for: Alex Morgan');
    marker.remove(); assert.deepEqual(nodeValue(personalized), nodeValue(baseline));
  }
});

test('buyer and co-buyer edits update the visible frame without replacing artwork or restarting animation', async () => {
  const f = fixture({form: {customer: 'Alex Morgan'}, facts: {customer: 'Alex Morgan'}}), svg = f.context.liveSvg('svg');
  const artwork = f.context.liveSvg('image', {href: 'approved-logo'}); svg.appendChild(artwork);
  f.context.liveDrawShape(svg, shape('BIND_welcome_customer')); f.frame.appendChild(svg);
  f.context.v41SetContact('coBuyer', 'Sam Rivera');
  assert.match(f.frame.textContent, /Alex Morgan & Sam Rivera/);
  f.context.v41SetContact('customer', 'Taylor Reed'); await Promise.resolve();
  assert.match(f.frame.textContent, /Taylor Reed & Sam Rivera/);
  assert.equal(f.frame.firstChild, svg); assert.equal(svg.firstChild, artwork);
  assert.equal(f.context.liveState.index, 2); assert.equal(f.context.v34MenuOpen, true); assert.equal(f.calls.deck, 0);
  assert.ok(f.calls.saved >= 2);
});

test('Manager iframe input/change updates an existing manual name before native capture rendering', () => {
  const f = fixture({manager: true, form: {customer: 'Alex Morgan', coBuyer: 'Jordan Morgan', _vxManualFields: {customer: 'Alex Morgan', coBuyer: 'Jordan Morgan'}}, facts: {customer: 'Alex Morgan', coBuyer: 'Jordan Morgan'}});
  f.context.v34MenuOpen = false;
  f.context.VXPresentationLaunch = {identity: value => JSON.stringify({customer: value.customer, model: value.model})};
  f.context.liveState.vxLaunchKey = f.context.VXPresentationLaunch.identity(f.context.liveState.f);
  const svg = f.context.liveSvg('svg'), artwork = f.context.liveSvg('image', {href: 'approved-logo'});
  svg.appendChild(artwork); f.context.liveDrawShape(svg, shape('BIND_header')); f.frame.appendChild(svg);
  let rootInputs = 0; f.doc.addEventListener('input', () => rootInputs++);
  const input = f.managerDoc.querySelector('[data-v41-contact="coBuyer"]'); input.focus();
  input.value = 'Jordan R. Morgan'; input.dispatchEvent(new Event('input', {bubbles: true}));
  input.dispatchEvent(new Event('change', {bubbles: true}));
  assert.equal(rootInputs, 0, 'iframe events do not bubble into the engine document');
  assert.equal(input.value, 'Jordan R. Morgan'); assert.equal(f.managerDoc.activeElement, input);
  assert.equal(f.context.state.form.coBuyer, 'Jordan R. Morgan'); assert.equal(f.context.v34Deal.facts.coBuyer, 'Jordan R. Morgan');
  assert.equal(f.context.state.form._vxManualFields.coBuyer, 'Jordan R. Morgan'); assert.equal(f.doc.getElementById('fld_coBuyer').value, 'Jordan R. Morgan');
  assert.match(f.frame.textContent, /Alex Morgan & Jordan R\. Morgan/);
  assert.equal(f.frame.firstChild, svg); assert.equal(svg.firstChild, artwork); assert.equal(f.context.liveState.index, 2);
  assert.equal(f.calls.deck, 0); assert.equal(f.calls.scheduled, 0, 'a name edit cannot schedule a whole-deck rebuild');
  const buyer = f.managerDoc.querySelector('[data-v41-contact="customer"]'); buyer.focus(); buyer.value = 'Taylor Reed';
  buyer.dispatchEvent(new Event('input', {bubbles: true}));
  assert.match(f.frame.textContent, /Taylor Reed & Jordan R\. Morgan/); assert.equal(f.calls.scheduled, 0);
  assert.equal(f.context.liveState.vxLaunchKey, f.context.VXPresentationLaunch.identity(f.context.liveState.f));
  assert.equal(f.context.v34Dirty, false, 'name-only text updates do not dirty the deck for the next navigation');
  const email = f.managerDoc.querySelector('[data-v41-contact="email"]'); email.value = 'private@example.test';
  email.dispatchEvent(new Event('change', {bubbles: true}));
  assert.equal(f.context.state.form.email, 'private@example.test'); assert.equal(f.calls.scheduled, 1, 'other contact fields retain the native path');
  assert.doesNotMatch(f.frame.textContent, /private@example/);
  input.value = ''; input.dispatchEvent(new Event('change', {bubbles: true}));
  assert.doesNotMatch(f.frame.textContent, /Jordan/); assert.equal(f.context.state.form._vxManualFields.coBuyer, '');
  f.context.state.form.model = 'Changed vehicle'; f.api.refreshPresentation();
  assert.notEqual(f.context.liveState.vxLaunchKey, f.context.VXPresentationLaunch.identity(f.context.state.form), 'a different stale deck field remains detectable');
});

test('overview and fallback name nodes update in place, including a deliberate empty customer', () => {
  const f = fixture({facts: {customer: 'Alex Morgan'}}), svg = f.context.v21RenderCatalogSlide({products: []});
  const overview = f.context.liveSvg('text', {'data-vx-customer-name': 'overview'}); overview.textContent = 'Alex Morgan'; svg.appendChild(overview); f.frame.appendChild(svg);
  f.context.v41SetContact('customer', 'Taylor Reed');
  assert.equal(overview.textContent, 'Taylor Reed'); assert.equal(svg.querySelector('[data-vx-customer-name="fallback"]').textContent, 'Prepared for: Taylor Reed');
  f.context.v41SetContact('customer', '');
  assert.equal(overview.textContent, ''); assert.equal(svg.querySelector('[data-vx-customer-name="fallback"]').textContent, '');
});
