import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import { Document, Event } from './helpers/admin-dom.cjs';

const integration = readFileSync(new URL('../lib/manager-tabs.js', import.meta.url), 'utf8');
const preferenceKey = 'vinoryx.manager.openMode.v1';

function document() {
  const doc = new Document();
  doc.documentElement = doc;
  doc.readyState = 'complete';
  return doc;
}

function fixture({ preference, identity = 'synthetic-app-a', launchResult = true, navigateResult,
  launchError = null, storageBlocked = false } = {}) {
  const root = document();
  const viewer = root.createElement('main');
  viewer.id = 'liveViewer';
  viewer.hidden = true;
  root.body.append(viewer);
  const meta = root.createElement('meta');
  meta.setAttribute('name', 'vinoryx-build');
  root.head.append(meta);
  const calls = { opens: [], rootFocus: 0, managerFocus: 0, initialized: 0, renders: 0, launch: [], navigate: [], blocked: 0 };
  const stored = new Map(preference === undefined ? [] : [[preferenceKey, preference]]);
  const windows = new Map(), listeners = new Map(), intervals = new Map();
  let blockOpen = false, intervalId = 0, context;
  const win = {
    open(...args) {
      calls.opens.push(args);
      if (blockOpen) return null;
      let child = windows.get(args[1]);
      if (!child || child.closed) {
        child = { closed: false, location: { href: 'about:blank' }, document: document(),
          focus() { calls.managerFocus++; }, close() { this.closed = true; } };
        windows.set(args[1], child);
      }
      return child;
    },
    focus() { calls.rootFocus++; },
    addEventListener(type, handler) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(handler);
    },
    setInterval(handler) { const id = ++intervalId; intervals.set(id, handler); return id; },
    clearInterval(id) { intervals.delete(id); },
  };
  function initialize(child) {
    calls.initialized++;
    const doc = document();
    child.document = doc;
    doc.defaultView = child;
    doc.body.classList.add('vx-private');
    doc.body.innerHTML = '<header><span id="vxManagerBuild">old-build</span><div class="bar"><button id="v38ShowMenu">Show menu</button><details id="vxManagerMore"><div class="vx-more-items"></div></details></div></header><div id="v38Summary"></div><input id="unsaved-draft">';
    doc.getElementById('v38ShowMenu').addEventListener('click', () => { viewer.hidden = false; });
  }
  context = createContext({
    document: root, window: win, crypto: { randomUUID: () => identity },
    localStorage: {
      getItem(key) { if (storageBlocked) throw new Error('Storage disabled'); return stored.get(key) ?? null; },
      setItem(key, value) { if (storageBlocked) throw new Error('Storage disabled'); stored.set(key, value); },
    },
    initialize,
    render() { calls.renders++; return 'render-result'; },
    openBlocked() { calls.blocked++; },
    v44LaunchPresentation: async function (...args) {
      calls.launch.push({ receiver: this, args });
      if (launchError) throw launchError;
      if (launchResult !== false) viewer.hidden = false;
      return launchResult;
    },
    v41Navigate: async function (...args) {
      calls.navigate.push({ receiver: this, args });
      if (navigateResult !== false) viewer.hidden = false;
      return navigateResult;
    },
  });
  // Model the existing opener contract, including its global lexical Manager
  // reference. Initialization and deal state remain owned by this original app.
  runInContext(`
    let v38Manager = null;
    const deal = { customer: 'Synthetic Test', price: 1500, slide: 4 };
    function v38RenderManager() { return render(); }
    function v38OpenManager() {
      if (!v38Manager || v38Manager.closed) {
        v38Manager = globalThis.VXManagerTabs.openManagerSurface();
        if (!v38Manager) { openBlocked(); return false; }
        initialize(v38Manager);
      }
      v38RenderManager();
      v38Manager.focus();
      return 'open-result';
    }
  `, context);
  runInContext(integration, context);
  const run = code => runInContext(code, context);
  return { context, calls, root, viewer, stored, windows, intervals, run,
    api: context.VXManagerTabs,
    open: () => run('v38OpenManager()'),
    child: () => run('v38Manager'),
    block(value = true) { blockOpen = value; },
    fire(type) { for (const handler of listeners.get(type) || []) handler(); },
    tick() { for (const handler of [...intervals.values()]) handler(); },
    blank() { const child = run('v38Manager'); child.document = document(); return child; },
  };
}

test('Manager defaults to a normal tab, reopens the same surface, and retains the original deal', () => {
  const f = fixture();
  const deal = f.run('deal');
  assert.equal(f.open(), 'open-result');
  const manager = f.child();
  assert.equal(f.calls.opens.length, 1);
  assert.equal(f.calls.opens[0].length, 2, 'no popup sizing/features should be sent for a tab');
  assert.equal(f.api.activeMode, 'tab');
  assert.equal(f.open(), 'open-result');
  assert.equal(f.child(), manager);
  assert.equal(f.calls.opens.length, 1);
  assert.equal(f.calls.initialized, 1);
  assert.equal(f.run('deal'), deal);
  assert.equal(f.calls.managerFocus, 2);
});

test('background OCR completion does not attempt a blocked popup; the next click opens normally', () => {
  const f = fixture();
  f.run('globalThis.navigator={userActivation:{isActive:false}}');
  assert.equal(f.open(), false); assert.equal(f.calls.opens.length, 0);
  f.run('navigator.userActivation.isActive=true');
  assert.equal(f.open(), 'open-result'); assert.equal(f.calls.opens.length, 1);
  f.run('navigator.userActivation.isActive=false');
  assert.equal(f.open(), 'open-result'); assert.equal(f.calls.opens.length, 1);
});

test('remembered Window preference requests a popup and malformed preferences default to Tab', () => {
  const f = fixture({ preference: 'window' });
  f.open();
  assert.equal(f.api.activeMode, 'window');
  assert.match(f.calls.opens[0][2], /popup=yes/);
  assert.match(f.calls.opens[0][2], /width=1080/);
  const invalid = fixture({ preference: 'not-a-mode' });
  invalid.open();
  assert.equal(invalid.calls.opens[0].length, 2);
});

test('opening preference changes leave the active Manager and unsaved form drafts intact', () => {
  const f = fixture();
  f.open();
  const child = f.child(), doc = child.document;
  const draft = doc.getElementById('unsaved-draft');
  draft.value = 'Unsaved notes for this deal';
  const select = doc.getElementById('vxManagerOpenModeSelect');
  select.value = 'window';
  select.dispatchEvent(new Event('change'));
  assert.equal(f.api.preferredMode, 'window');
  assert.equal(f.stored.get(preferenceKey), 'window');
  assert.equal(f.api.activeMode, 'tab');
  assert.equal(f.child(), child);
  assert.equal(child.document, doc);
  assert.equal(draft.value, 'Unsaved notes for this deal');
  assert.equal(f.calls.initialized, 1);
  assert.match(doc.getElementById('vxManagerOpenModeHelp').textContent, /close and reopen/);
  assert.equal(f.api.setPreferredMode('invalid'), false);
  assert.equal(f.api.preferredMode, 'window');
  child.close();
  f.open();
  assert.notEqual(f.child(), child);
  assert.equal(f.api.activeMode, 'window');
  assert.equal(f.calls.opens.length, 2);
});

test('separate parent apps never reuse each other’s named Manager target', () => {
  const a = fixture({ identity: 'synthetic-parent-one' });
  const b = fixture({ identity: 'synthetic-parent-two' });
  a.open(); b.open();
  assert.notEqual(a.calls.opens[0][1], b.calls.opens[0][1]);
  assert.doesNotMatch(a.calls.opens[0][1], /Synthetic Test|1500/);
});

test('a reloaded blank Manager is rebuilt through the original initializer in the same surface', () => {
  const f = fixture();
  f.open();
  const child = f.blank(), deal = f.run('deal');
  assert.equal(f.api.recoverBlankManager(), true);
  assert.equal(f.child(), child);
  assert.equal(f.calls.initialized, 2);
  assert.equal(f.calls.opens[0][1], f.calls.opens[1][1]);
  assert.ok(child.document.getElementById('v38Summary'));
  assert.equal(f.run('deal'), deal);
  assert.equal(f.api.recoverBlankManager(), false, 'healthy manager must not rebuild');
});

test('recovering an open tab retains its actual mode even if next-open preference is Window', () => {
  const f = fixture();
  f.open();
  f.api.setPreferredMode('window');
  f.blank();
  assert.equal(f.api.recoverBlankManager(), true);
  assert.equal(f.api.activeMode, 'tab');
  assert.equal(f.api.preferredMode, 'window');
  assert.equal(f.calls.opens[1].length, 2);
});

test('blank-manager recovery waits for load and does not hijack a navigated tab', () => {
  const f = fixture();
  f.open();
  const child = f.blank();
  child.document.readyState = 'loading';
  assert.equal(f.api.recoverBlankManager(), false);
  child.document.readyState = 'complete';
  child.location.href = 'https://example.test/other';
  assert.equal(f.api.recoverBlankManager(), false);
  assert.equal(f.calls.opens.length, 1);
  child.location.href = 'about:blank';
  f.tick();
  assert.equal(f.calls.initialized, 2);
});

test('blocked opens and missing Managers remain safe; recovery retains the existing surface', () => {
  const empty = fixture();
  assert.equal(empty.api.recoverBlankManager(), false);
  empty.block();
  assert.equal(empty.open(), false);
  assert.equal(empty.child(), null);
  assert.equal(empty.api.activeMode, null);
  assert.equal(empty.calls.blocked, 1);
  assert.doesNotThrow(() => empty.fire('pagehide'));
  const active = fixture();
  active.open();
  const child = active.blank();
  active.block();
  assert.equal(active.api.recoverBlankManager(), false);
  assert.equal(active.child(), child);
  assert.equal(child.closed, false);
  active.block(false);
  assert.equal(active.api.recoverBlankManager(), true);
});

test('Customer view focuses an existing slide without relaunching or changing its position', () => {
  const f = fixture();
  f.open();
  const button = f.child().document.getElementById('vxFocusCustomerView');
  assert.equal(button.hidden, true);
  assert.equal(f.api.focusCustomer(), false);
  assert.equal(f.calls.rootFocus, 0);
  f.viewer.hidden = false;
  f.tick();
  assert.equal(button.hidden, false);
  button.click();
  assert.equal(f.calls.rootFocus, 1);
  assert.equal(f.run('deal.slide'), 4);
  assert.equal(f.calls.launch.length, 0);
  assert.equal(f.calls.navigate.length, 0);
});

test('Show menu brings the shared customer view forward in Tab mode only', () => {
  const tab = fixture();
  tab.open();
  tab.child().document.getElementById('v38ShowMenu').click();
  assert.equal(tab.viewer.hidden, false);
  assert.equal(tab.calls.rootFocus, 1);
  const popup = fixture({ preference: 'window' });
  popup.open();
  popup.child().document.getElementById('v38ShowMenu').click();
  assert.equal(popup.viewer.hidden, false);
  assert.equal(popup.calls.rootFocus, 0);
});

test('successful async launch and navigation preserve results and focus the customer tab', async () => {
  const f = fixture();
  f.open();
  assert.equal(await f.run('v44LaunchPresentation("synthetic")'), true);
  assert.equal(f.calls.launch.length, 1);
  assert.deepEqual(f.calls.launch[0].args, ['synthetic']);
  assert.equal(f.calls.rootFocus, 1);
  assert.equal(await f.run('v41Navigate("jump", 4)'), undefined);
  assert.deepEqual(f.calls.navigate[0].args, ['jump', 4]);
  assert.equal(f.calls.rootFocus, 2);
  const popup = fixture({ preference: 'window' });
  popup.open();
  await popup.run('v44LaunchPresentation()');
  assert.equal(popup.calls.rootFocus, 0);
});

test('failed or rejected launch does not switch away from Manager', async () => {
  const failed = fixture({ launchResult: false });
  failed.open();
  failed.viewer.hidden = false;
  assert.equal(await failed.run('v44LaunchPresentation()'), false);
  assert.equal(failed.calls.rootFocus, 0);
  const reason = new Error('Synthetic launch failed');
  const rejected = fixture({ launchError: reason });
  rejected.open();
  await assert.rejects(rejected.run('v44LaunchPresentation()'), error => error === reason);
  assert.equal(rejected.calls.rootFocus, 0);
});

test('parent lifecycle marks stranded controls disconnected and restores a cached parent', () => {
  const f = fixture();
  f.open();
  const doc = f.child().document;
  assert.equal(f.intervals.size, 1);
  f.fire('pagehide');
  assert.equal(doc.body.inert, true);
  assert.equal(f.intervals.size, 0);
  const notice = doc.getElementById('vxManagerDisconnected');
  assert.ok(notice);
  assert.equal(notice.getAttribute('role'), 'alert');
  assert.match(notice.textContent, /closed or reloaded/);
  f.fire('pageshow');
  assert.equal(doc.body.inert, false);
  assert.equal(doc.getElementById('vxManagerDisconnected'), null);
  assert.equal(f.intervals.size, 1);
});

test('blocked browser storage does not prevent session-only tab/window preference', () => {
  const f = fixture({ storageBlocked: true });
  assert.equal(f.api.preferredMode, 'tab');
  assert.equal(f.api.setPreferredMode('window'), true);
  f.open();
  assert.equal(f.api.activeMode, 'window');
});
