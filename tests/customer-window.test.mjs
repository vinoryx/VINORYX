import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import { Document, Event } from './helpers/admin-dom.cjs';

const integration = readFileSync(new URL('../lib/group1-logo.js', import.meta.url), 'utf8') + '\n' + readFileSync(new URL('../lib/customer-window.js', import.meta.url), 'utf8');

// Browser geometry and the real projection/reconciliation run together. This
// fixture has no rendering engine; Chrome QA separately measures the CSS frame.
function fixture({ screen = {}, chrome = { width: 16, height: 86 }, resizeMode = 'normal', populatedBar = false,
  openingChromeSettle = false, brandLogo = false, embedded = false, embeddedBlocked = false } = {}) {
  const calls = { opens: [], resizes: [], moves: [], customerFocus: 0, controllerFocus: 0, navigation: 0, embeddedOpens: 0, embeddedCloses: 0, embeddedShows:0 };
  const timers = new Map(), rootEvents = new Map();
  let nextTimer = 0, child = null, mode = resizeMode, mobileCallbacks = null;
  const display = { availWidth: 3440, availHeight: 1400, availLeft: 0, availTop: 0, ...screen };
  const queue = (fn, delay = 0) => { const id = ++nextTimer; timers.set(id, { fn, delay }); return id; };
  const attributes = node => {
    const values = { ...node.attrs };
    if (node.id) values.id = node.id;
    for (const [key, value] of Object.entries(node.dataset)) values['data-' + key.replace(/[A-Z]/g, c => '-' + c.toLowerCase())] = value;
    return Object.entries(values).map(([name, value]) => ({ name, value: String(value), namespaceURI: null }));
  };
  function enhance(node) {
    Object.defineProperties(node, {
      localName: { get: () => node.tagName.toLowerCase() },
      attributes: { get: () => attributes(node) },
      childNodes: { get: () => node.children },
      childElementCount: { get: () => node.children.filter(n => n.nodeType === 1).length },
      parentNode: { get: () => node.parentElement },
      nextSibling: { get() { const siblings = node.parentElement?.children || []; return siblings[siblings.indexOf(node) + 1] || null; } },
      data: { get: () => node._text, set: value => { node._text = String(value); } },
      outerHTML: { get: () => '<' + node.localName + attributes(node).map(a => ' ' + a.name + '="' + a.value + '"').join('') + '>' + node.textContent + '</' + node.localName + '>' },
    });
    node.getBoundingClientRect = () => ({top:0, bottom:100, height:100});
    node.setAttributeNS = (namespace, name, value) => node.setAttribute(name, value);
    node.contains = other => { for (let current = other; current; current = current.parentNode) if (current === node) return true; return false; };
    return node;
  }
  function makeDocument() {
    const doc = new Document();
    enhance(doc); enhance(doc.head); enhance(doc.body);
    const create = doc.createElement.bind(doc), text = doc.createTextNode.bind(doc);
    doc.createElement = tag => enhance(create(tag));
    doc.createElementNS = (_namespace, tag) => doc.createElement(tag);
    doc.createTextNode = value => enhance(text(value));
    doc.documentElement = doc;
    doc.baseURI = 'https://vinoryx.example/app';
    doc.open = () => { doc.head.replaceChildren(); doc.body.replaceChildren(); };
    doc.write = () => {};
    doc.close = () => {};
    doc.importNode = (source, deep = false) => {
      if (source.nodeType === 3) return doc.createTextNode(source.data);
      const copy = doc.createElement(source.localName);
      for (const attr of source.attributes) copy.setAttribute(attr.name, attr.value);
      copy._text = source._text;
      if (deep) for (const item of source.childNodes) copy.append(doc.importNode(item, true));
      return copy;
    };
    return doc;
  }
  const doc = makeDocument();
  doc.body.innerHTML = '<section id="liveViewer"><div id="vxOemCleanBar" class="vx-oem-cleanbar"></div><div class="live-stage-wrap"><div id="liveSlideFrame" class="live-slide-frame"><svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid meet"><text x="70" y="120">Original customer presentation</text><text x="70" y="850">Original footer</text><image id="manufacturerInSlide" href="/honda.svg"></image></svg></div></div><div id="v34Menu" hidden></div></section><button id="liveNext">Next</button><button id="livePrev">Previous</button>';
  if (populatedBar) doc.getElementById('vxOemCleanBar').innerHTML = '<img src="/fallback-oem.svg" alt="Manufacturer">';
  if (brandLogo) {
    const logo=doc.createElement('img');logo.className='vx-group1-logo';logo.setAttribute('src','data:image/png;base64,approved-glyphs');
    doc.getElementById('liveViewer').appendChild(logo);
  }
  doc.getElementById('liveNext').addEventListener('click', () => { calls.navigation++; });
  const engine = {
    document: doc, screen: display, innerWidth: 1500, innerHeight: 900,
    outerWidth: 1500 + chrome.width, outerHeight: 900 + chrome.height,
    focus() { calls.controllerFocus++; },
    addEventListener(type, fn) { if (!rootEvents.has(type)) rootEvents.set(type, []); rootEvents.get(type).push(fn); },
    requestAnimationFrame: fn => queue(fn), cancelAnimationFrame: id => timers.delete(id),
    setTimeout: queue, clearTimeout: id => timers.delete(id),
    open(url, target, features) {
      calls.opens.push({ url, target, features });
      const values = Object.fromEntries(features.split(',').map(item => { const [key, value] = item.split('='); return [key, Number(value)]; }));
      const events = new Map();
      child = {
        closed: false, document: makeDocument(), location: { href: 'about:blank' }, screen: display,
        innerWidth: values.width, innerHeight: values.height,
        outerWidth: values.width + chrome.width, outerHeight: values.height + chrome.height,
        screenX: values.left, screenY: values.top, screenLeft: values.left, screenTop: values.top,
        focus() { calls.customerFocus++; }, close() { this.closed = true; },
        addEventListener(type, fn) { if (!events.has(type)) events.set(type, []); events.get(type).push(fn); },
        fire(type) { for (const fn of events.get(type) || []) fn(new Event(type)); },
        setTimeout: queue, clearTimeout: id => timers.delete(id),
        requestAnimationFrame: fn => queue(fn), cancelAnimationFrame: id => timers.delete(id),
        resizeTo(width, height) {
          calls.resizes.push({ width, height });
          if (mode === 'throw') throw new Error('Window resize unavailable');
          if (mode === 'ignored') return;
          const apply = () => { this.outerWidth = width; this.outerHeight = height; this.innerWidth = width - chrome.width; this.innerHeight = height - chrome.height; this.fire('resize'); };
          if (mode === 'deferred') queue(apply, 60); else apply();
        },
        moveTo(left, top) {
          calls.moves.push({ left, top }); this.screenX = this.screenLeft = left; this.screenY = this.screenTop = top;
        },
      };
      if (openingChromeSettle) {
        // Newly created Chrome popups can report no chrome before the native
        // title/address area settles and consumes part of the client height.
        child.outerWidth = child.innerWidth;
        child.outerHeight = child.innerHeight;
        queue(() => {
          child.innerWidth = child.outerWidth - chrome.width;
          child.innerHeight = child.outerHeight - chrome.height;
          child.fire('resize');
        }, 60);
      }
      child.document.defaultView = child;
      return child;
    },
  };
  doc.defaultView = engine;
  const context = createContext({
    document: doc, window: engine, console, Event,
    crypto: { randomUUID: () => 'synthetic-customer-projection' },
    MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } },
    setTimeout: queue, clearTimeout: id => timers.delete(id),
    requestAnimationFrame: engine.requestAnimationFrame, cancelAnimationFrame: engine.cancelAnimationFrame,
    ...(embedded ? {VXIPhoneApp: {
      shouldUseEmbeddedCustomer: () => true,
      openCustomerSurface(callbacks) {
        calls.embeddedOpens++; mobileCallbacks = callbacks;
        if (embeddedBlocked) return null;
        let open = true;
        child = {document:makeDocument(),location:{href:'about:blank'},innerWidth:390,innerHeight:560,
          addEventListener(){},focus(){calls.customerFocus++;}};
        child.document.defaultView = child;
        return {window:child,isOpen:()=>open,show(){calls.embeddedShows++;},focus(){calls.customerFocus++;},close(){open=false;calls.embeddedCloses++;}};
      },
    }} : {}),
  });
  runInContext(integration, context);
  async function flush() {
    for (let round = 0; round < 20; round++) {
      for (let micro = 0; micro < 12; micro++) await Promise.resolve();
      const queued = [...timers.entries()];
      if (!queued.length) return;
      for (const [id, timer] of queued) { timers.delete(id); timer.fn(); }
    }
    assert.fail('Window fit scheduled unbounded follow-up work');
  }
  async function finish(pending) { await flush(); return await pending; }
  function size(width, height, left = child.screenX, top = child.screenY) {
    Object.assign(child, { innerWidth: width, innerHeight: height, outerWidth: width + chrome.width,
      outerHeight: height + chrome.height, screenX: left, screenLeft: left, screenY: top, screenTop: top });
  }
  return { api: context.VXCustomerWindow, context, doc, calls, display, timers, engine, flush, finish, size,
    child: () => child, resizeMode: value => { mode = value; },
    mobileCallbacks: () => mobileCallbacks,
    fireRoot(type,event={}) {for(const fn of rootEvents.get(type)||[])fn(event);},
    async open(options) { const result = context.VXCustomerWindow.open(options); await flush(); return result; },
  };
}

function assertWide(child) {
  assert.ok(Math.abs(child.innerHeight - child.innerWidth * 9 / 16) <= 2,
    `Expected a 16:9 client, got ${child.innerWidth}×${child.innerHeight}`);
}
function assertWithin(child, display) {
  assert.ok(child.screenX >= display.availLeft);
  assert.ok(child.screenY >= display.availTop);
  assert.ok(child.screenX + child.outerWidth <= display.availLeft + display.availWidth + 1);
  assert.ok(child.screenY + child.outerHeight <= display.availTop + display.availHeight + 1);
}

test('the first preparing screen owns its transparent logo filter before a slide is copied',async()=>{
  const f=fixture({brandLogo:true});f.api.open();
  const standby=f.child().document.getElementById('vxCustomerStandby');
  assert.ok(standby.querySelector('#vx-standby-group1-clear'));
  assert.equal(standby.querySelector('img').src,'data:image/png;base64,approved-glyphs');
  assert.equal(standby.querySelector('[result="blackInk"]').getAttribute('flood-color'),'#ffffff');
  assert.equal(standby.querySelector('[result="redInk"]').getAttribute('flood-color'),'#ec5b55');
  await f.flush();
});

test('phone projection reuses the live engine in an embedded surface without opening or resizing a window',async()=>{
  const f=fixture({embedded:true}), original=f.doc.getElementById('liveSlideFrame').firstElementChild;
  const child=await f.open();
  assert.equal(f.calls.opens.length,0);assert.equal(f.calls.embeddedOpens,1);assert.equal(f.api.isEmbedded,true);
  assert.ok(child.document.body.classList.contains('vx-customer-phone'));
  assert.equal(child.document.getElementById('liveSlideFrame').firstElementChild.getAttribute('viewBox'),'0 0 1600 900');
  assert.equal(await f.api.fit(),true);assert.equal(f.calls.resizes.length,0);assert.equal(f.calls.moves.length,0);
  f.mobileCallbacks().onNext();await f.flush();assert.equal(f.calls.navigation,1);
  assert.equal(f.doc.getElementById('liveSlideFrame').firstElementChild,original,'phone navigation does not fork or replace engine artwork');
  assert.equal(await f.open({preserve:true}),child);assert.equal(f.calls.embeddedOpens,1);
  f.mobileCallbacks().onBack();assert.equal(f.api.isOpen,false);assert.equal(f.calls.embeddedCloses,1);
});

test('missing phone host does not fall back to a new Safari window',async()=>{
  const f=fixture({embedded:true,embeddedBlocked:true});assert.equal(await f.open(),null);
  assert.equal(f.calls.opens.length,0);assert.equal(f.api.isOpen,false);
});

test('phone preparing standby stays deferred until current engine sync completes',async()=>{
  const f=fixture({embedded:true});await f.open({preparing:true});
  assert.equal(f.mobileCallbacks().deferShow,true);assert.equal(f.calls.embeddedShows,0);
  f.api.schedule();await f.flush();assert.equal(f.calls.embeddedShows,0);
  assert.equal(f.api.sync(),true);assert.equal(f.calls.embeddedShows,1);
});

test('phone menu retains selectable package prices and native actions while using readable stacked presentation',async()=>{
  const f=fixture({embedded:true}),menu=f.doc.getElementById('v34Menu');
  menu.removeAttribute('hidden');menu.className='v34-menu';menu.dataset.vxMenuDesign='familiar';
  menu.innerHTML='<div class="v38-package-grid"><section class="v38-tier"><button data-v38-select="premium">Premium</button><div class="vx-menu-products"><p class="v49-item-title">Vehicle Service Contract</p></div><div class="v43-tier-payment">$701.93</div></section></div>';
  let selected=0;menu.querySelector('[data-v38-select="premium"]').addEventListener('click',()=>selected++);
  const child=await f.open(),projected=child.document.getElementById('v34Menu');
  assert.match(projected.textContent,/\$701\.93/);assert.equal(projected.dataset.vxProjectionDensity,'0');
  projected.querySelector('[data-v38-select="premium"]').click();await f.flush();assert.equal(selected,1);
  assert.match(child.document.getElementById('vxCustomerWindowStyle').textContent,/vx-customer-phone[^{}]*\.v38-package-grid\{[^}]*grid-template-columns:minmax\(0,1fr\)/);
  assert.equal(menu.dataset.vxProjectionDensity,undefined,'projection density never mutates the source menu');
  assert.equal(projected.dataset.vxMenuDesign,'familiar');
});

test('desktop menu retains the native tier contents, descriptions and prices on resize', async () => {
  const f = fixture(), menu = f.doc.getElementById('v34Menu');
  menu.removeAttribute('hidden'); menu.dataset.vxMenuDesign = 'familiar';
  const products = [['Service','Wheel','1Care'],['Wheel','1Care'],['1Care']];
  const payments = ['$576.02','$562.58','$523.67'];
  menu.innerHTML = '<div class="v38-package-grid">' + products.map((names, index) =>
    '<section class="v38-tier"><div class="vx-menu-products">' + names.map(name =>
      '<article class="v38-item"><details><summary>' + name + ' · 36 months</summary>Coverage benefits</details></article>'
    ).join('') + '</div><div class="v43-tier-payment">' + payments[index] + '</div></section>'
  ).join('') + '</div>';
  const child = await f.open(), projected = child.document.getElementById('v34Menu');
  for (const [index, tier] of projected.querySelectorAll('.v38-tier').entries()) {
    assert.equal(tier.querySelectorAll('.v38-item').length,products[index].length);
    assert.deepEqual(tier.querySelectorAll('summary').map(row=>row.textContent),products[index].map(name=>name+' · 36 months'));
    assert.equal(tier.querySelector('.v43-tier-payment').textContent,payments[index]);
    assert.equal(tier.querySelector('.vx-menu-not-included'),null);
  }
  assert.equal(projected.dataset.vxProjectionDensity,'0');
  child.fire('resize');
  assert.equal(projected.dataset.vxProjectionDensity,'0');
  assert.equal(menu.dataset.vxProjectionDensity,undefined);
});

test('an overflowing projection spends spare footer room before scrolling a package', async () => {
  const f = fixture(), menu = f.doc.getElementById('v34Menu');
  menu.removeAttribute('hidden'); menu.dataset.vxMenuDesign = 'familiar';
  const names = ['Service','Appearance','Dent','Key','Wheel','GAP','Maintenance','Glass','Lease'];
  menu.innerHTML = '<div class="v34-menu-body"><div class="v38-package-grid"><section class="v38-tier"><div class="vx-menu-products">' +
    names.map(name => '<article class="v38-item">' + name + '</article>').join('') +
    '</div><div class="v43-tier-payment">$576.02</div></section></div></div><footer class="v34-menu-footer">All products are optional.</footer>';
  const child = await f.open(), projected = child.document.getElementById('v34Menu');
  projected.style.setProperty = (key,value) => {projected.style[key]=value;};
  projected.querySelector('.v34-menu-body').getBoundingClientRect = () => ({bottom:766});
  projected.querySelector('.v34-menu-footer').getBoundingClientRect = () => ({top:740});
  const products = projected.querySelector('.vx-menu-products');
  products.clientHeight = 350;
  let needed = 446;
  Object.defineProperty(products,'scrollHeight',{get:() => projected.dataset.vxDenseMenu ? 350 : needed});
  child.fire('resize');
  assert.equal(projected.dataset.vxDenseMenu,'true');
  assert.equal(projected.style['--vx-menu-footer-room'],'31px');
  assert.equal(projected.classList.contains('vx-projection-scroll'),false);
  assert.equal(products.classList.contains('vx-projection-two-column'),false);
  assert.deepEqual(products.querySelectorAll('.v38-item').map(row=>row.textContent),names);
  assert.equal(projected.querySelector('.v43-tier-payment').textContent,'$576.02');
  needed = 300;
  child.fire('resize');
  assert.equal(projected.dataset.vxDenseMenu,undefined);
  assert.equal(menu.dataset.vxDenseMenu,undefined);
});

test('closing comparison details with its button or Escape restores focus in the customer window', async () => {
  for (const embedded of [false, true]) {
    const f = fixture({embedded}), menu = f.doc.getElementById('v34Menu');
    menu.removeAttribute('hidden');
    menu.innerHTML = '<details id="vxMenuDetails"><summary>Details</summary><button id="vxMenuDetailsClose">Close details</button></details>';
    const child = await f.open(), details = child.document.getElementById('vxMenuDetails');
    const button = details.querySelector('button'), summary = details.querySelector('summary');
    for (const close of [() => button.click(), () => button.dispatchEvent(new Event('keydown', {key:'Escape',bubbles:true}))]) {
      details.open = true; button.focus(); close();
      assert.equal(details.open, false);
      assert.equal(child.document.activeElement, summary);
      assert.equal(f.api.isOpen, true);
    }
  }
});

test('leaving the engine closes the mobile surface and keeps restoration neutral',async()=>{
  const f=fixture({embedded:true});await f.open();f.fireRoot('pagehide');
  assert.equal(f.api.isOpen,false);assert.equal(f.calls.embeddedCloses,1);
  assert.equal(f.api.open(),null);f.fireRoot('pageshow',{persisted:true});
  assert.ok(await f.open({preparing:true}));assert.equal(f.child().document.getElementById('vxCustomerProjection').hidden,true);
});

test('a new customer window uses widescreen geometry within the ultrawide work area', async () => {
  const f = fixture(), child = await f.open();
  assert.equal(f.calls.opens.length, 1);
  assert.match(f.calls.opens[0].features, /popup=yes/);
  assert.ok(child.innerWidth > 1500 && child.innerWidth <= 1720);
  assertWide(child); assertWithin(child, f.display);
  assert.ok(child.screenX < f.display.availWidth / 2, 'customer starts on the left, retaining the Manager side');
});

test('new popup geometry respects a monitor with a negative origin', async () => {
  const f = fixture({ screen: { availLeft: -3440, availTop: -120 } });
  const child = await f.open();
  assertWide(child); assertWithin(child, f.display);
  assert.ok(child.screenX < -1720);
});

test('initial fitting waits for browser chrome to settle before one automatic correction', async () => {
  const f = fixture({ openingChromeSettle: true, resizeMode: 'deferred' });
  const child = await f.open();
  assertWide(child); assertWithin(child, f.display);
  assert.equal(f.calls.resizes.length, 1);
  f.api.sync(); await f.flush();
  assert.equal(f.calls.resizes.length, 1);
});

test('an immediate explicit fit waits for first-open chrome and supersedes the automatic fit', async () => {
  const f = fixture({ openingChromeSettle: true, chrome: { width: 0, height: 35 } });
  const child = f.api.open();
  assert.equal(await f.finish(f.api.fit()), true);
  assertWide(child);
  assert.equal(f.calls.resizes.length, 1);
  assert.equal(f.timers.size, 0);
});

test('small and short work areas constrain both dimensions instead of overflowing', async () => {
  for (const screen of [{ availWidth: 640, availHeight: 480 }, { availWidth: 1920, availHeight: 480 }, { availWidth: 1280, availHeight: 720 }]) {
    const f = fixture({ screen }), child = await f.open();
    assertWide(child); assertWithin(child, f.display);
    assert.ok(child.innerWidth > 0 && child.innerHeight > 0);
  }
});

test('explicit refit corrects a tall client with measured chrome without focus or slide replacement', async () => {
  const f = fixture({ resizeMode: 'deferred' }), child = await f.open();
  f.size(1720, 1326, 40, 30);
  const sourceSlide = f.doc.getElementById('liveSlideFrame').firstElementChild;
  const projectedSlide = child.document.getElementById('liveSlideFrame').firstElementChild;
  const before = { focus: f.calls.customerFocus, controller: f.calls.controllerFocus, opens: f.calls.opens.length };
  assert.equal(await f.finish(f.api.fit()), true);
  assertWide(child); assertWithin(child, f.display);
  assert.equal(child.innerWidth, 1720);
  assert.equal(child.screenX, 40); assert.equal(child.screenY, 30);
  assert.equal(child.outerHeight - child.innerHeight, 86);
  assert.equal(f.calls.customerFocus, before.focus); assert.equal(f.calls.controllerFocus, before.controller);
  assert.equal(f.calls.opens.length, before.opens);
  assert.equal(f.doc.getElementById('liveSlideFrame').firstElementChild, sourceSlide);
  assert.equal(child.document.getElementById('liveSlideFrame').firstElementChild, projectedSlide);
  assert.equal(projectedSlide.getAttribute('preserveAspectRatio'), 'xMidYMid meet');
  assert.equal(projectedSlide.getAttribute('viewBox'), '0 0 1600 900');
  assert.match(projectedSlide.textContent, /Original footer/);
});

test('refit clamps an out-of-bounds position on the same negative-origin monitor', async () => {
  const f = fixture({ screen: { availLeft: -1920, availTop: 100, availWidth: 1920, availHeight: 900 } });
  const child = await f.open();
  f.size(1800, 1200, -100, 880);
  assert.equal(await f.finish(f.api.fit()), true);
  assertWide(child); assertWithin(child, f.display);
  assert.ok(child.screenX < 0, 'fit must stay on the selected monitor');
});

test('sync, navigation, resize events and reopening an existing window never refit or refocus it', async () => {
  const f = fixture(), child = await f.open();
  const before = { resize: f.calls.resizes.length, move: f.calls.moves.length, focus: f.calls.customerFocus, opens: f.calls.opens.length };
  f.size(1500, 1200, 80, 40);
  child.fire('resize');
  f.api.sync(); f.api.schedule(); await f.flush();
  child.document.dispatchEvent(new Event('keydown', { key: 'ArrowRight' })); await f.flush();
  assert.equal(f.calls.navigation, 1);
  f.api.open({ preserve: true }); await f.flush();
  assert.equal(child.innerHeight, 1200);
  assert.equal(f.calls.resizes.length, before.resize); assert.equal(f.calls.moves.length, before.move);
  assert.equal(f.calls.customerFocus, before.focus); assert.equal(f.calls.opens.length, before.opens);
});

test('ignored and throwing browser resizes report failure while retaining the customer content', async () => {
  for (const behavior of ['ignored', 'throw']) {
    const f = fixture(), child = await f.open();
    f.size(1720, 1200); f.resizeMode(behavior);
    const slide = child.document.getElementById('liveSlideFrame').firstElementChild;
    assert.equal(await f.finish(f.api.fit()), false);
    assert.equal(child.innerHeight, 1200);
    assert.equal(f.api.sync(), true);
    assert.equal(child.document.getElementById('liveSlideFrame').firstElementChild, slide);
    assert.equal(f.timers.size, 0, 'a denied resize must not start a resize loop');
  }
});

test('fitting a missing or closed customer window does not open another window', async () => {
  const f = fixture();
  assert.equal(await f.finish(f.api.fit()), false);
  assert.equal(f.calls.opens.length, 0);
  const child = await f.open(); child.close();
  assert.equal(await f.finish(f.api.fit()), false);
  assert.equal(f.calls.opens.length, 1);
});

test('projection retains all OEM artwork and limits the extra-bar hiding rule to an empty bar', async () => {
  const populated = fixture({ populatedBar: true }), child = await populated.open();
  const fallback = child.document.getElementById('vxOemCleanBar');
  assert.equal(fallback.querySelector('img').getAttribute('src'), '/fallback-oem.svg');
  assert.equal(child.document.getElementById('manufacturerInSlide').getAttribute('href'), '/honda.svg');
  const style = child.document.getElementById('vxCustomerWindowStyle').textContent;
  assert.match(style, /\.vx-oem-cleanbar:empty\s*\{[^}]*display\s*:\s*none!important/);
  assert.match(style, /\.vx-oem-cleanbar[^{}]*:not\(:empty\)[^{}]*~\s*\.live-stage-wrap/);
  const empty = fixture(), blankChild = await empty.open();
  assert.equal(blankChild.document.getElementById('vxOemCleanBar').textContent, '');
  assert.equal(blankChild.document.getElementById('manufacturerInSlide').getAttribute('href'), '/honda.svg');
});

test('customer product disclosures retain native Enter and Space keys without advancing slides', async () => {
  const f = fixture(), menu = f.doc.getElementById('v34Menu');
  menu.removeAttribute('hidden');
  menu.innerHTML = '<details class="vx-menu-product-info"><summary id="productSummary"><strong id="productSummaryText">Vehicle Service Contract</strong><span id="productSummaryBenefit">Covered repairs.</span><span id="productSummaryTerm">72 months / 100,000 miles.</span></summary><p>Additional contract details.</p></details>';
  const child = await f.open();
  const summary = child.document.getElementById('productSummary');
  const label = child.document.getElementById('productSummaryText');
  const benefit = child.document.getElementById('productSummaryBenefit');
  const term = child.document.getElementById('productSummaryTerm');
  const focusBefore = f.calls.controllerFocus;
  assert.ok(summary, 'the customer projection retains the native details summary');
  assert.equal(summary.querySelector('#productSummaryBenefit'), benefit);
  assert.equal(benefit.textContent, 'Covered repairs.');
  assert.equal(term.textContent, '72 months / 100,000 miles.');
  for (const target of [summary, label, benefit, term]) {
    for (const key of ['Enter', ' ']) {
      const event = new Event('keydown', {key, bubbles: true});
      target.dispatchEvent(event);
      assert.notEqual(event.defaultPrevented, true, key + ' must remain available for native disclosure activation');
    }
  }
  assert.equal(f.calls.navigation, 0);
  assert.equal(f.calls.controllerFocus, focusBefore);
  const backgroundKey = new Event('keydown', {key: 'Enter'});
  child.document.dispatchEvent(backgroundKey);
  assert.equal(backgroundKey.defaultPrevented, true, 'the normal navigation key handler remains installed');
  assert.equal(f.calls.navigation, 0, 'the open menu still prevents slide navigation');
  await f.flush();
});
