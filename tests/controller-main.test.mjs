import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import { Document, Event } from './helpers/admin-dom.cjs';

const integration = readFileSync(new URL('../lib/controller-main.js', import.meta.url), 'utf8');
const nativeSource = process.env.VINORYX_CURRENT_BUILD ? readFileSync(process.env.VINORYX_CURRENT_BUILD, 'utf8') : null;

function deferred() {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}

function fixture({ blocked = false, launchGate = null, launchAction = null, navigationResult = 'navigated', nativeLaunch = false,
  fitGate = null, fitResult = true, phone = false } = {}) {
  const calls = { nativeOpens: 0, customerOpens: [], customerFocus: 0, controllerFocus: 0,
    managerFocus: 0, initialized: 0, render: 0, launches: 0, navigations: [],
    sync: 0, scheduled: 0, standby: [], session: [], order: [], messages: [], fullscreen: 0, filePickers: 0, fits: [], imports: [] };
  const timers = new Map(), intervals = new Map(), listeners = new Map();
  let timerId = 0, epoch = 1, latest = null, context, customer = null, held = false;
  const createDocument = () => {
    const doc = new Document();
    doc.documentElement = doc;
    doc.readyState = 'loading';
    doc.style.setProperty = (key, value) => { doc.style[key] = value; };
    const create = doc.createElement.bind(doc);
    doc.createElement = tag => {
      const node = create(tag);
      const dispatch = node.dispatchEvent.bind(node);
      node.dispatchEvent = event => {
        event.target ??= node;
        for (const handler of doc.defaultView?.captureListeners?.get(event.type) || []) {
          handler(event);
          if (event.immediate || event.stopped) return !event.defaultPrevented;
        }
        dispatch(event);
        if (!event.stopped && event.bubbles !== false) {
          for (const handler of doc.defaultView?.bubbleListeners?.get(event.type) || []) {
            handler(event);
            if (event.immediate) break;
          }
        }
        return !event.defaultPrevented;
      };
      node.style.setProperty = (key, value) => { node.style[key] = value; };
      node.contains = other => { for (let n = other; n; n = n.parentElement) if (n === node) return true; return false; };
      node.cloneNode = deep => {
        const copy = doc.createElement(tag);
        copy.id = node.id; copy.className = node.className;
        Object.assign(copy.attrs, node.attrs); Object.assign(copy.dataset, node.dataset);
        for (const key of ['hidden', 'value', 'checked', 'disabled', 'title', 'type']) copy[key] = node[key];
        copy._text = node._text;
        if (deep) for (const child of node.children) copy.append(child.nodeType === 3 ? doc.createTextNode(child.textContent) : child.cloneNode(true));
        return copy;
      };
      node.getBoundingClientRect = () => ({ x: 0, y: 0, left: 0, top: 0, width: 1500, height: 900 });
      node.scrollIntoView = () => {};
      if (tag.toLowerCase() === 'iframe') {
        const managerDocument = createDocument();
        const captureListeners = new Map(), bubbleListeners = new Map();
        const managerWindow = { closed: false, document: managerDocument, captureListeners, bubbleListeners,
          location: { href: 'about:blank' }, focus() { calls.managerFocus++; },
          addEventListener(type, handler, capture) {
            const handlers = capture === true || capture?.capture ? captureListeners : bubbleListeners;
            if (!handlers.has(type)) handlers.set(type, []);
            handlers.get(type).push(handler);
          }, removeEventListener() {},
          setTimeout: queue, clearTimeout: id => timers.delete(id),
          setInterval: repeat, clearInterval: id => intervals.delete(id),
        };
        managerDocument.defaultView = managerWindow;
        node.contentWindow = managerWindow;
        node.contentDocument = managerDocument;
      }
      return node;
    };
    return doc;
  };
  function queue(fn, delay = 0) { const id = ++timerId; timers.set(id, { fn, delay }); return id; }
  function repeat(fn) { const id = ++timerId; intervals.set(id, fn); return id; }
  const doc = createDocument();
  doc.fullscreenEnabled = true;
  doc.requestFullscreen = () => { calls.fullscreen++; return Promise.resolve(); };
  doc.body.innerHTML = '<main id="formArea"><input id="snipImageFile" type="file"><button id="v41OpenManager">Manager</button></main><div id="liveViewer" hidden><div id="liveSlideFrame"></div><div id="v34Menu" hidden></div>';
  const viewer = doc.getElementById('liveViewer');
  const projection = {
    open(options = {}) {
      calls.customerOpens.push(options);
      calls.order.push('customer-open');
      if (blocked) return null;
      if (!customer || customer.closed) customer = { closed: false, document: createDocument(),
        focus() { calls.customerFocus++; }, close() { this.closed = true; } };
      if (options.preparing) held = true;
      else if (!options.preserve) held = false;
      if (options.focus) customer.focus();
      return customer;
    },
    sync() { calls.sync++; held = false; return !!customer && !customer.closed; },
    async fit() { calls.fits.push({ held, customer }); return fitGate ? await fitGate.promise : fitResult; },
    schedule() { calls.scheduled++; },
    showStandby(message) { calls.standby.push(message); held = true; },
    close() { if (customer) customer.close(); },
    get window() { return customer; },
    get isOpen() { return !!customer && !customer.closed; },
    get isEmbedded() { return phone && !!customer && !customer.closed; },
    get held() { return held; },
  };
  const session = {
    get epoch() { return epoch; },
    begin() { const token = { epoch, snapshot: {}, sequence: calls.session.length }; latest = token; calls.session.push(['begin', token]); return token; },
    assert(token) { if (token.epoch !== epoch) throw Object.assign(new Error('Stale deal'), { vxStale: true }); },
    prepare(token) { this.assert(token); token.choice = 'same'; return 'same'; },
    committed(token) { this.assert(token); calls.session.push(['committed', token]); return true; },
    failed(token, error) { calls.session.push(['failed', token, error]); },
    finish(token) { calls.session.push(['finish', token]); if (latest === token) latest = null; },
    newDeal() { epoch++; calls.session.push(['newDeal']); context.state.form = {}; context.v34Deal = { facts: {}, products: [], source: '' }; return true; },
  };
  const win = {
    document: doc, innerWidth: 1500, innerHeight: 900,
    screen: { width: 3440, height: 1440, availWidth: 3440, availHeight: 1400, availLeft: 0, availTop: 0 },
    location: { href: 'https://vinoryx.example/app', origin: 'https://vinoryx.example', pathname: '/app' },
    open() { calls.nativeOpens++; return null; },
    focus() { calls.controllerFocus++; },
    addEventListener(type, handler) { if (!listeners.has(type)) listeners.set(type, []); listeners.get(type).push(handler); },
    removeEventListener() {},
    setTimeout: queue, clearTimeout: id => timers.delete(id),
    setInterval: repeat, clearInterval: id => intervals.delete(id),
    requestAnimationFrame: fn => queue(fn), cancelAnimationFrame: id => timers.delete(id),
  };
  win.top = win; win.parent = win;
  doc.defaultView = win;
  function initialize(child) {
    calls.initialized++;
    const d = child.document;
    d.body.classList.add('vx-private');
    d.body.innerHTML = '<header><h1>VINORYX Manager</h1><span id="vxManagerBuild"></span><div class="bar"><button id="v38ShowSlides">Launch presentation</button><button id="v38ShowMenu">Show menu</button><details id="vxManagerMore"><div class="vx-more-items"><button id="vxCustomerScreenCommand">Fullscreen customer window</button></div></details><div id="vxCustomerScreenNotice" hidden></div><div id="vxManagerCapture"><button id="vxNewDeal">New deal</button><button id="vxPasteScreenshot">Import screenshot</button><button id="vxChooseScreenshot">Choose file</button><input id="vxManagerScreenshotFile" type="file"></div></div></header><main><div id="v38Summary"></div><div id="v41ManagerMessage"></div><input id="private-draft"><button id="v39Next">Next reveal</button><button id="v39Prev">Previous reveal</button><select id="v39Jump"></select></main>';
    d.getElementById('v38ShowSlides').addEventListener('click', () => context.v44LaunchPresentation());
    d.getElementById('v38ShowMenu').addEventListener('click', () => context.v34OpenMenu());
    d.getElementById('v39Next').addEventListener('click', () => context.v41Navigate('next'));
    d.getElementById('vxCustomerScreenCommand').addEventListener('click', () => doc.requestFullscreen());
    d.getElementById('vxNewDeal').addEventListener('click', () => session.newDeal());
    const fileInput = d.getElementById('vxManagerScreenshotFile');
    fileInput.addEventListener('click', () => { calls.filePickers++; calls.order.push('file-picker'); });
    d.getElementById('vxChooseScreenshot').addEventListener('click', () => fileInput.click());
    d.readyState = 'complete';
  }
  context = createContext({
    document: doc, window: win, console, Event,
    navigator: { userActivation: { isActive: true } },
    setTimeout: queue, clearTimeout: win.clearTimeout,
    setInterval: repeat, clearInterval: win.clearInterval,
    requestAnimationFrame: win.requestAnimationFrame, cancelAnimationFrame: win.cancelAnimationFrame,
    queueMicrotask: fn => queue(fn),
    MutationObserver: class { observe() {} disconnect() {} },
    ResizeObserver: class { observe() {} disconnect() {} },
    crypto: { randomUUID: () => 'synthetic-controller' },
    CSS: { escape: value => String(value) },
    localStorage: { getItem: () => null, setItem() {} },
    state: { form: { customer: 'Synthetic Customer', vin: '1HGCM82633A004352' }, zip: true },
    v34Deal: { facts: { customer: 'Synthetic Customer' }, products: [{ id: 'vsc', price: 1500 }], source: 'synthetic' },
    liveState: { steps: [{ label: 'Welcome' }, { label: 'Coverage' }], index: 0 },
    v34MenuOpen: false, v34Dirty: false, v59QC: { importBusy: false }, v20Busy: false,
    VXCustomerWindow: projection, VXDealSession: session,
    ...(phone ? {VXIPhoneApp:{shouldUseEmbeddedCustomer:()=>true}} : {}),
    initialize,
    v41ManagerMessage: message => calls.messages.push(message),
    v39UpdatePad() {},
    v44LaunchPresentation: async function (...args) {
      calls.order.push('engine-start'); calls.launches++;
      const result = launchAction ? await launchAction({attempt: calls.launches, context, session, projection, args}) : launchGate ? await launchGate.promise : true;
      if (result !== false) { viewer.hidden = false; context.liveState.index = 0; }
      calls.order.push('engine-finish');
      return result;
    },
    v41Navigate: async function (kind, index) {
      calls.navigations.push([kind, index]);
      if (context.v59QC.importBusy || context.v20Busy || navigationResult === false) return false;
      if (kind === 'next') context.liveState.index++;
      if (kind === 'jump') context.liveState.index = index;
      viewer.hidden = false;
      return navigationResult;
    },
    v34OpenMenu: function () { viewer.hidden = false; context.v34MenuOpen = true; return 'menu'; },
    v34SmartImport: async function (file) { calls.imports.push(file); calls.order.push('native-import'); },
    v41AfterImport() { calls.order.push('after-import'); },
  });
  runInContext(`
    let v38Manager = null;
    const dealIdentity = state.form;
    function v38RenderManager() { return 'rendered'; }
    function v38OpenManager() {
      if (!v38Manager || v38Manager.closed) {
        v38Manager = VXControllerMain.openManagerSurface();
        if (!v38Manager) return false;
        initialize(v38Manager);
      }
      v38RenderManager();
      v38Manager.focus();
      return 'opened';
    }
  `, context);
  if (nativeLaunch) {
    const source = nativeSource?.match(/<script id="vxPresentationLaunchIntegration">([\s\S]*?)<\/script>/)?.[1];
    assert.ok(source, 'The actual native launch module is available');
    Object.assign(context, {
      v44RefreshBusy: false, v41Moving: false, v34MenuEditing: false,
      v44ManagerStatus: (...args) => context.v41ManagerMessage(...args),
      v40SyncDeck() {}, liveOpen() { viewer.hidden = false; },
    });
    context.liveState.f = {...context.state.form};
    runInContext(source, context);
    const native = context.v44LaunchPresentation;
    context.v44LaunchPresentation = function (...args) { calls.launches++; return native.apply(this, args); };
  }
  runInContext(integration, context);
  const timerErrors = [];
  async function settle() { for (let turn = 0; turn < 12; turn++) await Promise.resolve(); }
  async function advance(rounds = 1) {
    for (let round = 0; round < rounds; round++) {
      await settle();
      const queued = [...timers.entries()].filter(([, timer]) => timer.delay <= 500);
      for (const [id, timer] of queued) {
        timers.delete(id);
        // Browser timers do not wait for an async callback before running the
        // next timer. This permits an import-completion callback to await idle.
        const pending = timer.fn();
        if (pending?.then) pending.catch(error => timerErrors.push(error));
      }
      await settle();
      if (timerErrors.length) throw timerErrors.shift();
    }
  }
  async function flush() {
    for (let pass = 0; pass < 20; pass++) {
      await Promise.resolve();
      const queued = [...timers.entries()].filter(([, timer]) => timer.delay <= 500);
      if (!queued.length) { await Promise.resolve(); if (![...timers.values()].some(timer => timer.delay <= 500)) break; }
      for (const [id, timer] of queued) { timers.delete(id); await timer.fn(); }
    }
    await Promise.resolve();
  }
  return { context, doc, calls, session, projection, timers, intervals,
    api: context.VXControllerMain,
    run: code => runInContext(code, context),
    manager: () => runInContext('v38Manager', context),
    async boot() { context.VXControllerMain.boot(); await flush(); return runInContext('v38Manager', context); },
    flush, advance, settle,
    setBlocked(value) { blocked = value; },
    changeEpoch() { epoch++; },
    fire(type) { for (const fn of listeners.get(type) || []) fn(new Event(type)); },
  };
}

const imageFile = () => ({ name: 'synthetic-deal.png', type: 'image/png', size: 12000 });
const imagePaste = file => new Event('paste', { clipboardData: { items: [{ kind: 'file', type: file.type, getAsFile: () => file }], files: [file] } });
const changedBuildMessage = 'Deal details changed while slides were being prepared. Launch again to show the current details.';
const busyBuildMessage = 'The presentation is still updating. Your current slides are unchanged.';
const busyImportMessage = 'The screenshot is still being read. Your current presentation is unchanged; launch when the import finishes.';

test('phone controller uses in-app customer guidance and never advises popup permissions for a missing phone surface',async()=>{
  const f=fixture({phone:true}),manager=await f.boot();
  assert.equal(manager.document.getElementById('vxCustomerScreenCommand').textContent,'Open customer view');
  f.api.openCustomer();assert.match(manager.document.getElementById('vxCustomerWindowStatus').textContent,/Back to Manager/);
  await f.context.v44LaunchPresentation();assert.match(manager.document.getElementById('vxCustomerWindowStatus').textContent,/Previous, Next, or Menu \/ slides/);
  f.setBlocked(true);f.api.openCustomer();
  const status=manager.document.getElementById('vxCustomerWindowStatus');assert.match(status.textContent,/Customer view could not open/);assert.doesNotMatch(status.textContent,/pop-up|Zoom|TV/);
  assert.equal(manager.document.getElementById('vxOpenCustomerRecovery').textContent,'Open customer view');
});

test('left-click Paste reads an image once and sends it through the native import without the old focus-only handler', async () => {
  const f = fixture(), manager = await f.boot(), file = imageFile(), read = deferred();
  let reads = 0, oldClicks = 0;
  manager.navigator = {clipboard: {read() { reads++; return read.promise; }}};
  const button = manager.document.getElementById('vxPasteScreenshot');
  button.addEventListener('click', () => oldClicks++);
  assert.match(button.textContent, /Paste Darwin Screenshot/);
  button.click(); button.click();
  assert.equal(reads, 1);
  assert.equal(oldClicks, 0);
  assert.equal(f.calls.customerOpens.length, 0, 'No empty customer window before image validation');
  read.resolve([{types: ['text/plain', 'image/png'], getType: async type => { assert.equal(type, 'image/png'); return file; }}]);
  await f.settle();
  assert.deepEqual(f.calls.imports, [file]);
  assert.equal(f.calls.customerOpens.length, 1);
  assert.ok(f.calls.order.indexOf('customer-open') < f.calls.order.indexOf('native-import'));
  assert.equal(button.disabled, false);
  assert.match(button.textContent, /Paste Darwin Screenshot/);
});

test('left-click Paste preserves the current presentation when permission is denied or the clipboard contains only text', async () => {
  for (const denied of [true, false]) {
    const f = fixture(), manager = await f.boot();
    await f.context.v44LaunchPresentation();
    const opens = f.calls.customerOpens.length, standby = f.calls.standby.length;
    manager.navigator = {clipboard: {async read() {
      if (denied) throw Object.assign(new Error('Denied'), {name: 'NotAllowedError'});
      return [{types: ['text/plain'], getType() { throw new Error('Must not read clipboard text'); }}];
    }}};
    manager.document.getElementById('vxPasteScreenshot').click();
    await f.settle();
    assert.equal(f.calls.imports.length, 0);
    assert.equal(f.calls.customerOpens.length, opens);
    assert.equal(f.calls.standby.length, standby);
    assert.match(manager.document.getElementById('vxCustomerWindowStatus').textContent,
      denied ? /Clipboard access was blocked/ : /No screenshot found/);
  }
});

test('a delayed click-paste cannot import the old clipboard image into a new or recalled deal', async () => {
  const f = fixture(), manager = await f.boot(), pending = deferred();
  manager.navigator = {clipboard: {read: () => pending.promise}};
  const button = manager.document.getElementById('vxPasteScreenshot');
  button.click();
  f.changeEpoch();
  pending.resolve([{types: ['image/png'], getType: async () => imageFile()}]);
  await f.settle();
  assert.equal(f.calls.imports.length, 0);
  assert.equal(f.calls.customerOpens.length, 0);
  assert.equal(button.disabled, false);
});

test('the main site boots the original Manager in an iframe without opening any customer popup', async () => {
  const f = fixture();
  const deal = f.run('dealIdentity');
  const manager = await f.boot();
  assert.ok(manager?.document.getElementById('v38Summary'));
  assert.equal(f.api.managerFrame.contentWindow, manager);
  assert.equal(f.calls.initialized, 1);
  assert.equal(f.calls.nativeOpens, 0);
  assert.equal(f.calls.customerOpens.length, 0);
  assert.equal(f.run('dealIdentity'), deal);
});

test('reopening Manager reuses its document and preserves an unsaved private edit', async () => {
  const f = fixture(), manager = await f.boot();
  manager.document.getElementById('private-draft').value = 'Private unsaved note';
  f.run('v38OpenManager()');
  assert.equal(f.manager(), manager);
  assert.equal(f.calls.initialized, 1);
  assert.equal(manager.document.getElementById('private-draft').value, 'Private unsaved note');
  assert.equal(f.calls.nativeOpens, 0);
});

test('Launch reserves the customer window before awaiting the presentation engine', async () => {
  const gate = deferred(), f = fixture({ launchGate: gate });
  await f.boot();
  const pending = f.context.v44LaunchPresentation('synthetic');
  assert.equal(f.calls.order[0], 'customer-open');
  assert.equal(f.calls.order[1], 'engine-start');
  assert.equal(f.calls.customerOpens[0].focus, false);
  assert.equal(f.calls.customerFocus, 0);
  gate.resolve(true);
  assert.equal(await pending, true);
  await f.flush();
  assert.ok(f.calls.sync > 0);
});

test('navigation updates the customer output without bringing that window in front', async () => {
  const f = fixture(); await f.boot();
  await f.context.v44LaunchPresentation(); await f.flush();
  const opens = f.calls.customerOpens.length;
  assert.equal(await f.context.v41Navigate('jump', 1), 'navigated'); await f.flush();
  assert.equal(f.context.liveState.index, 1);
  assert.equal(f.calls.customerOpens.length, opens);
  assert.equal(f.calls.customerFocus, 0);
});

test('the old customer-fullscreen command cannot fullscreen the main controller', async () => {
  const f = fixture(), manager = await f.boot();
  const command = manager.document.getElementById('vxCustomerScreenCommand');
  if (command && !command.hidden) command.click();
  await f.flush();
  assert.equal(f.calls.fullscreen, 0);
});

test('the private Fit TV window control reuses the customer window without launching or resetting slides', async () => {
  const f = fixture(), manager = await f.boot();
  await f.context.v44LaunchPresentation(); await f.flush();
  f.context.liveState.index = 1;
  const child = f.projection.window, launches = f.calls.launches;
  manager.document.getElementById('private-draft').value = 'Unsent private note';
  const button = manager.document.getElementById('vxFitCustomerWindow');
  assert.ok(button); assert.equal(button.textContent, 'Fit TV window');
  assert.equal(f.doc.getElementById('vxFitCustomerWindow'), null, 'the control belongs only to the private Manager document');
  button.click(); await f.flush();
  assert.equal(f.calls.fits.length, 1);
  assert.equal(f.projection.window, child);
  assert.equal(f.calls.launches, launches); assert.equal(f.calls.fullscreen, 0);
  assert.equal(f.context.liveState.index, 1);
  assert.equal(f.calls.customerFocus, 0);
  assert.equal(f.calls.customerOpens.at(-1).preserve, true);
  assert.equal(manager.document.getElementById('private-draft').value, 'Unsent private note');
  f.context.v38RenderManager(); f.context.v38RenderManager();
  assert.equal(manager.document.querySelectorAll('#vxFitCustomerWindow').length, 1);
});

test('Fit TV window preserves the neutral customer hold during screenshot processing', async () => {
  const f = fixture(), manager = await f.boot();
  f.api.prepareImport(imagePaste(imageFile()));
  const child = f.projection.window, synced = f.calls.sync;
  assert.equal(f.projection.held, true);
  manager.document.getElementById('vxFitCustomerWindow').click(); await f.flush();
  assert.equal(f.projection.window, child);
  assert.equal(f.calls.fits[0].held, true);
  assert.equal(f.projection.held, true);
  assert.equal(f.calls.sync, synced); assert.equal(f.calls.launches, 0);
  assert.equal(f.calls.customerOpens.at(-1).preparing, true);
  assert.equal(f.calls.customerOpens.at(-1).preserve, true);
  assert.equal(f.calls.customerFocus, 0);
});

test('Fit TV window opens the missing customer surface once and handles blocked popups', async () => {
  const f = fixture(), manager = await f.boot();
  manager.document.getElementById('vxFitCustomerWindow').click(); await f.flush();
  assert.equal(f.calls.customerOpens.length, 1);
  assert.equal(f.calls.fits.length, 1); assert.equal(f.calls.launches, 0);
  assert.equal(f.calls.customerOpens[0].preserve, true);
  assert.equal(f.calls.customerFocus, 0);

  const blocked = fixture({ blocked: true }), blockedManager = await blocked.boot();
  blockedManager.document.getElementById('vxFitCustomerWindow').click(); await blocked.flush();
  assert.equal(blocked.calls.fits.length, 0);
  assert.equal(blocked.calls.launches, 0);
  assert.match(blockedManager.document.getElementById('vxCustomerWindowStatus').textContent, /blocked/i);
});

test('a browser-refused fit is reported without claiming the customer window was fitted', async () => {
  const f = fixture({ fitResult: false }), manager = await f.boot();
  manager.document.getElementById('vxFitCustomerWindow').click(); await f.flush();
  const note = manager.document.getElementById('vxCustomerWindowStatus');
  assert.equal(note.dataset.attention, 'true');
  assert.match(note.textContent, /restore|resize|browser/i);
  assert.doesNotMatch(note.textContent, /window fitted/i);
  assert.equal(f.calls.launches, 0);
});

test('a late fit completion cannot overwrite the new deal status', async () => {
  const gate = deferred(), f = fixture({ fitGate: gate }), manager = await f.boot();
  manager.document.getElementById('vxFitCustomerWindow').click(); await f.settle();
  assert.equal(f.calls.fits.length, 1);
  f.session.newDeal(); f.api.mount();
  const note = manager.document.getElementById('vxCustomerWindowStatus');
  const currentMessage = note.textContent;
  gate.resolve(true); await f.flush();
  assert.equal(note.textContent, currentMessage);
  assert.doesNotMatch(note.textContent, /window fitted/i);
  assert.equal(f.projection.held, true);
});

test('a late fit completion cannot overwrite a newer Launch status in the same deal', async () => {
  const gate = deferred(), f = fixture({ fitGate: gate }), manager = await f.boot();
  manager.document.getElementById('vxFitCustomerWindow').click(); await f.settle();
  assert.equal(f.calls.fits.length, 1);
  const startEpoch = f.session.epoch;
  await f.context.v44LaunchPresentation(); await f.flush();
  const note = manager.document.getElementById('vxCustomerWindowStatus');
  const liveMessage = note.textContent;
  assert.match(liveMessage, /presentation live/i);
  gate.resolve(true); await f.flush();
  assert.equal(f.session.epoch, startEpoch);
  assert.equal(note.textContent, liveMessage);
  assert.equal(f.projection.held, false);
});

test('only image clipboard input reserves a customer window; normal pasted text stays private', async () => {
  const f = fixture(); await f.boot();
  const text = new Event('paste', { clipboardData: { items: [{ kind: 'string', type: 'text/plain' }], files: [] } });
  assert.equal(f.api.prepareImport(text), false);
  assert.equal(f.calls.customerOpens.length, 0);
  const event = imagePaste(imageFile());
  assert.notEqual(f.api.prepareImport(event), false);
  assert.equal(f.calls.customerOpens.length, 1);
  assert.equal(f.calls.customerOpens[0].preparing, true);
  assert.equal(f.calls.customerOpens[0].focus, false);
  assert.equal(event.defaultPrevented, undefined, 'native OCR must still receive the paste');
});

test('Ctrl+V reserves the customer window before the native Manager OCR handler consumes the paste', async () => {
  const f = fixture(), manager = await f.boot();
  let imports = 0;
  manager.document.addEventListener('paste', event => {
    imports++; f.calls.order.push('native-ocr'); event.preventDefault();
  });
  const event = imagePaste(imageFile());
  manager.document.getElementById('vxPasteScreenshot').dispatchEvent(event);
  assert.equal(imports, 1);
  assert.deepEqual(f.calls.order, ['customer-open', 'native-ocr']);
  assert.equal(event.defaultPrevented, true);
  assert.equal(f.calls.customerFocus, 0);
});

test('Show menu updates the shared output while the controller retains focus', async () => {
  const f = fixture(), manager = await f.boot();
  manager.document.getElementById('v38ShowMenu').click();
  await f.flush();
  assert.equal(f.context.v34MenuOpen, true);
  assert.equal(f.calls.customerOpens.length, 1);
  assert.equal(f.calls.customerOpens[0].focus, false);
  assert.equal(f.calls.customerFocus, 0);
  assert.ok(f.calls.sync + f.calls.scheduled > 0);
});

test('blocked native navigation during screenshot capture does not release preparing standby', async () => {
  const f = fixture(); await f.boot();
  await f.context.v44LaunchPresentation();
  f.api.prepareImport(imageFile()); f.session.begin(); f.context.v59QC.importBusy = true;
  const syncs = f.calls.sync;
  assert.equal(f.projection.held, true);
  assert.equal(await f.context.v41Navigate('next'), false);
  await f.flush();
  assert.equal(f.calls.sync, syncs);
  assert.equal(f.projection.held, true);
});

test('Open customer window keeps the old presentation hidden while an import is unfinished', async () => {
  const f = fixture(), manager = await f.boot();
  await f.context.v44LaunchPresentation();
  f.api.prepareImport(imageFile()); f.session.begin();
  const syncs = f.calls.sync;
  manager.document.getElementById('vxCustomerScreenCommand').click();
  await f.flush();
  assert.equal(f.calls.sync, syncs);
  assert.equal(f.projection.held, true);
  assert.equal(f.calls.fullscreen, 0);
});

test('opening customer output between image paste and session.begin preserves the preparing hold', async () => {
  const f = fixture(), manager = await f.boot();
  await f.context.v44LaunchPresentation();
  f.api.prepareImport(imageFile());
  const syncs = f.calls.sync;
  // Native bitmap decoding can await before the actual OCR token exists.
  manager.document.getElementById('vxCustomerScreenCommand').click();
  await f.flush();
  assert.equal(f.calls.sync, syncs);
  assert.equal(f.projection.held, true);
});

test('Show menu preserves preparing standby during an unfinished import', async () => {
  const f = fixture(), manager = await f.boot();
  await f.context.v44LaunchPresentation();
  f.api.prepareImport(imageFile()); f.session.begin();
  const syncs = f.calls.sync;
  manager.document.getElementById('v38ShowMenu').click();
  await f.flush();
  assert.equal(f.calls.sync, syncs);
  assert.equal(f.projection.held, true);
});

test('the first Choose file click reaches the native picker without attempting a customer popup', async () => {
  const f = fixture(), manager = await f.boot();
  manager.document.getElementById('vxChooseScreenshot').click();
  assert.equal(f.calls.filePickers, 1);
  assert.deepEqual(f.calls.order, ['file-picker']);
  assert.equal(f.calls.customerOpens.length, 0, 'a popup must not consume the picker activation in either event phase');
  await f.flush();
  assert.equal(f.calls.customerOpens.length, 0);
  assert.equal(f.calls.launches, 0);
  assert.equal(f.projection.isOpen, false);
});

test('an actual image file change reserves the customer window before the native OCR handler', async () => {
  const f = fixture(), manager = await f.boot();
  const input = manager.document.getElementById('vxManagerScreenshotFile');
  let imports = 0;
  input.addEventListener('change', () => { imports++; f.calls.order.push('native-file-ocr'); });
  manager.document.getElementById('vxChooseScreenshot').click();
  assert.equal(f.calls.customerOpens.length, 0);
  f.calls.order.length = 0;
  input.files = [imageFile()];
  const event = new Event('change', { bubbles: true, isTrusted: true });
  input.dispatchEvent(event);
  assert.equal(imports, 1);
  assert.deepEqual(f.calls.order, ['customer-open', 'native-file-ocr']);
  assert.equal(f.calls.customerOpens[0].preparing, true);
  assert.equal(f.calls.customerOpens[0].focus, false);
  assert.equal(event.defaultPrevented, undefined, 'the file must still reach native OCR');
  assert.equal(f.calls.launches, 0, 'the selected image must finish importing before launch');
  assert.equal(f.calls.customerFocus, 0);
});

test('canceling the file picker leaves the current presentation visible', async () => {
  const f = fixture(), manager = await f.boot();
  await f.context.v44LaunchPresentation();
  assert.equal(f.projection.held, false);
  const launches = f.calls.launches, opens = f.calls.customerOpens.length;
  manager.document.getElementById('vxChooseScreenshot').click();
  // A canceled native picker produces no file-input change event.
  await f.flush();
  assert.equal(f.calls.filePickers, 1);
  assert.equal(f.calls.customerOpens.length, opens);
  assert.equal(f.projection.held, false);
  assert.equal(f.calls.launches, launches);
  assert.equal(f.context.liveState.index, 0);
});

test('opening the file picker during capture does not release the existing preparing hold', async () => {
  const f = fixture(), manager = await f.boot();
  await f.context.v44LaunchPresentation();
  f.api.prepareImport(imageFile()); f.session.begin();
  const syncs = f.calls.sync, opens = f.calls.customerOpens.length;
  manager.document.getElementById('vxChooseScreenshot').click();
  await f.flush();
  assert.equal(f.calls.filePickers, 1);
  assert.equal(f.calls.customerOpens.length, opens);
  assert.equal(f.calls.sync, syncs);
  assert.equal(f.projection.held, true);
});

test('a committed screenshot launches once after completion and preserves the native session lifecycle', async () => {
  const f = fixture(); await f.boot();
  f.api.prepareImport(imageFile());
  const token = f.session.begin();
  f.session.committed(token); f.session.finish(token);
  await f.flush();
  assert.equal(f.calls.launches, 1);
  assert.equal(await f.api.completeImport(token), false);
  await f.flush();
  assert.equal(f.calls.launches, 1);
  assert.deepEqual(f.calls.session.map(entry => entry[0]), ['begin', 'committed', 'finish']);
});

test('a native revision rejection rebuilds once from current details without reopening or focusing customer output', async () => {
  const seen = [], f = fixture({launchAction: ({attempt, context, projection}) => {
    seen.push({held: projection.held, model: context.state.form.model});
    if (attempt === 1) {
      context.state.form.model = 'Updated model';
      context.v41ManagerMessage(changedBuildMessage, true);
      return false;
    }
    return true;
  }});
  await f.boot(); f.api.prepareImport(imageFile());
  const focus = f.calls.managerFocus, controllerFocus = f.calls.controllerFocus;
  const token = f.session.begin(); f.session.committed(token); f.session.finish(token);
  await f.flush();
  assert.equal(f.calls.launches, 2);
  assert.deepEqual(seen, [{held: true, model: undefined}, {held: true, model: 'Updated model'}]);
  assert.equal(f.calls.customerOpens.length, 1); assert.equal(f.calls.customerFocus, 0);
  assert.equal(f.calls.managerFocus, focus); assert.equal(f.calls.controllerFocus, controllerFocus);
  assert.equal(f.calls.sync, 1); assert.equal(f.projection.held, false);
  assert.equal(await f.api.completeImport(token), false);
  assert.equal(f.calls.launches, 2, 'the completed capture cannot trigger a third preparation');
});

test('two native revision rejections stop after exactly one rebuild and keep the customer on standby', async () => {
  const f = fixture({launchAction: ({context}) => {context.v41ManagerMessage(changedBuildMessage, true); return false;}});
  await f.boot();
  assert.equal(await f.context.v44LaunchPresentation(), false);
  assert.equal(f.calls.launches, 2); assert.equal(f.calls.sync, 0);
  assert.equal(f.calls.customerOpens.length, 1); assert.equal(f.calls.customerFocus, 0); assert.equal(f.projection.held, true);
  await f.flush(); assert.equal(f.calls.launches, 2);
});

test('ordinary false, errors, stale messages and unrelated busy state do not trigger a rebuild', async () => {
  for (const kind of ['false', 'error', 'old-message', 'different-message', 'busy']) {
    const f = fixture({launchAction: ({context}) => {
      if (kind === 'error') throw Error('Synthetic preparation error');
      if (kind === 'different-message') context.v41ManagerMessage(changedBuildMessage + ' Extra detail.', true);
      if (kind === 'busy') context.v59QC.importBusy = true;
      return false;
    }});
    await f.boot();
    if (kind === 'old-message') f.context.v41ManagerMessage(changedBuildMessage, true);
    assert.equal(await f.context.v44LaunchPresentation(), false, kind);
    assert.equal(f.calls.launches, 1, kind); assert.equal(f.calls.sync, 0, kind); assert.equal(f.projection.held, true, kind);
  }
});

test('a busy Launch waits for the edit refresh and then shows current slides without reopening or refocusing', async () => {
  const seen = [], f = fixture({launchAction: ({context}) => {
    if (context.v44RefreshBusy) {context.v41ManagerMessage(busyBuildMessage, true); return false;}
    seen.push(context.state.form.model); return true;
  }});
  const manager = await f.boot();
  f.context.v44RefreshBusy = true;
  const pending = f.context.v44LaunchPresentation(); await f.settle();
  const focus = f.calls.managerFocus, controllerFocus = f.calls.controllerFocus;
  await f.advance(3);
  assert.equal(f.calls.launches, 1, 'do not call the engine repeatedly while its busy flag is set');
  assert.equal(f.projection.held, true); assert.equal(f.calls.sync, 0);
  assert.match(manager.document.getElementById('vxCustomerWindowStatus').textContent, /open automatically/);
  f.context.state.form.model = 'Current model'; f.context.v44RefreshBusy = false;
  await f.advance(); assert.equal(await pending, true);
  assert.deepEqual(seen, ['Current model']); assert.equal(f.calls.launches, 2);
  assert.equal(f.calls.customerOpens.length, 1); assert.equal(f.calls.customerFocus, 0);
  assert.equal(f.calls.managerFocus, focus); assert.equal(f.calls.controllerFocus, controllerFocus);
  assert.equal(f.calls.sync, 1); assert.equal(f.projection.held, false); assert.equal(f.timers.size, 0);
});

test('the actual native busy guard resumes the same Launch request after its refresh becomes idle', {skip: !nativeSource}, async () => {
  const f = fixture({nativeLaunch: true}); await f.boot();
  f.context.v44RefreshBusy = true;
  const pending = f.context.v44LaunchPresentation(); await f.settle();
  assert.ok(f.calls.messages.includes(busyBuildMessage));
  assert.equal(f.calls.launches, 1); assert.equal(f.projection.held, true);
  f.context.v44RefreshBusy = false; await f.advance();
  assert.equal(await pending, true); assert.equal(f.calls.launches, 2);
  assert.equal(f.calls.sync, 1); assert.equal(f.projection.held, false);
  assert.equal(f.calls.customerOpens.length, 1); assert.equal(f.calls.customerFocus, 0);
});

test('a native private launch lock yields before retrying even when public busy flags are clear', async () => {
  const f = fixture({launchAction: ({attempt, context}) => {
    if (attempt === 1) {context.v41ManagerMessage(busyBuildMessage, true); return false;}
    return true;
  }});
  await f.boot(); const pending = f.context.v44LaunchPresentation(); await f.settle();
  assert.equal(f.calls.launches, 1); assert.equal(f.timers.size, 1);
  await f.advance(); assert.equal(await pending, true);
  assert.equal(f.calls.launches, 2); assert.equal(f.calls.sync, 1);
});

test('an automatic import launch waits for native quiet rebuild and still launches only once', async () => {
  const f = fixture({launchAction: ({context}) => {
    if (context.v44RefreshBusy) {context.v41ManagerMessage(busyBuildMessage, true); return false;}
    return true;
  }});
  await f.boot(); f.api.prepareImport(imageFile());
  const token = f.session.begin(); f.context.v44RefreshBusy = true;
  f.session.committed(token); f.session.finish(token); await f.advance(2);
  assert.equal(f.calls.launches, 1); assert.equal(f.calls.sync, 0);
  const focus = f.calls.managerFocus;
  f.context.v44RefreshBusy = false; await f.advance(2);
  assert.equal(f.calls.launches, 2); assert.equal(f.calls.sync, 1);
  assert.equal(f.calls.customerOpens.length, 1); assert.equal(f.calls.managerFocus, focus);
  assert.equal(await f.api.completeImport(token), false); assert.equal(f.calls.launches, 2);
});

test('both exact native busy messages are accepted, but related or stale messages do not queue', async () => {
  for (const message of [busyBuildMessage, busyImportMessage]) {
    const f = fixture({launchAction: ({attempt, context}) => {
      if (attempt === 1) {context.v41ManagerMessage(message, true); return false;}
      return true;
    }});
    await f.boot(); const pending = f.context.v44LaunchPresentation(); await f.advance();
    assert.equal(await pending, true); assert.equal(f.calls.launches, 2);
  }
  for (const stale of [false, true]) {
    const f = fixture({launchAction: ({context}) => {
      if (!stale) context.v41ManagerMessage(busyBuildMessage + ' Extra detail.', true);
      return false;
    }});
    await f.boot(); if (stale) f.context.v41ManagerMessage(busyBuildMessage, true);
    assert.equal(await f.context.v44LaunchPresentation(), false);
    assert.equal(f.calls.launches, 1); assert.equal(f.timers.size, 0);
  }
});

test('busy waits and the single revision rebuild share one request without consuming each other', async () => {
  for (const sequence of [[changedBuildMessage, busyBuildMessage], [busyBuildMessage, changedBuildMessage]]) {
    const f = fixture({launchAction: ({attempt, context}) => {
      if (sequence[attempt - 1]) {context.v41ManagerMessage(sequence[attempt - 1], true); return false;}
      return true;
    }});
    await f.boot(); const pending = f.context.v44LaunchPresentation(); await f.advance(3);
    assert.equal(await pending, true); assert.equal(f.calls.launches, 3);
    assert.equal(f.calls.customerOpens.length, 1); assert.equal(f.calls.sync, 1);
  }
  const sequence = [busyBuildMessage, changedBuildMessage, busyBuildMessage, changedBuildMessage];
  const f = fixture({launchAction: ({attempt, context}) => {
    context.v41ManagerMessage(sequence[attempt - 1], true); return false;
  }});
  await f.boot(); const pending = f.context.v44LaunchPresentation(); await f.advance(4);
  assert.equal(await pending, false); assert.equal(f.calls.launches, 4);
  assert.equal(f.calls.sync, 0); assert.equal(f.projection.held, true);
});

test('a stalled public or private native busy state exhausts a finite wait and leaves safe standby', async () => {
  for (const publicBusy of [true, false]) {
    const f = fixture({launchAction: ({context}) => {context.v41ManagerMessage(busyBuildMessage, true); return false;}});
    const manager = await f.boot(); f.context.v44RefreshBusy = publicBusy;
    const pending = f.context.v44LaunchPresentation(); await f.advance(110);
    assert.equal(await pending, false); assert.equal(f.timers.size, 0);
    assert.equal(f.calls.launches, publicBusy ? 1 : 101);
    assert.equal(f.calls.sync, 0); assert.equal(f.projection.held, true);
    assert.equal(f.calls.customerOpens.length, 1); assert.equal(f.calls.customerFocus, 0);
    assert.match(manager.document.getElementById('vxCustomerWindowStatus').textContent, /Use Launch presentation again/);
    await f.advance(5); assert.equal(f.timers.size, 0);
  }
});

test('queued Launch is canceled by a new deal, raw epoch change, new import, new image, or import failure', async () => {
  for (const cause of ['new-deal', 'epoch', 'import', 'image', 'failure']) {
    const f = fixture({launchAction: ({context}) => {context.v41ManagerMessage(busyBuildMessage, true); return false;}});
    await f.boot(); const token = f.session.begin(); f.context.v44RefreshBusy = true;
    const pending = f.context.v44LaunchPresentation(); await f.settle();
    if (cause === 'new-deal') f.session.newDeal();
    if (cause === 'epoch') f.changeEpoch();
    if (cause === 'import') f.session.begin();
    if (cause === 'image') f.api.prepareImport(imageFile());
    if (cause === 'failure') f.session.failed(token, Error('Synthetic import failure'));
    f.context.v44RefreshBusy = false; await f.advance(2);
    assert.equal(await pending, false, cause); assert.equal(f.calls.launches, 1, cause);
    assert.equal(f.calls.sync, 0, cause); assert.equal(f.timers.size, 0, cause);
  }
});

test('a newer Launch supersedes a queued request without a late standby overwriting its slides', async () => {
  const f = fixture({launchAction: ({attempt, context}) => {
    if (attempt === 1) {context.v41ManagerMessage(busyBuildMessage, true); return false;}
    return true;
  }});
  await f.boot(); const first = f.context.v44LaunchPresentation(); await f.settle();
  assert.equal(await f.context.v44LaunchPresentation(), true);
  const standby = f.calls.standby.length;
  await f.advance(); assert.equal(await first, false);
  assert.equal(f.calls.launches, 2); assert.equal(f.calls.sync, 1);
  assert.equal(f.calls.standby.length, standby); assert.equal(f.projection.held, false);
});

test('customer controls preserve the queued hold until the remembered Launch succeeds', async () => {
  const f = fixture({launchAction: ({context}) => {
    if (context.v44RefreshBusy) {context.v41ManagerMessage(busyBuildMessage, true); return false;}
    return true;
  }});
  const manager = await f.boot(); f.context.v44RefreshBusy = true;
  const pending = f.context.v44LaunchPresentation(); await f.settle();
  manager.document.getElementById('v38ShowMenu').click();
  manager.document.getElementById('vxCustomerScreenCommand').click();
  assert.equal(f.projection.held, true); assert.equal(f.calls.sync, 0);
  assert.ok(f.calls.customerOpens.every(options => options.preparing));
  f.context.v44RefreshBusy = false; await f.advance(); assert.equal(await pending, true);
  assert.equal(f.projection.held, false); assert.equal(f.calls.sync, 1);
});

test('an old rejected launch cannot blank a newer successful launch', async () => {
  const gate = deferred(), f = fixture({launchAction: ({attempt}) => attempt === 1 ? gate.promise : true});
  await f.boot(); const first = f.context.v44LaunchPresentation();
  assert.equal(await f.context.v44LaunchPresentation(), true);
  const standby = f.calls.standby.length;
  gate.reject(Error('Late old failure')); assert.equal(await first, false);
  assert.equal(f.calls.standby.length, standby); assert.equal(f.projection.held, false); assert.equal(f.calls.sync, 1);
});

test('a user can still launch manually after a failed import has settled', async () => {
  const f = fixture(); await f.boot();
  const token = f.session.begin(); f.session.failed(token, Error('Synthetic unreadable image')); f.session.finish(token);
  await f.flush(); assert.equal(f.calls.launches, 0);
  assert.equal(await f.context.v44LaunchPresentation(), true); assert.equal(f.calls.sync, 1);
});

test('a native revision rejection cannot retry after New deal or an unobserved epoch change', async () => {
  for (const observed of [true, false]) {
    const gate = deferred(), f = fixture({launchAction: async ({context}) => {
      context.v41ManagerMessage(changedBuildMessage, true);
      await gate.promise; return false;
    }});
    await f.boot(); const pending = f.context.v44LaunchPresentation();
    if (observed) f.session.newDeal(); else f.changeEpoch();
    gate.resolve();
    assert.equal(await pending, false); assert.equal(f.calls.launches, 1); assert.equal(f.calls.sync, 0);
  }
});

test('a superseding capture prevents the earlier rejected launch from rebuilding in the same epoch', async () => {
  let replacement;
  const f = fixture({launchAction: ({attempt, context, session}) => {
    if (attempt === 1) {
      context.v41ManagerMessage(changedBuildMessage, true);
      replacement = session.begin();
      return false;
    }
    return true;
  }});
  await f.boot(); f.api.prepareImport(imageFile());
  const original = f.session.begin(); f.session.committed(original); f.session.finish(original); await f.flush();
  assert.equal(f.calls.launches, 1); assert.equal(f.calls.sync, 0); assert.equal(f.projection.held, true);
  f.session.committed(replacement); f.session.finish(replacement); await f.flush();
  assert.equal(f.calls.launches, 2); assert.equal(f.calls.sync, 1);
});

test('a newer launch generation prevents the earlier rejected launch from rebuilding', async () => {
  const gate = deferred(), f = fixture({launchAction: async ({attempt, context}) => {
    if (attempt === 1) {await gate.promise; context.v41ManagerMessage(changedBuildMessage, true);}
    return false;
  }});
  await f.boot(); const first = f.context.v44LaunchPresentation();
  assert.equal(await f.context.v44LaunchPresentation(), false);
  gate.resolve(); assert.equal(await first, false);
  assert.equal(f.calls.launches, 2); assert.equal(f.calls.sync, 0);
});

test('a rebuilt deck cannot publish after New deal starts during its second preparation', async () => {
  const started = deferred(), gate = deferred(), f = fixture({launchAction: async ({attempt, context}) => {
    if (attempt === 1) {context.v41ManagerMessage(changedBuildMessage, true); return false;}
    started.resolve(); await gate.promise; return true;
  }});
  await f.boot(); const pending = f.context.v44LaunchPresentation();
  await started.promise; f.session.newDeal(); gate.resolve();
  assert.equal(await pending, false);
  assert.equal(f.calls.launches, 2); assert.equal(f.calls.sync, 0); assert.equal(f.projection.held, true);
});

test('failed and uncommitted captures never automatically launch stale customer content', async () => {
  const f = fixture(); await f.boot();
  f.api.prepareImport(imageFile());
  const failed = f.session.begin();
  f.session.failed(failed, new Error('Unreadable screenshot')); f.session.finish(failed);
  await f.flush();
  assert.equal(f.calls.launches, 0);
  const uncommitted = f.session.begin(); f.session.finish(uncommitted);
  assert.equal(await f.api.completeImport(uncommitted), false);
  await f.flush();
  assert.equal(f.calls.launches, 0);
});

test('a completion from an older deal cannot launch over a newer deal', async () => {
  const f = fixture(); await f.boot();
  f.api.prepareImport(imageFile());
  const token = f.session.begin(); f.session.committed(token);
  f.changeEpoch(); f.session.finish(token);
  await f.flush();
  assert.equal(f.calls.launches, 0);
  assert.equal(await f.api.completeImport(token), false);
});

test('a later import supersedes an earlier completion even within the same deal epoch', async () => {
  const f = fixture(); await f.boot();
  f.api.prepareImport(imageFile());
  const first = f.session.begin(); f.session.committed(first);
  f.api.prepareImport(imageFile());
  const second = f.session.begin(); f.session.committed(second);
  f.session.finish(first); await f.flush();
  assert.equal(f.calls.launches, 0);
  f.session.finish(second); await f.flush();
  assert.equal(f.calls.launches, 1);
});

test('a blocked customer popup leaves the Manager and screenshot workflow usable', async () => {
  const f = fixture({ blocked: true }); const manager = await f.boot();
  f.api.prepareImport(imageFile());
  const token = f.session.begin(); f.session.committed(token); f.session.finish(token);
  await f.flush();
  assert.equal(f.manager(), manager);
  assert.ok(manager.document.getElementById('v38Summary'));
  assert.equal(f.calls.session.filter(entry => entry[0] === 'committed').length, 1);
  f.setBlocked(false);
  assert.ok(f.api.openCustomer());
  assert.equal(f.projection.isOpen, true);
  assert.equal(f.calls.customerFocus, 0);
});

test('starting a new deal neutralizes the existing customer output without destroying Manager', async () => {
  const f = fixture(); const manager = await f.boot();
  await f.context.v44LaunchPresentation(); await f.flush();
  const before = f.calls.standby.length;
  f.session.newDeal(); f.run('v38RenderManager()'); await f.flush();
  assert.equal(f.manager(), manager);
  assert.ok(f.calls.standby.length > before || !f.projection.isOpen);
});

test('an in-flight launch cannot publish a completed deck after a new deal starts', async () => {
  const gate = deferred(), f = fixture({ launchGate: gate });
  await f.boot();
  const pending = f.context.v44LaunchPresentation();
  const syncs = f.calls.sync;
  f.session.newDeal(); f.run('v38RenderManager()');
  gate.resolve(true);
  assert.equal(await pending, false);
  await f.flush();
  assert.equal(f.calls.sync, syncs);
  assert.ok(f.calls.standby.length > 0);
});

test('the visible Ctrl+V chip remains a stable click target across ordinary Manager redraws', async () => {
  const f = fixture(), manager = await f.boot();
  const button = manager.document.getElementById('vxPasteScreenshot'), chip = button.querySelector('kbd');
  assert.ok(chip);
  f.api.mount();
  assert.ok(button.querySelector('kbd') === chip, 'a redraw must not detach the pointer target before click');
  manager.navigator = {clipboard: {read: async () => [{types: ['image/png'], getType: async () => imageFile()}]}};
  chip.dispatchEvent(new Event('click', {bubbles: true}));
  await f.settle();
  assert.equal(f.calls.imports.length, 1);
});
