import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createContext, runInContext} from 'node:vm';
import {Document, Event} from './helpers/admin-dom.cjs';

const native = process.env.VINORYX_CURRENT_BUILD ? readFileSync(process.env.VINORYX_CURRENT_BUILD, 'utf8') : null;
const integration = () => readFileSync(new URL('../lib/manager-layout.js', import.meta.url), 'utf8');
const plain = value => JSON.parse(JSON.stringify(value));

function nativeManagerBody() {
  if (!native) return '<header><h1>Manager Controls</h1><div class="bar"><button id="v38ShowSlides">Launch presentation</button><button id="v38ShowMenu">Show menu</button></div></header><main><div id="v38Summary"></div><section class="panel"><div id="v38ManagerProducts"></div></section><section class="panel"><div id="v38Struct"></div></section><section class="panel"><div id="v38RestoreList"></div></section></main>';
  const start = native.indexOf('function v38ManagerHtml(){'), end = native.indexOf('function v38OpenManager(){', start);
  assert.ok(start >= 0 && end > start, 'Original Manager template is present');
  const context = createContext({});
  runInContext(native.slice(start, end), context);
  const html = context.v38ManagerHtml();
  return html.match(/<body[^>]*>([\s\S]*)<\/body>/i)[1];
}

// This is an eventful DOM fixture, not a layout engine. It starts with the
// actual native Manager template when VINORYX_CURRENT_BUILD is supplied and
// places its current extension controls in their real parent relationships.
// Pixel geometry remains a browser QA responsibility.
function fixture({recovery = true, quick = true, privateManager = true, preferences = false} = {}) {
  const calls = {native: [], renders: [], opens: [], scrolls: [], focus: [], terms: [], saves: 0};
  const observers = [], rafs = [], timers = [];
  function makeDocument() {
    const doc = new Document();
    const enhance = node => {
      const properties = new Map();
      node.style = {
        setProperty(key, value, priority = '') {properties.set(key, {value: String(value), priority});},
        getPropertyValue(key) {return properties.get(key)?.value || '';},
        getPropertyPriority(key) {return properties.get(key)?.priority || '';},
        removeProperty(key) {const old = properties.get(key)?.value || ''; properties.delete(key); return old;}
      };
      Object.defineProperties(node, {
        lastElementChild: {get: () => [...node.children].reverse().find(child => child.nodeType === 1) || null},
        childElementCount: {get: () => node.children.filter(child => child.nodeType === 1).length},
        parentNode: {get: () => node.parentElement},
        childNodes: {get: () => node.children},
      });
      node.contains = other => {for (let current = other; current; current = current.parentElement) if (current === node) return true; return false;};
      node.scrollTop = 0;
      node.scrollIntoView = options => calls.scrolls.push({node, options});
      node.scrollTo = options => {node.scrollTop = options.top; calls.scrolls.push({node, options});};
      node.getBoundingClientRect = () => ({top: node._top || 0, bottom: (node._top || 0) + (node._height || 40), left: 0, right: 1700, width: 1700, height: node._height || 40});
      const focus = node.focus.bind(node);
      node.focus = options => {focus(options); calls.focus.push({node, options});};
      const all = node.querySelectorAll.bind(node);
      const matches = node.matches.bind(node);
      node.matches = selector => {
        if (!selector.includes('>')) return matches(selector);
        return selector.split(',').some(group => {
          const parts = group.trim().split(/\s*>\s*/); let current = node;
          while (parts.length) {if (!current || !current.matches(parts.pop())) return false; current = current.parentElement;}
          return true;
        });
      };
      node.querySelectorAll = selector => {
        if (selector.startsWith(':scope > ')) return node.children.filter(child => child.matches(selector.slice(9)));
        if (selector.startsWith(':scope>')) return node.children.filter(child => child.matches(selector.slice(7)));
        return all(selector);
      };
      return node;
    };
    enhance(doc); enhance(doc.head); enhance(doc.body);
    const create = doc.createElement.bind(doc), text = doc.createTextNode.bind(doc);
    doc.createElement = tag => enhance(create(tag));
    doc.createTextNode = value => enhance(text(value));
    doc.documentElement = doc;
    doc.scrollingElement = doc;
    doc.readyState = 'complete';
    return doc;
  }
  const root = makeDocument(), doc = makeDocument();
  doc.clientHeight = 1272; doc.scrollHeight = 3200;
  doc.body.innerHTML = nativeManagerBody();
  doc.body.className = privateManager ? 'vx-private vx-deal-desk' : '';
  doc.documentElement.classList.add('vx-meeting-fixed');
  doc.body.dataset.vxCameraMode = 'single';
  doc.body.style.setProperty('--vx-meeting-width', '500px');
  doc.body.style.setProperty('--vx-meeting-height', '286px');
  const make = (parent, tag, id, html = '') => {
    const node = doc.createElement(tag); if (id) node.id = id;
    if (html) node.innerHTML = html; parent.append(node); return node;
  };
  const header = doc.querySelector('header'), main = doc.querySelector('main');
  main.classList.add('vx-commercial-layout'); main._top = 310; main._height = 800;
  main.clientHeight = 800; main.scrollHeight = 2600;
  const bar = header.querySelector('.bar');
  const top = make(header, 'div', 'vxManagerTopline'); header.prepend(top);
  const identity = make(top, 'div', 'vxDealDeskIdentity'); identity.append(header.querySelector('h1'));
  make(identity, 'div', 'vxManagerContext', 'Alex Morgan · 2027 Chevrolet Corvette');
  const location = make(top, 'div', 'vxManagerLocation');
  location.innerHTML = '<label>Store<input id="v50StoreId" value="111"></label><button id="v57StoreToggle">Stores</button><label>Region<input id="vxManagerRegion" value="Test region"></label><div class="v49-dealbar"><input id="v49DealNumber"><button id="v49SaveDeal">Save deal</button><button id="v49RecallDeal">Recall</button><details id="backups"><summary>Backups</summary><button id="exportBackup">Export</button></details></div>';
  const meeting = make(top, 'label', 'vxMeetingSetting', '<select id="vxCameraMode"><option value="single">1 person</option><option value="pair">2 people</option></select>');
  if (preferences) {
    const group = make(top, 'div', 'vxManagerPreferences'); group.append(meeting);
    make(group, 'div', 'vxWorkspaceThemeSwitch', '<button data-vx-theme-choice="light">Light</button><button data-vx-theme-choice="dark">Dark</button>');
  }
  const capture = make(bar, 'div', 'vxManagerCapture', '<button id="vxNewDeal">New deal</button><button id="vxPasteScreenshot">Import screenshot</button><button id="vxChooseScreenshot">Choose file</button><button id="vxUndoImport">Undo import</button><input type="file" id="vxManagerScreenshotFile">'); bar.prepend(capture);
  make(bar, 'button', 'vxFitCustomerWindow', 'Fit TV window');
  make(bar, 'details', 'vxManagerMore', '<summary>More</summary><div class="vx-more-items"><button id="vxCustomerScreenCommand">Open customer window</button><button id="vxOpenDealCoach">F&I Deal Coach</button></div>');
  const picture = make(header, 'div', 'vxVehiclePhotoQuick', '<span>Picture color</span><select data-vx-photo-color><option value="white">White</option></select><button data-vx-photo-add>Add model photo</button>'); bar.after(picture);
  make(header, 'div', 'vxHeaderStatus', '<div id="vxDealSessionStatus">Reading screenshot…</div><div id="v49DealStatus">Deal saved</div>');
  make(header, 'div', 'v41ManagerMessage', 'Review product pricing');
  const nav = make(header, 'div', 'vxHeaderNavigation', '<div class="v39-pad"><button id="v39First">First</button><button id="v39Prev">Prev</button><span>8 / 26</span><button id="v39Next">Next</button><button id="v39Last">Last</button><select id="v39Jump"><option value="7">Coverage</option></select></div>');
  make(header, 'div', 'vxCustomerWindowStatus', 'Presentation live');
  const payment = make(doc.body, 'div', 'v46ManagerPayments', '<div id="v46ModeButtons"><button id="monthly">Monthly</button><button id="weekly">Weekly</button><button id="biweekly">Biweekly</button><button id="otd">OTD</button></div><div id="v46CurrentAmount">$900.00</div>'); header.after(payment);
  make(payment, 'div', 'vxManagerWorkspaceToolbar', '<button id="vxWorkspaceQueue">Queue Alert</button><button id="vxWorkspaceFollowups">Follow-ups</button><a id="vxWorkspaceInvitations" href="/admin">Admin hub</a>');
  const camera = make(doc.body, 'aside', 'vxCameraSpace', '<div class="vx-meeting-tile">Camera reservation</div>'); doc.body.prepend(camera);
  const audit = make(main, 'aside', 'v52Audit', '<button class="vx-checks-toggle">Presentation checks · 1 correction</button>'); main.prepend(audit);
  const grid = doc.getElementById('v38ManagerProducts'), products = grid.closest('.panel'); products.id = 'v59MondayProducts';
  make(products, 'div', 'vxOrderToolbar', '<button id="saveOrder">Save as default order</button>');
  const row = make(grid, 'div', 'serviceContract'); row.className = 'p-row';
  row.innerHTML = '<div class="p-name"><input data-v38-edit="name" data-v38-id="service"><input class="v49-manager-benefit"></div><div class="v47-price-tax"><input type="number" data-v38-edit="price"><label><input type="checkbox" data-v38-edit="taxable">Taxable</label></div><label data-vx-tier="premium"><input type="checkbox" data-v38-edit="premium">Premium</label><label data-vx-tier="preferred"><input type="checkbox" data-v38-edit="preferred">Preferred</label><label data-vx-tier="value"><input type="checkbox" data-v38-edit="value">Value</label><div class="p-plan"><input type="checkbox" data-v38-edit="spp"></div><label class="v40-slide-toggle"><input type="checkbox" data-v40-slide="service">Slides</label><div class="vx-order-controls"><button id="productUp">Up</button><button id="productDown">Down</button></div><button class="del" id="hideProduct">Hide</button><div class="v59-vsc-fields vx-vsc-compact"><div class="v45-term-cell"><label>Months<input data-v45-term="months"></label><label>Miles<input data-v45-term="miles"></label></div><label>Deductible<input data-v59-vsc-key="plandeductible"></label><div class="vx-vsc-type"><select><option>Comprehensive</option></select></div></div>';
  if (quick) make(row.querySelector('.v59-vsc-fields'), 'div', '', '<div class="vx-vsc-main"><input data-vx-vsc-quick="years"><input data-vx-vsc-quick="miles"></div><details class="vx-vsc-advanced"><summary>Term & mileage basis</summary><select data-vx-vsc-quick="timeBasis"></select></details>').className = 'vx-vsc-quick';
  make(products, 'details', 'v59MondayRestore', '<summary>Excluded and hidden products</summary>');
  make(products, 'details', 'v59MondayAdd', '<summary>Add a missing product</summary>');
  make(products, 'details', 'v59MondayProductHelp', '<summary>Product and presentation settings reference</summary>');
  make(products, 'details', 'vxBrochureManager', '<summary>Product brochures</summary>');
  let recoveryBox = null;
  if (recovery) {
    recoveryBox = make(products, 'section', 'vxCoverageRecovery', '<h3>Restore a verified product</h3><div class="vx-recovery-item" data-vx-recovery-id="dent"><span>Dent coverage · $900</span><button data-vx-verify-recovery-price="dent">Confirm $900 price</button><select data-vx-recovery-target="dent"><option>Premium</option></select><button data-vx-recover-product="dent" disabled>Restore to menu + presentation</button><small class="vx-recovery-note">Confirm the selling price first.</small></div><div class="vx-recovery-item" data-vx-recovery-id="keys"><span>Key coverage · $600</span><button data-vx-recover-product="keys">Restore to menu + presentation</button></div>'); grid.before(recoveryBox);
  }
  const rail = make(main, 'aside', 'vxManagerDetailsColumn');
  const customer = make(rail, 'details', 'vxCustomerControls', '<summary>Customer information</summary><section class="panel"><div id="v41ContactFields"><label>Buyer<input id="buyer" data-v41-contact="customer"></label><label>Email<input id="email" data-v41-contact="email"></label></div></section>');
  make(rail, 'section', 'vxUnifiedVehicle', '<h2>Vehicle information</h2><input data-vx-vehicle-field="vin"><input data-vx-vehicle-field="year"><button id="vinRefresh">Refresh VIN lookup</button>');
  make(rail, 'details', 'vxCPOControls', '<summary>CPO quick reference</summary><input id="cpoTerm"><button id="verifyCpo">Verify CPO coverage</button>');
  const finance = make(rail, 'details', 'v59MondayFinance', '<summary>Deal structure & finance</summary>'); finance.append(doc.getElementById('v38Struct'));
  make(finance, 'details', 'v59MondayFinanceAdvanced', '<summary>Additional deal figures</summary><input id="loanTerm">');
  make(finance, 'details', 'v59MondayTax', '<summary>Product tax settings</summary><input id="taxRate">');
  make(finance, 'details', 'v59MondaySPP', '<summary>Separate payment plan</summary><input id="sppTerm">');
  const reference = make(rail, 'details', 'vxReferenceTools', '<summary>Reference & advanced tools</summary><div class="vx-reference-body"></div>');
  make(reference.querySelector('.vx-reference-body'), 'details', 'vxDealerIdentityPanel', '<summary>Dealership</summary><input id="storeSearch">');
  make(reference.querySelector('.vx-reference-body'), 'details', 'vxWarrantyReference', '<summary>Warranty reference</summary>');
  make(doc.body, 'aside', 'vxManagerWorkspace', '<iframe id="vxWorkspaceQueueFrame"></iframe>');
  const featureNodes = [...doc.querySelectorAll('input,button,select,textarea,iframe')];
  for (const node of featureNodes) node.addEventListener('click', () => calls.native.push(node));
  doc.getElementById('buyer').value = 'Unsaved customer draft'; doc.getElementById('buyer').focus();
  doc.getElementById('vxManagerMore').open = true; doc.getElementById('backups').open = true;
  doc.getElementById('vxWorkspaceQueueFrame').queueSession = {running: true};
  const MutationObserver = class {constructor(callback) {this.callback = callback; observers.push(this);} observe(target, options) {this.target = target; this.options = options;} disconnect() {this.disconnected = true;}};
  const ResizeObserver = class {observe() {} disconnect() {}};
  const winListeners = new Map();
  const win = {document: doc, closed: false, innerWidth: 1720, innerHeight: 1272, MutationObserver, ResizeObserver, Event,
    requestAnimationFrame: fn => {rafs.push(fn); return rafs.length;}, cancelAnimationFrame() {},
    setTimeout: fn => {timers.push(fn); return timers.length;}, clearTimeout() {},
    addEventListener(type, listener) {if (!winListeners.has(type)) winListeners.set(type, []); winListeners.get(type).push(listener);},
    dispatchEvent(event) {for (const listener of winListeners.get(event.type) || []) listener(event);},
    getComputedStyle: node => ({display: node.hidden ? 'none' : 'block', position: 'relative'})};
  doc.defaultView = win;
  const state = {form: {customer: 'Alex Morgan', vin: '1HGCM82633A004352', term: '60'}};
  const deal = {products: [{id: 'service', price: 4130, v40ShowSlides: true}], facts: {customer: 'Alex Morgan'}};
  const liveState = {index: 7, steps: Array.from({length: 26}, () => ({})), f: {...state.form}};
  const context = createContext({document: root, window: {document: root, addEventListener() {}}, console, Event, MutationObserver, ResizeObserver,
    v38Manager: win, state, v34Deal: deal, liveState, VXDealSession: {epoch: 1},
    requestAnimationFrame: win.requestAnimationFrame, cancelAnimationFrame: win.cancelAnimationFrame,
    setTimeout: win.setTimeout, clearTimeout: win.clearTimeout,
    v38Find(id) { return deal.products.find(product => String(product.id) === String(id)); },
    v45SetTerm(id, key, value) { calls.terms.push([id, key, value]); },
    v49ScheduleSave() { calls.saves++; },
    v38RenderManager(...args) {calls.renders.push(args); return 'native-render';},
    v38OpenManager(...args) {calls.opens.push(args); return 'native-open';},
  });
  const before = plain({state, deal, liveState});
  runInContext(integration(), context);
  const flush = () => {for (let turn = 0; turn < 20 && (rafs.length || timers.length); turn++) {for (const fn of rafs.splice(0)) fn(); for (const fn of timers.splice(0)) fn();} assert.equal(rafs.length + timers.length, 0, 'No perpetual layout timer');};
  flush();
  return {doc, root, context, api: context.VXManagerLayout, calls, featureNodes, before, state, deal, liveState,
    grid, products, main, row, header, nav, camera, recoveryBox, customer, finance, reference, flush, observers, win, winListeners};
}

test('organizing Manager retains every native control node, handler, draft and live state', () => {
  const f = fixture();
  assert.ok(f.api);
  for (const node of f.featureNodes) assert.ok(f.doc.body.contains(node), 'Native feature was retained: ' + (node.id || node.tagName));
  assert.deepEqual(plain({state: f.state, deal: f.deal, liveState: f.liveState}), f.before);
  const draft = f.doc.getElementById('buyer');
  assert.equal(draft.value, 'Unsaved customer draft'); assert.equal(f.doc.activeElement, draft);
  assert.equal(f.doc.getElementById('vxManagerMore').open, true);
  assert.equal(f.doc.getElementById('backups').open, true);
  const queue = f.doc.getElementById('vxWorkspaceQueueFrame');
  assert.deepEqual(queue.queueSession, {running: true});
  for (const id of ['vxNewDeal','vxPasteScreenshot','vxChooseScreenshot','vxUndoImport','v49SaveDeal','v49RecallDeal','exportBackup','v38ShowSlides','v38ShowMenu','vxFitCustomerWindow','v39Next','productUp','productDown','hideProduct','vxWorkspaceQueue','vxWorkspaceFollowups']) {
    const control = f.doc.getElementById(id), before = f.calls.native.length;
    control.click(); assert.equal(f.calls.native[before], control, id + ' keeps its original handler');
  }
});

test('Manager layout preserves native command ownership, store identity and picture color', () => {
  for (const preferences of [false,true]) {
    const f = fixture({preferences}), menu = f.doc.getElementById('vxManagerMore');
    const bar = f.header.querySelector('.bar'), capture = f.doc.getElementById('vxManagerCapture');
    for (const id of ['vxNewDeal','vxPasteScreenshot','vxChooseScreenshot']) assert.equal(f.doc.getElementById(id).parentElement,capture);
    for (const id of ['v38ShowSlides','v38ShowMenu','vxManagerMore']) assert.equal(f.doc.getElementById(id).parentElement,bar);
    assert.equal(f.doc.getElementById('vxUndoImport').parentElement,capture);
    assert.equal(f.doc.getElementById('vxFitCustomerWindow').parentElement,bar);
    const meeting = f.doc.getElementById('vxMeetingSetting'), mode = f.doc.getElementById('vxCameraMode');
    assert.equal(meeting.parentElement,preferences ? f.doc.getElementById('vxManagerPreferences') : f.doc.getElementById('vxManagerTopline'));
    if (preferences) assert.equal(f.doc.getElementById('vxManagerPreferences').parentElement.id,'vxManagerTopline');
    const picture = f.doc.getElementById('vxVehiclePhotoQuick'), color = picture.querySelector('select');
    assert.equal(picture.parentElement,f.header); assert.equal(picture.previousElementSibling,bar);
    assert.equal(picture.firstElementChild.textContent,'Photo selection');
    const store = f.doc.getElementById('v50StoreId'), region = f.doc.getElementById('vxManagerRegion');
    assert.equal(store.closest('#vxManagerLocation').parentElement.id,'vxManagerTopline');
    store.value='102'; region.value='McCall'; mode.value='pair'; color.value='white'; menu.open=false;
    for (let i=0;i<3;i++) { f.api.mount(); f.context.v38RenderManager(); }
    assert.equal(menu.open,false,'Routine redraw does not open More');
    assert.equal(store.value,'102'); assert.equal(region.value,'McCall'); assert.equal(mode.value,'pair'); assert.equal(color.value,'white');
    assert.equal(f.doc.getElementById('vxCameraSpace'),f.camera);
    assert.equal(f.doc.body.dataset.vxCameraMode,'single','Relocation does not change the live camera preference');
    for (const id of ['vxUndoImport','vxFitCustomerWindow','vxMeetingSetting','vxVehiclePhotoQuick']) assert.equal(f.doc.querySelectorAll('#'+id).length,1);
    assert.equal(f.doc.getElementById('vxWorkspaceQueueFrame').queueSession.running,true);
  }
});

test('Manager layout leaves focused secondary controls in place for the command bar owner', () => {
  const f=fixture(),menu=f.doc.getElementById('vxManagerMore'),undo=f.doc.getElementById('vxUndoImport');
  f.doc.getElementById('vxManagerCapture').append(undo); menu.open=false; undo.focus();
  f.api.mount();
  assert.equal(undo.parentElement,f.doc.getElementById('vxManagerCapture'));
  assert.equal(menu.open,false); assert.equal(f.doc.activeElement,undo);
  const before=f.calls.native.length; undo.click(); assert.equal(f.calls.native[before],undo);
});

test('secondary controls remain available if the native More menu is absent', () => {
  const f=fixture(),menu=f.doc.getElementById('vxManagerMore');
  const controls=['vxUndoImport','vxFitCustomerWindow','vxMeetingSetting'].map(id=>f.doc.getElementById(id));
  for (const node of controls) f.header.append(node);
  menu.remove(); f.api.mount();
  for (const node of controls) assert.equal(node.parentElement,f.header);
});

test('the hosted theme wrapper leaves header command relocation to the command bar owner', () => {
  const f=fixture(),menu=f.doc.getElementById('vxManagerMore');
  runInContext(readFileSync(new URL('../lib/workspace-theme.js',import.meta.url),'utf8'),f.context);
  const preferences=f.doc.getElementById('vxManagerPreferences'),mode=f.doc.getElementById('vxCameraMode');
  mode.value='pair';menu.open=false;
  for(let i=0;i<4;i++)f.context.v38RenderManager();
  assert.equal(preferences.parentElement.id,'vxManagerTopline');
  assert.equal(mode.parentElement.id,'vxMeetingSetting');
  assert.equal(mode.value,'pair');assert.equal(menu.open,false);
  assert.equal(f.doc.querySelectorAll('#vxManagerPreferences').length,1);
  assert.equal(f.doc.getElementById('vxVehiclePhotoQuick').parentElement,f.header);
  assert.equal(f.doc.getElementById('vxWorkspaceQueueFrame').queueSession.running,true);
});

test('compact product Details expands the retained live editor and closes it without changing deal values', () => {
  const f=fixture(),name=f.row.querySelector('[data-v38-edit="name"]'),price=f.row.querySelector('[data-v38-edit="price"]');
  const details=f.row.querySelector('.vx-product-details-button');
  assert.ok(f.doc.body.classList.contains('vx-product-lane'));
  assert.equal(details.getAttribute('aria-expanded'),'false');
  details.click();assert.equal(details.getAttribute('aria-expanded'),'true');
  assert.ok(f.row.classList.contains('vx-product-expanded'));
  assert.equal(f.row.querySelector('[data-v38-edit="name"]'),name);
  assert.equal(f.row.querySelector('[data-v38-edit="price"]'),price);
  f.context.v38RenderManager();
  assert.ok(f.row.classList.contains('vx-product-expanded'));
  details.click();assert.equal(details.getAttribute('aria-expanded'),'false');
  assert.deepEqual(plain({state:f.state,deal:f.deal,liveState:f.liveState}),f.before);
});

test('Finance stays above Vehicle and has a direct navigation action', () => {
  const f=fixture(),rail=f.doc.getElementById('vxManagerDetailsColumn'),vehicle=f.doc.getElementById('vxUnifiedVehicle');
  assert.equal(f.customer.nextElementSibling,f.finance);
  assert.equal(f.finance.nextElementSibling,vehicle);
  rail.append(f.finance);const term=f.doc.getElementById('loanTerm');term.value='78';term.focus();
  f.api.mount();
  assert.equal(f.customer.nextElementSibling,f.finance);
  assert.equal(f.finance.nextElementSibling,vehicle);
  const nav=f.doc.getElementById('vxManagerSectionNav');
  assert.deepEqual(nav.querySelectorAll('[data-vx-manager-section]').map(button=>button.textContent).slice(0,4),['Products','Finance','Customer','Vehicle']);
  assert.equal(f.doc.activeElement,term);assert.equal(term.value,'78');
  assert.deepEqual(plain({state:f.state,deal:f.deal,liveState:f.liveState}),f.before);
});

test('Finance placement runs even before products load, and preserves the live sidebar',()=>{
  const f=fixture(),rail=f.doc.getElementById('vxManagerDetailsColumn'), vehicle=f.doc.getElementById('vxUnifiedVehicle');
  f.grid.remove(); rail.append(f.finance);
  f.finance.open=true;
  const term=f.doc.getElementById('loanTerm');term.value='84';term.focus();
  f.api.mount();
  assert.ok(vehicle.previousElementSibling===f.finance);
  assert.equal(f.finance.open,true);assert.equal(term.value,'84');assert.ok(f.doc.activeElement===term);
});

test('the compact row exposes the original Slides and SPP controls after redraw',()=>{
  const f=fixture();
  const slides=f.row.querySelector('[data-v40-slide]'), spp=f.row.querySelector('[data-v38-edit="spp"]');
  assert.match(slides.closest('.vx-product-slides').textContent,/Slides/);
  assert.match(spp.closest('.vx-product-spp').textContent,/SPP/);
  assert.equal(spp.closest('label').classList.contains('vx-product-toggle-label'),true);
  let edits=0;
  spp.addEventListener('change',()=>edits++);
  slides.addEventListener('change',()=>edits++);
  f.context.v38RenderManager();
  for(const control of [slides,spp])control.dispatchEvent(new Event('change',{bubbles:true}));
  assert.equal(edits,2);
  assert.ok(f.row.querySelector('[data-v38-edit="spp"]')===spp);
  assert.ok(f.row.querySelector('[data-v40-slide]')===slides);
  const details=f.row.querySelector('.vx-product-details-button');details.click();
  assert.ok(f.row.querySelector('[data-v59-vsc-key="plandeductible"]').isConnected);
  assert.ok(!f.row.querySelector('[data-vx-contract-field="deductible"]'),'The native VSC deductible is used');
});

test('products without native inputs get guarded term and deductible editing in Details',()=>{
  const f=fixture();
  const p={id:'tire',name:'Tire & Wheel',v45TermMonths:60,vxCoverageDeductible:'50'};
  f.deal.products.push(p);
  const row=f.doc.createElement('div');row.className='p-row';
  row.innerHTML='<div class="p-name"><input data-v38-edit="name" data-v38-id="tire"></div>';
  f.grid.append(row);f.api.mount();
  row.querySelector('.vx-product-details-button').click();
  const month=row.querySelector('[data-vx-contract-field="months"]'), deductible=row.querySelector('[data-vx-contract-field="deductible"]');
  assert.equal(month.value,'60');assert.equal(deductible.value,'50');
  month.value='72';month.dispatchEvent(new Event('change',{bubbles:true}));
  assert.deepEqual(f.calls.terms,[['tire','months','72']]);
  deductible.value='0';deductible.dispatchEvent(new Event('change',{bubbles:true}));
  assert.equal(p.vxCoverageDeductible,'0');assert.equal(f.calls.saves,1);
  deductible.value='-5';deductible.dispatchEvent(new Event('change',{bubbles:true}));
  assert.equal(deductible.getAttribute('aria-invalid'),'true');assert.equal(p.vxCoverageDeductible,'0');
  const other={id:'tire',name:'Different contract',vxCoverageDeductible:'100'};
  f.context.VXDealSession.epoch++;f.deal.products[1]=other;f.api.mount();
  deductible.value='200';deductible.dispatchEvent(new Event('change',{bubbles:true}));
  assert.equal(other.vxCoverageDeductible,'100');assert.equal(p.vxCoverageDeductible,'0');
  assert.equal(row.querySelector('[data-vx-contract-field="deductible"]').value,'100');
});

test('navigation adopts late deal actions without disabling or marking them as section buttons', () => {
  const f=fixture(),dealTools=f.doc.createElement('details');
  dealTools.id='vxGoToDeal';dealTools.innerHTML='<summary>Deal actions</summary><button>Find a saved deal</button>';f.main.append(dealTools);
  const find=dealTools.querySelector('button');
  f.api.mount();f.api.jump(f.doc,'vxCustomerControls');f.api.mount();
  assert.equal(dealTools.parentElement.id,'vxManagerSectionNav');
  assert.equal(find.disabled,false);
  assert.equal(find.hasAttribute('aria-current'),false);
  assert.equal(f.doc.querySelectorAll('#vxGoToDeal').length,1);
});

test('section buttons open existing details ancestors and scroll the requested section without editing data', () => {
  const f = fixture();
  const nav = f.doc.getElementById('vxManagerSectionNav');
  assert.equal(nav.getAttribute('aria-label'), 'Jump to deal section');
  const dealership = f.doc.getElementById('vxDealerIdentityPanel');
  dealership._top = 1700;
  assert.equal(f.reference.open, false); assert.equal(dealership.open, false);
  const dealerButton = nav.querySelector('[data-vx-manager-section="vxDealerIdentityPanel"]');
  dealerButton.click();
  assert.equal(f.reference.open, true); assert.equal(dealership.open, true);
  assert.equal(f.doc.activeElement, dealership); assert.equal(dealership.getAttribute('tabindex'), '-1');
  assert.equal(f.main.scrollTop, 1342, 'Only main moves to the target below the navigation row');
  assert.equal(f.doc.scrollTop, 0); assert.equal(f.doc.body.scrollTop, 0);
  assert.equal(f.calls.scrolls.length, 0, 'No scrollIntoView ancestor scrolling');
  assert.equal(dealerButton.getAttribute('aria-current'), 'location');
  f.main.scrollTop = 0;
  f.doc.getElementById('vxUnifiedVehicle')._top = 900;
  nav.querySelector('[data-vx-manager-section="vxUnifiedVehicle"]').click();
  assert.equal(f.main.scrollTop, 542);
  assert.equal(dealerButton.hasAttribute('aria-current'), false);
  assert.deepEqual(plain({state: f.state, deal: f.deal, liveState: f.liveState}), f.before);
  assert.equal(f.calls.renders.length + f.calls.opens.length, 0, 'Navigation never launches or rebuilds Manager');
});

test('section navigation with meeting mode off scrolls only the document and preserves camera preferences', () => {
  const f = fixture(), styles = ['--vx-meeting-width','--vx-meeting-height'].map(key => f.doc.body.style.getPropertyValue(key));
  f.doc.documentElement.classList.remove('vx-meeting-fixed'); f.doc.body.dataset.vxCameraMode = 'off';
  f.camera.hidden = true; f.main.scrollTop = 185; f.doc.scrollTop = 77;
  f.customer._top = 950;
  f.api.mount(); f.api.jump(f.doc, 'vxCustomerControls');
  assert.equal(f.customer.open, true); assert.equal(f.calls.scrolls.length, 0);
  assert.equal(f.doc.body.dataset.vxCameraMode, 'off'); assert.equal(f.camera.hidden, true);
  assert.deepEqual(['--vx-meeting-width','--vx-meeting-height'].map(key => f.doc.body.style.getPropertyValue(key)), styles);
  assert.equal(f.main.scrollTop, 185); assert.equal(f.doc.scrollTop, 899);
});

test('fixed Manager repairs a displaced document without losing the workspace position or drafts', () => {
  const f = fixture();
  f.main.scrollTop = 680; f.doc.scrollTop = 244; f.doc.body.scrollTop = 244;
  f.doc.scrollLeft = 19; f.doc.body.scrollLeft = 19;
  f.api.mount();
  assert.equal(f.doc.scrollTop, 0); assert.equal(f.doc.body.scrollTop, 0);
  assert.equal(f.doc.scrollLeft, 0); assert.equal(f.doc.body.scrollLeft, 0);
  assert.equal(f.main.scrollTop, 680);
  assert.equal(f.doc.activeElement, f.doc.getElementById('buyer'));
  assert.equal(f.doc.activeElement.value, 'Unsaved customer draft');
  f.doc.scrollTop = 120;
  f.win.dispatchEvent({type: 'scroll'});
  assert.equal(f.doc.scrollTop, 0, 'A native field focus cannot leave the header displaced');
  assert.equal(f.main.scrollTop, 680);
  f.doc.documentElement.classList.remove('vx-meeting-fixed');
  f.doc.scrollTop = 120;
  f.win.dispatchEvent({type: 'scroll'});
  assert.equal(f.doc.scrollTop, 120, 'Off mode retains its normal document scroll');
  for (let i = 0; i < 4; i++) f.api.mount();
  assert.equal(f.winListeners.get('scroll').length, 1, 'No accumulating repair listeners');
});

test('CPO shortcut opens the retained CPO controls and clamps its workspace scroll', () => {
  const f = fixture(), cpo = f.doc.getElementById('vxCPOControls');
  const reference = f.doc.createElement('details');
  reference.id = 'vxCPOQuickReference';
  reference.innerHTML = '<summary>CPO quick reference</summary><p>Existing program reference</p>';
  cpo.append(reference);
  cpo._top = 5000;
  const button = f.doc.querySelector('[data-vx-manager-section="vxCPOControls"]');
  assert.equal(button.textContent, 'CPO'); assert.equal(button.disabled, false);
  button.click();
  assert.equal(cpo.open, true); assert.equal(f.doc.activeElement, cpo);
  assert.equal(reference.open, true, 'CPO navigation reveals the program reference immediately');
  assert.equal(f.main.scrollTop, 1800, 'Clamps to the actual workspace scroll range');
  assert.equal(f.doc.scrollTop, 0); assert.equal(f.calls.scrolls.length, 0);
  assert.ok(cpo.contains(f.doc.getElementById('verifyCpo')));
  assert.deepEqual(plain({state: f.state, deal: f.deal, liveState: f.liveState}), f.before);
});

test('repeated mount and native redraw keep one navigation bar and preserve open menus, recovery and focused draft', () => {
  const f = fixture(), nav = f.doc.getElementById('vxManagerSectionNav'), fold = f.doc.getElementById('vxManagerRecoveryFold');
  const style = f.doc.getElementById('vxManagerLayoutStyles'), queue = f.doc.getElementById('vxWorkspaceQueueFrame');
  fold.open = true; f.doc.getElementById('buyer').setSelectionRange(4, 10);
  const nativeArgument = {reason: 'product-changed'};
  for (let i = 0; i < 4; i++) {f.api.mount(); assert.equal(f.context.v38RenderManager(nativeArgument), 'native-render');}
  assert.equal(f.context.v38OpenManager('reopen'), 'native-open');
  runInContext(integration(), f.context);
  assert.equal(f.doc.querySelectorAll('#vxManagerSectionNav').length, 1); assert.equal(f.doc.getElementById('vxManagerSectionNav'), nav);
  assert.equal(f.doc.querySelectorAll('#vxManagerLayoutStyles').length, 1); assert.equal(f.doc.getElementById('vxManagerLayoutStyles'), style);
  assert.equal(f.doc.getElementById('vxManagerRecoveryFold'), fold); assert.equal(fold.open, true);
  assert.equal(f.doc.getElementById('vxCoverageRecovery'), f.recoveryBox);
  assert.equal(f.doc.getElementById('vxWorkspaceQueueFrame'), queue); assert.equal(queue.queueSession.running, true);
  assert.equal(f.doc.getElementById('vxManagerMore').open, true); assert.equal(f.doc.getElementById('backups').open, true);
  assert.equal(f.doc.activeElement, f.doc.getElementById('buyer'));
  assert.equal(f.doc.activeElement.value, 'Unsaved customer draft');
  assert.equal(f.doc.activeElement.selectionStart, 4); assert.equal(f.doc.activeElement.selectionEnd, 10);
  assert.equal(f.calls.renders.length, 4); for (const args of f.calls.renders) assert.equal(args[0], nativeArgument);
  assert.deepEqual(plain(f.calls.opens), [['reopen']]);
});

test('recovery disclosure keeps original confirmation and restore controls while surfacing count and price review', () => {
  const f = fixture(), fold = f.doc.getElementById('vxManagerRecoveryFold');
  assert.equal(fold.open, false); assert.equal(fold.hidden, false);
  assert.equal(f.recoveryBox.parentElement, fold);
  assert.equal(f.doc.getElementById('vxManagerRecoveryTitle').textContent, 'Restore excluded products · 2');
  assert.equal(f.doc.getElementById('vxManagerRecoveryNote').textContent, 'Confirm selling prices before restoring');
  const confirmation = f.doc.querySelector('[data-vx-verify-recovery-price="dent"]');
  const restore = f.doc.querySelector('[data-vx-recover-product="dent"]');
  assert.equal(restore.hasAttribute('disabled'), true);
  assert.match(f.recoveryBox.textContent, /Confirm the selling price first/);
  fold.open = true; confirmation.click();
  assert.equal(f.calls.native.at(-1), confirmation);
  assert.equal(f.liveState.index, 7); assert.equal(f.deal.products[0].price, 4130);
});

test('native recovery updates keep disclosure state, refresh counts, retain undo, and recover a recreated panel', () => {
  const f = fixture(), fold = f.doc.getElementById('vxManagerRecoveryFold');
  fold.open = true;
  f.recoveryBox.innerHTML = '<h3>Restore a verified product</h3><button data-vx-undo-recovery="1">Undo last restore</button>';
  f.context.v38RenderManager();
  assert.equal(fold.open, true); assert.equal(fold.hidden, false);
  assert.equal(f.doc.getElementById('vxManagerRecoveryTitle').textContent, 'Product recovery');
  assert.equal(f.doc.getElementById('vxManagerRecoveryNote').textContent, 'Undo last restore available');
  f.recoveryBox.remove(); f.context.v38RenderManager(); assert.equal(fold.hidden, true);
  const replacement = f.doc.createElement('section'); replacement.id = 'vxCoverageRecovery';
  replacement.innerHTML = '<h3>Restore a verified product</h3><div class="vx-recovery-item"><button data-vx-recover-product="new">Restore</button></div>';
  f.grid.before(replacement); f.context.v38RenderManager();
  assert.equal(f.doc.getElementById('vxManagerRecoveryFold'), fold); assert.equal(fold.hidden, false); assert.equal(fold.open, true);
  assert.equal(replacement.parentElement, fold);
  assert.equal(f.doc.getElementById('vxManagerRecoveryTitle').textContent, 'Restore excluded products · 1');
  assert.equal(f.doc.getElementById('vxManagerRecoveryNote').textContent, 'Menu and presentation options');
});

test('missing sections disable only their jump buttons and can become available on a later native redraw', () => {
  const f = fixture({recovery: false});
  const vehicle = f.doc.getElementById('vxUnifiedVehicle'); vehicle.remove();
  f.api.mount();
  const button = f.doc.querySelector('[data-vx-manager-section="vxUnifiedVehicle"]');
  assert.equal(button.disabled, true); assert.equal(f.api.jump(f.doc, 'vxUnifiedVehicle'), false);
  assert.equal(f.calls.scrolls.length, 0);
  f.doc.getElementById('vxManagerDetailsColumn').append(vehicle); f.context.v38RenderManager();
  assert.equal(button.disabled, false); button.click(); assert.equal(f.doc.activeElement, vehicle);
  assert.equal(f.calls.scrolls.length, 0);
  assert.equal(f.doc.getElementById('vxManagerRecoveryFold'), null);
});

test('private layout never mounts on a customer document or changes native fields when quick VSC is missing', () => {
  const customer = fixture({privateManager: false});
  assert.equal(customer.doc.getElementById('vxManagerSectionNav'), null);
  assert.equal(customer.doc.getElementById('vxManagerLayoutStyles'), null);
  assert.equal(customer.doc.getElementById('vxManagerRecoveryFold'), null);
  const manager = fixture({quick: false});
  assert.ok(manager.row.querySelector('[data-v45-term="months"]'));
  assert.ok(manager.row.querySelector('[data-v45-term="miles"]'));
  assert.equal(manager.row.querySelector('.vx-vsc-quick'), null);
  for (const node of manager.featureNodes) assert.ok(manager.doc.body.contains(node));
  // Assert the protection boundary, not a layout result: duplicate controls
  // are hidden only under the existing compact marker AND a quick editor.
  assert.match(manager.doc.getElementById('vxManagerLayoutStyles').textContent, /\.v59-vsc-fields\.vx-vsc-compact:has\(>\.vx-vsc-quick\)>\.v45-term-cell/);
});
