import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../public/invitations.js', import.meta.url), 'utf8');
const key = 'vinoryx.pending-invitation.v1';
const token = 'a'.repeat(64), replacement = 'b'.repeat(64), now = 1800000000000, lifetime = 30 * 60000;
const tests = [], test = (name, run) => tests.push({ name, run });
let fixtureEntropy = 0;
function element(properties = {}) {
  const handlers = new Map(), attrs = {};
  return { hidden: false, value: '', textContent: '', disabled: false, children: [], handlers,
    addEventListener(type, handler) { if (!handlers.has(type)) handlers.set(type, []); handlers.get(type).push(handler); },
    async emit(type, initial = {}) {
      const event = { defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, ...initial };
      for (const handler of handlers.get(type) || []) await handler(event);
      return event;
    },
    appendChild(node) { this.children.push(node); return node; },
    setAttribute(name, value) { attrs[name] = String(value); }, getAttribute(name) { return attrs[name] ?? null; },
    querySelector(selector) {
      return this.children.find(node => selector === 'button[type="submit"]' ? node.type === 'submit' : selector === 'input[name="receipt"]' && node.name === 'receipt') || null;
    },
    focus() { this.focused = true; }, select() { this.selected = true; }, ...properties };
}
function run({ hash = '', signedIn = false, storage = new Map(), storageBlocked = false, copy = false,
  clipboardFails = false, clipboardMissing = false, entry = true, ackReceipt = null, clock = now } = {}) {
  const nodes = new Map(), created = [], writes = [], navigation = [], timers = new Map();
  let submissions = 0, networkCalls = 0, serial = 0;
  const window = element();
  if (entry) nodes.set('#invite-entry', element());
  if (signedIn) {
    const button = element({ type: 'submit', textContent: 'Activate membership' });
    const form = element({ hidden: true, submit() { submissions++; } }); form.appendChild(button);
    nodes.set('#redeem-invite', form); nodes.set('#invite-token', element()); nodes.set('#missing-invite', element()); nodes.set('submit-button', button);
  }
  if (ackReceipt !== null) {
    const marker = element(); marker.setAttribute('data-invitation-receipt', ackReceipt); nodes.set('#invitation-activated', marker);
  }
  if (copy) { nodes.set('#copy-invite', element({ hidden: true })); nodes.set('#invite-url', element({ value: 'https://vinoryx.example.test/invite#' + token })); nodes.set('#copy-status', element()); }
  const location = { hash, pathname: '/invite' };
  const find = selector => nodes.get(selector) || created.find(node => '#' + node.id === selector) || null;
  const context = {
    document: { querySelector: find, createElement: tag => { const node = element({ tagName: tag.toUpperCase() }); created.push(node); return node; } }, location, window,
    history: { replaceState(_state, _title, path) { navigation.push(path); location.hash = ''; } },
    sessionStorage: {
      setItem(k, v) { if (storageBlocked) throw new Error('Blocked storage'); storage.set(k, v); },
      getItem(k) { if (storageBlocked) throw new Error('Blocked storage'); return storage.get(k) || null; },
      removeItem(k) { if (storageBlocked) throw new Error('Blocked storage'); storage.delete(k); },
    },
    Date: class extends Date { static now() { return clock; } },
    navigator: { clipboard: clipboardMissing ? undefined : { async writeText(value) { if (clipboardFails) throw new Error('Clipboard blocked'); writes.push(value); } } },
    crypto: { getRandomValues(bytes) { bytes.fill(++fixtureEntropy); return bytes; } },
    setTimeout(callback, delay = 0) { const id = ++serial; timers.set(id, { callback, due: clock + delay }); return id; },
    clearTimeout(id) { timers.delete(id); },
    fetch() { networkCalls++; throw new Error('Unexpected network request'); },
  };
  vm.runInNewContext(source, context, { filename: 'invitations.js' });
  function advance(ms = 0) {
    clock += ms;
    for (;;) { const next = [...timers].find(([, task]) => task.due <= clock); if (!next) break; timers.delete(next[0]); next[1].callback(); }
  }
  return { nodes, find, window, storage, location, writes, navigation, timers, advance,
    saved: () => JSON.parse(storage.get(key) || 'null'),
    get submissions() { return submissions; }, get networkCalls() { return networkCalls; } };
}

test('guest fragment survives sign-in without entering return URLs or requests', () => {
  const storage = new Map(), guest = run({ hash: '#' + token, storage });
  assert.equal(guest.saved().token, token); assert.equal(guest.saved().expires, now + lifetime);
  assert.equal(guest.location.hash, ''); assert.deepEqual(guest.navigation, ['/invite']);
  const signed = run({ signedIn: true, storage });
  assert.equal(signed.find('#invite-token').value, token); assert.equal(signed.find('#redeem-invite').hidden, false);
  assert.equal(signed.find('#missing-invite').hidden, true); assert.equal(signed.submissions, 0); assert.equal(signed.networkCalls, 0);
});
test('submit retains recovery token and records a non-secret receipt before button disable', async () => {
  const flow = run({ signedIn: true, hash: '#' + token });
  const event = await flow.find('#redeem-invite').emit('submit');
  assert.equal(event.defaultPrevented, false); assert.equal(flow.find('submit-button').disabled, false);
  assert.equal(flow.saved().token, token); assert.equal(flow.saved().expires, now + lifetime);
  assert.match(flow.saved().receipt, /^[a-f0-9]{32}$/);
  assert.equal(flow.find('#redeem-invite').querySelector('input[name="receipt"]').value, flow.saved().receipt);
  assert.equal(flow.find('#invite-token').value, token);
  flow.advance(); assert.equal(flow.find('submit-button').disabled, true); assert.equal(flow.find('submit-button').textContent, 'Activating…');
  assert.equal((await flow.find('#redeem-invite').emit('submit')).defaultPrevented, true, 'duplicate in-flight submit is prevented');
  assert.equal(flow.networkCalls, 0, 'script preserves native form submission');
});
test('cancelled submission does not strand a disabled button or consume the token', async () => {
  const before = run({ signedIn: true, hash: '#' + token });
  await before.find('#redeem-invite').emit('submit', { defaultPrevented: true }); before.advance();
  assert.equal(before.find('submit-button').disabled, false); assert.equal(before.saved().receipt, undefined);
  const later = run({ signedIn: true, hash: '#' + token });
  later.find('#redeem-invite').addEventListener('submit', event => event.preventDefault());
  const event = await later.find('#redeem-invite').emit('submit'); later.advance();
  assert.equal(event.defaultPrevented, true); assert.equal(later.find('submit-button').disabled, false);
  assert.equal(later.find('submit-button').textContent, 'Activate membership'); assert.equal(later.saved().token, token);
  assert.equal(later.saved().receipt, undefined); assert.equal(later.saved().expires, now + lifetime);
});
test('interrupted navigation permits retry; delayed success for the same token remains recognizable', async () => {
  const flow = run({ signedIn: true, hash: '#' + token });
  await flow.find('#redeem-invite').emit('submit'); flow.advance(); const first = flow.saved().receipt;
  flow.advance(15000); assert.equal(flow.find('submit-button').disabled, false); assert.match(flow.find('#activation-status').textContent, /try again/i);
  await flow.find('#redeem-invite').emit('submit'); flow.advance();
  assert.notEqual(flow.saved().receipt, first); assert.ok(flow.saved().receipts.includes(first));
  assert.equal(flow.saved().expires, now + lifetime, 'retry does not extend recovery lifetime');
  run({ entry: false, ackReceipt: first, storage: flow.storage, clock: now + 15000 });
  assert.equal(flow.storage.has(key), false, 'late positive acknowledgement clears the same pending token');
});
test('transient server error can return to /invite and recover without original fragment', async () => {
  const first = run({ signedIn: true, hash: '#' + token });
  await first.find('#redeem-invite').emit('submit'); first.advance(); await first.window.emit('pagehide');
  assert.equal(first.timers.size, 0);
  // Models returning through the server error page's /invite retry link. No
  // server response is presumed successful by this client-only script.
  const retry = run({ signedIn: true, storage: first.storage });
  assert.equal(retry.find('#redeem-invite').hidden, false); assert.equal(retry.find('#invite-token').value, token);
  assert.equal(retry.find('submit-button').disabled, false); assert.equal(retry.saved().expires, now + lifetime);
});
test('Back/pageshow re-enables the form and uses the latest invitation instead of stale hidden data', async () => {
  const old = run({ signedIn: true, hash: '#' + token });
  await old.find('#redeem-invite').emit('submit'); old.advance();
  run({ signedIn: true, hash: '#' + replacement, storage: old.storage });
  await old.window.emit('pageshow', { persisted: true });
  assert.equal(old.find('submit-button').disabled, false); assert.equal(old.find('#invite-token').value, replacement);
  assert.equal(old.find('#redeem-invite').querySelector('input[name="receipt"]').value, '');
});
test('only matching positive acknowledgement clears recovery; Back cannot resurrect a cleared token', async () => {
  const flow = run({ signedIn: true, hash: '#' + token });
  await flow.find('#redeem-invite').emit('submit'); flow.advance(); const receipt = flow.saved().receipt;
  run({ entry: false, ackReceipt: 'f'.repeat(32), storage: flow.storage }); assert.ok(flow.storage.has(key));
  run({ entry: false, ackReceipt: '', storage: flow.storage }); assert.ok(flow.storage.has(key));
  run({ entry: false, ackReceipt: receipt, storage: flow.storage }); assert.equal(flow.storage.has(key), false);
  await flow.window.emit('pageshow', { persisted: true });
  assert.equal(flow.find('#redeem-invite').hidden, true); assert.equal(flow.find('#invite-token').value, '');
  assert.equal(flow.find('#missing-invite').hidden, false);
});
test('a stale success page cannot clear a newer submitted invitation', async () => {
  const old = run({ signedIn: true, hash: '#' + token });
  await old.find('#redeem-invite').emit('submit'); old.advance(); const oldReceipt = old.saved().receipt;
  const fresh = run({ signedIn: true, hash: '#' + replacement, storage: old.storage });
  await fresh.find('#redeem-invite').emit('submit'); fresh.advance();
  assert.notEqual(fresh.saved().receipt, oldReceipt);
  run({ entry: false, ackReceipt: oldReceipt, storage: fresh.storage }); assert.equal(fresh.saved().token, replacement);
});
test('expired, excessively long-lived or malformed saved data cannot activate', () => {
  for (const data of ['{broken', JSON.stringify({ token: 'BAD', expires: now + 1000 }), JSON.stringify({ token, expires: 'bad' }), JSON.stringify({ token, expires: now - 1 }), JSON.stringify({ token, expires: now + lifetime + 1 })]) {
    const flow = run({ signedIn: true, storage: new Map([[key, data]]) });
    assert.equal(flow.find('#redeem-invite').hidden, true); assert.equal(flow.find('#invite-token').value, ''); assert.equal(flow.storage.has(key), false);
  }
  const fresh = run({ signedIn: true, hash: '#' + token }); fresh.advance(lifetime + 1);
  return fresh.window.emit('pageshow').then(() => { assert.equal(fresh.find('#redeem-invite').hidden, true); assert.equal(fresh.storage.has(key), false); });
});
test('blocked storage keeps a usable original fragment and permits signed-in retry', async () => {
  const guest = run({ hash: '#' + token, storageBlocked: true });
  assert.equal(guest.location.hash, '#' + token); assert.deepEqual(guest.navigation, []);
  const signed = run({ signedIn: true, hash: '#' + token, storageBlocked: true });
  assert.equal(signed.find('#redeem-invite').hidden, false); assert.equal(signed.find('#invite-token').value, token);
  await signed.find('#redeem-invite').emit('submit'); signed.advance(); signed.advance(15000);
  assert.equal(signed.find('submit-button').disabled, false); assert.equal(signed.find('#invite-token').value, token);
  await signed.window.emit('pageshow', { persisted: true }); assert.equal(signed.find('#redeem-invite').hidden, false);
  signed.advance(lifetime); await signed.window.emit('pageshow'); assert.equal(signed.find('#redeem-invite').hidden, true);
});
test('copy works; denied or missing clipboard retains manual copy fallback', async () => {
  const flow = run({ copy: true, entry: false }); assert.equal(flow.find('#copy-invite').hidden, false);
  await flow.find('#copy-invite').emit('click'); assert.deepEqual(flow.writes, ['https://vinoryx.example.test/invite#' + token]);
  for (const options of [{ clipboardFails: true }, { clipboardMissing: true }]) {
    const blocked = run({ copy: true, entry: false, ...options }); await blocked.find('#copy-invite').emit('click');
    assert.equal(blocked.find('#invite-url').focused, true); assert.equal(blocked.find('#invite-url').selected, true);
  }
});

let failed = 0;
for (const { name, run: check } of tests) { try { await check(); console.log('PASS ' + name); } catch (error) { failed++; console.error('FAIL ' + name + '\n' + error.stack); } }
console.log(JSON.stringify({ passed: tests.length - failed, failed, total: tests.length, scope: 'Actual invitation script in VM with DOM, storage and timer stubs; no browser, sign-in, live invitations or network requests' }));
process.exitCode = failed ? 1 : 0;
