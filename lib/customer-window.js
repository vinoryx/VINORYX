/* A customer-only projection. The existing document remains the only deal engine. */
(function vinoryxCustomerWindow() {
  'use strict';
  if (globalThis.VXCustomerWindow) return;

  const engineWindow = window;
  const engineDocument = document;
  const nativeOpen = window.open.bind(window);
  const release = 'R5.10.30-rc.10';
  const slideRatio = 16 / 9;
  const token = globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2);
  const target = 'VINORYXCustomer_' + token;
  const title = 'VINORYX | Customer Presentation | ' + release;
  const hiddenSelector = [
    'script', 'iframe', 'object', 'embed', 'form', 'input', 'select', 'textarea',
    'link', 'meta', 'base', '.live-top', '.live-bottom', '.live-progress',
    '.live-helptext', '.live-corner-exit', '.v39-nav-hud', '.v34-menu-tab',
    '.v41-slide-manager', '.v34-menu-head-actions', '.v38-customer-structure',
    '.v38-board-foot', '.v38-review-alert', '#vxMenuStatus', '#v34MenuEditor', '#v38QuickFields', '#vxProductOptions',
    '#v38OpenManager', '#v41SlideManager', '#vxCustomerScreenNotice',
    '[data-vx-product-options]', '[data-v38-hide]', '[data-v38-remove]', '[data-v38-add]',
    '[data-vx-controller-only]'
  ].join(',');
  const tierSelector = '[data-v38-select],[data-v46-tier]';
  const shellCss = `
    html,body{margin:0!important;padding:0!important;width:100%;height:100%;overflow:hidden!important;background:#090c10}
    body.vx-customer-projection{min-width:0!important;min-height:0!important}
    #vxCustomerProjection{position:fixed;inset:0;overflow:hidden}
    #vxCustomerProjection>#liveViewer{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;margin:0!important;padding:0!important;display:flex!important}
    #vxCustomerProjection .live-stage-wrap{padding:0!important;min-width:0;min-height:0;flex:1}
    #vxCustomerProjection .live-slide-frame{width:min(100%,calc(100vh * 1.777778))!important;max-height:100%!important;aspect-ratio:16/9;box-shadow:none!important;margin:0!important}
    #vxCustomerProjection .vx-oem-cleanbar:empty{display:none!important}
    #vxCustomerProjection .vx-oem-cleanbar:not([hidden]):not(:empty)~.live-stage-wrap .live-slide-frame{width:min(100%,calc((100vh - 38px) * 1.777778))!important}
    #vxCustomerProjection #v34Menu{inset:0!important;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;margin:0!important}
    #vxCustomerProjection #v34Menu .vx-menu-products{min-height:0!important;min-width:0!important;overflow-y:auto!important;overscroll-behavior:contain}
    #vxCustomerProjection #v34Menu[data-vx-projection-density="1"] .vx-menu-products{gap:5px!important}
    #vxCustomerProjection #v34Menu[data-vx-projection-density="1"] .v38-item{min-height:0!important;padding:6px 7px!important}
    #vxCustomerProjection #v34Menu[data-vx-projection-density="2"] .vx-menu-products{gap:3px!important}
    #vxCustomerProjection #v34Menu[data-vx-projection-density="2"] .v38-item{min-height:0!important;padding:4px 6px!important}
    #vxCustomerProjection #v34Menu[data-vx-projection-density="3"] .vx-menu-products{gap:2px!important}
    #vxCustomerProjection #v34Menu[data-vx-projection-density="3"] .v38-item{min-height:0!important;padding:3px 5px!important}
    #vxCustomerProjection #v34Menu:is([data-vx-projection-density="2"],[data-vx-projection-density="3"]) .v38-item-name{gap:1px!important}
    #vxCustomerProjection #v34Menu:is([data-vx-projection-density="2"],[data-vx-projection-density="3"]) .v49-item-title{font-size:12px!important;line-height:1.18!important}
    #vxCustomerProjection #v34Menu:is([data-vx-projection-density="2"],[data-vx-projection-density="3"]) .v49-item-benefit{font-size:10.5px!important;line-height:1.2!important}
    #vxCustomerProjection #v34Menu:is([data-vx-projection-density="2"],[data-vx-projection-density="3"]) .v49-item-term{font-size:10px!important;line-height:1.18!important}
    #vxCustomerProjection #v34Menu:is([data-vx-projection-density="2"],[data-vx-projection-density="3"]) .v38-tier-header{min-height:0!important;padding:7px 9px!important}
    #vxCustomerProjection #v34Menu:is([data-vx-projection-density="2"],[data-vx-projection-density="3"]) .v43-tier-payment{min-height:76px!important;padding:7px 10px!important;gap:2px!important}
    #vxCustomerProjection #v34Menu .vx-menu-products.vx-projection-two-column{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;grid-auto-flow:row;grid-auto-rows:min-content;align-items:start;align-content:start}
    #vxCustomerProjection #v34Menu .vx-menu-products.vx-projection-two-column>.v38-item{min-width:0!important;width:auto!important;height:auto!important}
    #vxCustomerProjection #v34Menu.v34-menu[data-vx-menu-design="familiar"] .v38-item{padding:0!important;min-height:0!important}
    #vxCustomerProjection #v34Menu.v34-menu[data-vx-menu-design="familiar"] .vx-menu-products{display:flex!important;flex-direction:column!important;gap:3px!important}
    #vxCustomerProjection #v34Menu.v34-menu[data-vx-menu-design="familiar"][data-vx-projection-density="3"] .vx-menu-products{gap:2px!important}
    #vxCustomerProjection #v34Menu.v34-menu[data-vx-menu-design="familiar"] .v49-item-title{font-size:14px!important;line-height:1.18!important}
    #vxCustomerProjection #v34Menu.v34-menu[data-vx-menu-design="familiar"] .v49-item-term{font-size:12px!important;line-height:1.2!important}
    #vxCustomerProjection #v34Menu.v34-menu[data-vx-menu-design="familiar"] .v49-item-benefit{font-size:13px!important;line-height:1.28!important}
    #vxCustomerProjection #v34Menu.v34-menu[data-vx-menu-design="familiar"] .v38-tier-header{min-height:28px!important;padding:0 5px 2px!important}
    #vxCustomerProjection #v34Menu.v34-menu[data-vx-menu-design="familiar"] .v43-tier-payment{min-height:78px!important;padding:7px 11px!important}
    #vxCustomerProjection #v34Menu.v34-menu[data-vx-menu-design="familiar"][data-vx-projection-density="3"] .vx-menu-product-summary{padding-top:2px;padding-bottom:2px;min-height:36px}
    #vxCustomerProjection .live-top,#vxCustomerProjection .live-bottom,#vxCustomerProjection .live-progress,#vxCustomerProjection .live-helptext,#vxCustomerProjection .live-corner-exit,#vxCustomerProjection .v39-nav-hud,#vxCustomerProjection .v41-slide-manager,#vxCustomerProjection .v34-menu-head-actions{display:none!important}
    /* An imported warranty can carry its no-charge label inside the product.
       Reserve a separate line so the label cannot collapse the coverage title. */
    #vxCustomerProjection #v34Menu.v34-menu[data-vx-menu-design="familiar"] .v38-item:has(>[data-vx-included-warranty]){display:block!important}
    #vxCustomerProjection #v34Menu.v34-menu[data-vx-menu-design="familiar"] .v38-item>[data-vx-included-warranty]{display:block!important;margin:2px 8px 4px!important}
    /* Dense comparisons first use the empty space above the legal footer. */
    #vxCustomerProjection #v34Menu[data-vx-dense-menu] .v34-menu-body{padding-top:3px!important;padding-bottom:var(--vx-menu-footer-room,30px)!important}
    #vxCustomerProjection #v34Menu[data-vx-dense-menu] .v34-menu-head{min-height:76px!important;padding-top:4px!important;padding-bottom:4px!important}
    #vxCustomerProjection #v34Menu[data-vx-dense-menu] .v38-package-grid{padding-bottom:4px!important}
    #vxCustomerProjection #v34Menu[data-vx-dense-menu] .v38-tier{padding:5px!important}
    #vxCustomerProjection #v34Menu.v34-menu[data-vx-menu-design="familiar"][data-vx-dense-menu] .vx-menu-products{gap:1px!important}
    #vxCustomerProjection #v34Menu.v34-menu[data-vx-menu-design="familiar"][data-vx-dense-menu] .vx-menu-product-summary{min-height:32px!important;row-gap:1px!important;padding-top:1px!important;padding-bottom:1px!important}
    #vxCustomerStandby{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:25px;background:repeating-linear-gradient(135deg,#ffffff04 0 1px,transparent 1px 5px),linear-gradient(135deg,#191f27,#070a0e);border-top:5px solid #ed1834;border-bottom:2px solid #29baff;color:#f4f6f9;font-family:Arial,sans-serif;text-align:center;padding:36px;box-sizing:border-box}
    #vxCustomerStandby[hidden],#vxCustomerProjection[hidden]{display:none!important}
    #vxCustomerStandby img{display:block;width:min(310px,60vw);height:auto;max-height:100px;object-fit:contain;background:transparent;padding:0;border:0;border-radius:0;box-shadow:none;filter:url(#vx-standby-group1-clear)}
    #vxCustomerStandby .vx-standby-brand{font-size:clamp(28px,6vw,54px);font-weight:800;letter-spacing:-2px}
    #vxCustomerStandby .vx-standby-brand span{color:#cf1538;border-bottom:3px solid #cf1538;margin-left:5px}
    #vxCustomerStandby .vx-standby-line{width:72px;height:3px;background:#cf1538}
    #vxCustomerStandby p{font-size:clamp(16px,2vw,22px);line-height:1.5;margin:0;max-width:36em;color:#c8d4df}
  `;

  let customer = null;
  let embeddedSurface = null;
  let customerDocument = null;
  let surface = null;
  let standby = null;
  let standbyText = null;
  let shellStyle = null;
  let sourceViewer = null;
  let viewerObserver = null;
  let frameRequest = null;
  let held = false;
  let disconnected = false;
  let mirror = new WeakMap();
  let dirty = new Set();
  let copiedStyles = new Map();
  let fitRequest = 0;
  let openingLayout = null;

  const positive = (value, fallback) => Number.isFinite(Number(value)) && Number(value) > 0 ? Number(value) : fallback;
  const coordinate = (value, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback;

  function windowSize(host, preferredWidth, fresh = false) {
    const display = host.screen || engineWindow.screen || {};
    const area = {width: positive(display.availWidth, 1920), height: positive(display.availHeight, 1080),
      left: coordinate(display.availLeft), top: coordinate(display.availTop)};
    const chromeWidth = Math.max(0, positive(host.outerWidth, positive(host.innerWidth, 0)) - positive(host.innerWidth, 0));
    const chromeHeight = Math.max(0, positive(host.outerHeight, positive(host.innerHeight, 0)) - positive(host.innerHeight, 0));
    const maxWidth = Math.max(1, area.width - chromeWidth);
    const maxHeight = Math.max(1, area.height - chromeHeight - (fresh ? Math.min(20, area.height / 20) : 0));
    const width = Math.max(1, Math.floor(Math.min(positive(preferredWidth, maxWidth), maxWidth, maxHeight * slideRatio)));
    const height = Math.max(1, Math.floor(width / slideRatio));
    const outerWidth = width + chromeWidth, outerHeight = height + chromeHeight;
    const left = Math.round(Math.max(area.left, Math.min(fresh ? area.left : coordinate(host.screenX, area.left), area.left + area.width - outerWidth)));
    const top = Math.round(Math.max(area.top, Math.min(fresh ? area.top + 20 : coordinate(host.screenY, area.top), area.top + area.height - outerHeight)));
    return {width, height, outerWidth, outerHeight, left, top};
  }

  // Resize the shareable window, never its slide artwork. A single bounded
  // settle handles asynchronous OS resizing; navigation never calls this.
  async function fit() {
    if (!accessible() || disconnected) return false;
    if (embeddedSurface) { fitMenu(); return true; }
    const child = customer, request = ++fitRequest;
    const opening = openingLayout;
    if (opening?.window === child) {
      await opening.ready;
      if (openingLayout === opening) openingLayout = null;
    }
    if (request !== fitRequest || child !== customer || !accessible() || disconnected) return false;
    const size = windowSize(child, child.innerWidth);
    let changed = false;
    try {
      if (Math.abs(child.innerWidth - size.width) > 1 || Math.abs(child.innerHeight - size.height) > 1) {
        child.resizeTo(size.outerWidth, size.outerHeight);
        changed = true;
      }
      if (Number.isFinite(child.screenX) && Number.isFinite(child.screenY) &&
          (Math.abs(child.screenX - size.left) > 1 || Math.abs(child.screenY - size.top) > 1)) {
        child.moveTo(size.left, size.top);
        changed = true;
      }
      if (changed) await new Promise(resolve => engineWindow.setTimeout(resolve, 180));
      if (request !== fitRequest || child !== customer || !accessible() || disconnected) return false;
      fitMenu();
      return child.innerWidth > 0 && child.innerHeight > 0 &&
        Math.abs(child.innerWidth - size.width) <= 2 && Math.abs(child.innerHeight - size.height) <= 2 &&
        Math.abs(child.innerHeight - child.innerWidth / slideRatio) <= 2;
    } catch (_) { return false; }
  }

  function isOpen() {
    try { return !!customer && (embeddedSurface ? embeddedSurface.isOpen() : !customer.closed); } catch (_) { return false; }
  }

  function accessible() {
    try { return isOpen() && customer.document === customerDocument && !!surface?.isConnected; }
    catch (_) { return false; }
  }

  function focusController() {
    try {
      engineWindow.focus();
      if (typeof v38Manager !== 'undefined' && v38Manager && !v38Manager.closed) v38Manager.focus();
    } catch (_) {}
  }

  function keepNode(node) {
    if (node.nodeType === 3 || node.nodeType === 4) return true;
    if (node.nodeType !== 1 || node.matches(hiddenSelector)) return false;
    return node.localName !== 'button' || node.matches(tierSelector) ||
      (node.id === 'vxMenuDetailsClose' && !!node.closest('#vxMenuDetails'));
  }

  function safeAttribute(node, attr) {
    const name = attr.name.toLowerCase();
    if (name.startsWith('on') || ['srcdoc', 'contenteditable', 'draggable', 'autofocus'].includes(name)) return false;
    if ((name === 'href' || name === 'xlink:href' || name === 'src') && /^\s*javascript:/i.test(attr.value)) return false;
    if (name === 'title' && node.hasAttribute('draggable')) return false;
    return true;
  }

  function copyAttributes(source, clone) {
    const desired = new Map();
    for (const attr of source.attributes) if (safeAttribute(source, attr)) desired.set(attr.name, attr);
    if (source === sourceViewer) {
      desired.delete('hidden');
      desired.set('class', { name: 'class', value: source.className + ' live-clean', namespaceURI: null });
    }
    for (const attr of Array.from(clone.attributes)) if (!desired.has(attr.name)) clone.removeAttribute(attr.name);
    for (const attr of desired.values()) {
      if (clone.getAttribute(attr.name) === attr.value) continue;
      if (attr.namespaceURI) clone.setAttributeNS(attr.namespaceURI, attr.name, attr.value);
      else clone.setAttribute(attr.name, attr.value);
    }
  }

  // Reuse every unchanged node: a menu update does not restart the slide animation.
  function reconcile(source) {
    if (!keepNode(source)) return null;
    let clone = mirror.get(source);
    const created = !clone || clone.ownerDocument !== customerDocument;
    if (created) {
      clone = customerDocument.importNode(source, false);
      mirror.set(source, clone);
    } else if (!dirty.has(source)) return clone;
    if (source.nodeType === 3 || source.nodeType === 4) {
      if (clone.data !== source.data) clone.data = source.data;
      return clone;
    }
    copyAttributes(source, clone);
    let cursor = clone.firstChild;
    for (const child of source.childNodes) {
      const projected = reconcile(child);
      if (!projected) continue;
      if (projected !== cursor) clone.insertBefore(projected, cursor);
      cursor = projected.nextSibling;
    }
    while (cursor) { const next = cursor.nextSibling; cursor.remove(); cursor = next; }
    return clone;
  }

  function mark(records) {
    for (const record of records) {
      let node = record.target;
      while (node) {
        dirty.add(node);
        if (node === sourceViewer) break;
        node = node.parentNode;
      }
    }
  }

  function attachObserver() {
    const viewer = engineDocument.getElementById('liveViewer');
    if (!viewer || viewer === sourceViewer) return;
    viewerObserver?.disconnect();
    sourceViewer = viewer;
    mirror = new WeakMap();
    dirty = new Set([viewer]);
    viewerObserver = new MutationObserver(records => { mark(records); schedule(); });
    viewerObserver.observe(viewer, { subtree: true, childList: true, characterData: true, attributes: true });
  }

  function copyStyles() {
    if (!accessible()) return;
    const sources = Array.from(engineDocument.querySelectorAll('style,link[rel="stylesheet"]'))
      .filter(node => !node.hasAttribute('data-vx-controller-only') &&
        !/^(?:vx[-_]?controller|vx[-_]?main[-_]?controller|vxManagerTab|vxCustomerWindow)/i.test(node.id || ''));
    const active = new Set(sources);
    for (const [source, entry] of copiedStyles) {
      if (!active.has(source)) { entry.node.remove(); copiedStyles.delete(source); }
    }
    for (const source of sources) {
      const signature = source.tagName === 'STYLE' ? source.textContent : source.outerHTML;
      let entry = copiedStyles.get(source);
      if (!entry) {
        const node = customerDocument.importNode(source, true);
        node.removeAttribute('id');
        for (const attr of Array.from(node.attributes)) if (attr.name.toLowerCase().startsWith('on')) node.removeAttribute(attr.name);
        customerDocument.head.insertBefore(node, shellStyle);
        entry = { node, signature };
        copiedStyles.set(source, entry);
      } else if (entry.signature !== signature) {
        if (source.tagName === 'STYLE') entry.node.textContent = signature;
        else for (const attr of source.attributes) if (!attr.name.toLowerCase().startsWith('on') && attr.name !== 'id') entry.node.setAttribute(attr.name, attr.value);
        entry.signature = signature;
      }
    }
  }

  // Fit only the projection. The private Manager and original menu geometry stay intact.
  function fitMenu() {
    if (!accessible()) return;
    const menu = surface.querySelector('#v34Menu');
    if (!menu || menu.hidden) return;
    if (embeddedSurface) {
      // Phone tiers scroll vertically at readable size; desktop density/TV
      // fitting must never shrink the phone text or alter the deal source.
      menu.dataset.vxProjectionDensity = '0';
      return;
    }
    delete menu.dataset.vxDenseMenu;
    const tiers = Array.from(menu.querySelectorAll('.v38-package-grid .v38-tier'));
    if (!tiers.length) return;
    menu.classList.remove('v53-oversized', 'v53-two-up', 'vx-projection-scroll');
    const lists = [];
    for (const tier of tiers) {
      let list = tier.querySelector(':scope > .vx-menu-products');
      // Older templates can still supply direct cards. Normalize only their projection.
      if (!list) {
        const oldGrid = tier.querySelector(':scope > .v53-items-grid');
        if (oldGrid) { while (oldGrid.firstElementChild) oldGrid.before(oldGrid.firstElementChild); oldGrid.remove(); }
        const cards = Array.from(tier.querySelectorAll(':scope > .v38-item,:scope > .v38-tier-placeholder'));
        if (cards.length) {
          list = customerDocument.createElement('div');
          list.className = 'vx-menu-products';
          cards[0].before(list);
          list.append(...cards);
        }
      }
      if (list) {
        list.classList.remove('vx-projection-two-column');
        lists.push(list);
      }
    }
    const listOverflows = list => list.scrollHeight > list.clientHeight + 2 || list.scrollWidth > list.clientWidth + 2;
    const overflowing = () => lists.some(listOverflows) || tiers.some(tier => tier.scrollHeight > tier.clientHeight + 2 ||
      (tier.querySelector('.v43-tier-payment')?.getBoundingClientRect().bottom || 0) > tier.getBoundingClientRect().bottom + 2);
    const density = value => {
      menu.dataset.v53Density = String(value);
      menu.dataset.vxProjectionDensity = String(value);
    };
    for (let value = 0; value <= 3; value++) {
      density(value);
      if (!overflowing()) return;
    }
    if (menu.dataset.vxMenuDesign === 'familiar') {
      const body = menu.querySelector('.v34-menu-body'), footer = menu.querySelector('.v34-menu-footer');
      if (body && footer) {
        const footerRoom = Math.max(8, Math.ceil(body.getBoundingClientRect().bottom - footer.getBoundingClientRect().top) + 5);
        menu.style.setProperty('--vx-menu-footer-room',footerRoom + 'px');
        menu.dataset.vxDenseMenu = 'true';
        if (!overflowing()) return;
      }
    }
    for (const list of lists) {
      if (menu.dataset.vxMenuDesign === 'familiar') continue;
      if (!listOverflows(list) || list.clientWidth < 320 || list.querySelectorAll(':scope > .v38-item').length < 4) continue;
      const oneColumnHeight = list.scrollHeight;
      list.classList.add('vx-projection-two-column');
      // Narrow cards sometimes wrap more than they save; retain the better layout.
      if (listOverflows(list) && list.scrollHeight >= oneColumnHeight) list.classList.remove('vx-projection-two-column');
    }
    for (let value = 0; value <= 3; value++) {
      density(value);
      if (!overflowing()) return;
    }
    density(3);
    // Scroll only the product list. Headers and package payments remain visible.
    menu.classList.add('vx-projection-scroll');
  }

  function available() {
    if (!sourceViewer || sourceViewer.hidden) return false;
    const menu = sourceViewer.querySelector('#v34Menu');
    const frame = sourceViewer.querySelector('#liveSlideFrame');
    return !!((menu && !menu.hidden) || frame?.firstElementChild);
  }

  function render() {
    attachObserver();
    if (!accessible() || disconnected) return false;
    mark(viewerObserver?.takeRecords() || []);
    copyStyles();
    if (held || !available()) {
      surface.hidden = true;
      standby.hidden = false;
      return false;
    }
    const projected = reconcile(sourceViewer);
    if (surface.firstChild !== projected) surface.replaceChildren(projected);
    dirty.clear();
    customerDocument.body.className = 'live-active vx-customer-projection' + (embeddedSurface ? ' vx-customer-phone' : '') +
      (engineDocument.body.classList.contains('presentation-mode') ? ' presentation-mode' : '');
    standby.hidden = true;
    surface.hidden = false;
    embeddedSurface?.show?.();
    fitMenu();
    return true;
  }

  function schedule() {
    if (!isOpen() || disconnected || frameRequest !== null) return;
    frameRequest = engineWindow.requestAnimationFrame(() => { frameRequest = null; render(); });
  }

  function sync() {
    held = false;
    return render();
  }

  function showStandby(message = 'Your presentation will begin shortly.') {
    held = true;
    if (!accessible()) return false;
    standbyText.textContent = message || 'Your presentation will begin shortly.';
    surface.replaceChildren();
    surface.hidden = true;
    standby.hidden = false;
    return true;
  }

  function customerAction(kind) {
    if (disconnected || held || !available()) return;
    if (kind === 'next' || kind === 'previous') {
      if (!engineDocument.getElementById('v34Menu')?.hidden) return;
      engineDocument.getElementById(kind === 'next' ? 'liveNext' : 'livePrev')?.click();
    } else if (kind === 'menu') {
      const menu = engineDocument.getElementById('v34Menu');
      if (menu && !menu.hidden) engineDocument.getElementById('v34MenuBack')?.click();
      else if (typeof v34OpenMenu === 'function') v34OpenMenu();
    }
    schedule();
  }

  function closeMenuDetails(trigger) {
    const details = trigger?.closest?.('#vxMenuDetails');
    if (!details?.open) return false;
    details.open = false;
    details.querySelector('summary')?.focus();
    return true;
  }

  function bindEvents(doc, child) {
    doc.addEventListener('click', event => {
      const element = event.target?.nodeType === 1 ? event.target : event.target?.parentElement;
      if (!element || !surface.contains(element) || disconnected || held) return;
      if (element.closest('#vxMenuDetailsClose') && closeMenuDetails(element)) return;
      const choice = element.closest(tierSelector);
      if (choice) {
        const tier = choice.getAttribute('data-v38-select') || choice.getAttribute('data-v46-tier');
        if (!['premium', 'preferred', 'value'].includes(tier)) return;
        const original = sourceViewer.querySelector('[data-v38-select="' + tier + '"]') || sourceViewer.querySelector('[data-v46-tier="' + tier + '"]');
        event.preventDefault();
        original?.click();
        schedule();
      } else if (element.closest('#liveSlideFrame') && !element.closest('a,button')) {
        event.preventDefault();
        customerAction('next');
      }
    });
    doc.addEventListener('keydown', event => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
      if (event.target?.closest?.('input,textarea,select,[contenteditable=true]')) return;
      const key = event.key.toLowerCase();
      if (key === 'escape' && closeMenuDetails(event.target)) { event.preventDefault(); return; }
      if (embeddedSurface && (key === 'escape' || key === 'c')) { event.preventDefault(); close(); return; }
      if (key === 'c') { event.preventDefault(); focusController(); return; }
      if (event.target?.closest?.('button,a,summary') && ['enter', ' '].includes(key)) return;
      const kind = ['arrowright', 'pagedown', 'enter', ' ', 'arrowdown'].includes(key) ? 'next' :
        ['arrowleft', 'pageup', 'backspace', 'arrowup'].includes(key) ? 'previous' : key === 'm' ? 'menu' : null;
      if (kind) { event.preventDefault(); customerAction(kind); }
    });
    child.addEventListener('resize', () => { if (child === customer) fitMenu(); });
  }

  function initialize(child) {
    const doc = child.document;
    doc.open();
    doc.write('<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body></body></html>');
    doc.close();
    doc.title = title;
    customerDocument = doc;
    mirror = new WeakMap();
    copiedStyles = new Map();
    dirty = new Set(sourceViewer ? [sourceViewer] : []);
    const base = doc.createElement('base');
    base.href = engineDocument.baseURI;
    doc.head.append(base);
    shellStyle = doc.createElement('style');
    shellStyle.id = 'vxCustomerWindowStyle';
    shellStyle.textContent = shellCss;
    if (embeddedSurface) shellStyle.textContent += `
      body.vx-customer-phone #vxCustomerProjection #v34Menu.v34-menu{overflow-y:auto!important;overflow-x:hidden!important;padding:0!important;-webkit-overflow-scrolling:touch;--vx-camera-height:0px}
      body.vx-customer-phone #vxCustomerProjection #v34Menu.v34-menu::before,body.vx-customer-phone #vxCustomerProjection #v34Menu.v34-menu::after{display:none!important}
      body.vx-customer-phone #vxCustomerProjection #v34Menu.v34-menu .v34-menu-head{position:relative!important;display:flex!important;flex-wrap:wrap!important;gap:10px!important;min-height:0!important;padding:14px!important}
      body.vx-customer-phone #vxCustomerProjection #v34Menu.v34-menu .vx-menu-personal{width:100%!important;min-width:0!important;border:0!important}
      body.vx-customer-phone #vxCustomerProjection #v34Menu.v34-menu .v34-menu-body{display:block!important;min-width:0!important;min-height:0!important;height:auto!important;overflow:visible!important;padding:12px!important}
      body.vx-customer-phone #vxCustomerProjection #v34Menu.v34-menu .v34-menu-panel{width:100%!important;height:auto!important;min-height:0!important;overflow:visible!important}
      body.vx-customer-phone #vxCustomerProjection #v34Menu.v34-menu .v38-package-grid{display:grid!important;grid-template-columns:minmax(0,1fr)!important;grid-auto-rows:auto!important;min-height:0!important;height:auto!important;overflow:visible!important;gap:16px!important}
      body.vx-customer-phone #vxCustomerProjection #v34Menu.v34-menu .v38-tier{display:flex!important;flex-direction:column!important;min-width:0!important;min-height:0!important;height:auto!important;max-height:none!important;overflow:visible!important}
      body.vx-customer-phone #vxCustomerProjection #v34Menu.v34-menu .vx-menu-products{display:flex!important;flex-direction:column!important;flex:0 0 auto!important;min-height:0!important;max-height:none!important;overflow:visible!important;gap:10px!important;padding:8px 4px!important}
      body.vx-customer-phone #vxCustomerProjection #v34Menu.v34-menu .v38-tier .v43-tier-payment{position:relative!important;order:3!important;flex:0 0 auto!important;margin-top:8px!important;min-height:88px!important}
      body.vx-customer-phone #vxCustomerProjection #v34Menu.v34-menu .v49-item-title{font-size:17px!important;line-height:1.4!important}
      body.vx-customer-phone #vxCustomerProjection #v34Menu.v34-menu .v49-item-benefit,body.vx-customer-phone #vxCustomerProjection #v34Menu.v34-menu .v49-item-term{font-size:15px!important;line-height:1.4!important}
      body.vx-customer-phone #vxCustomerProjection #v34Menu.v34-menu :is(button,summary){min-height:44px!important;font-size:16px!important;touch-action:manipulation}
      body.vx-customer-phone #vxCustomerProjection #v34Menu.v34-menu .v34-menu-footer{position:relative!important;inset:auto!important;padding:12px!important;font-size:14px!important}
    `;
    doc.head.append(shellStyle);
    surface = doc.createElement('main');
    surface.id = 'vxCustomerProjection';
    surface.hidden = true;
    standby = doc.createElement('section');
    standby.id = 'vxCustomerStandby';
    standby.setAttribute('aria-label', 'Group 1 customer presentation');
    const logo = engineDocument.querySelector('#liveViewer .vx-group1-logo');
    if (logo) {
      // The first preparing screen owns a complete alpha filter before a
      // slide exists, using white lettering against its dark background.
      globalThis.VXGroup1Logo?.install(doc,standby,'vx-standby-group1-clear',true);
      const image = doc.createElement('img');
      image.src = logo.getAttribute('src');
      image.alt = 'Group 1';
      standby.append(image);
    } else {
      const brand = doc.createElement('div');
      brand.className = 'vx-standby-brand';
      brand.append('GROUP');
      const one = doc.createElement('span');
      one.textContent = '1';
      brand.append(one);
      standby.append(brand);
    }
    const line = doc.createElement('div');
    line.className = 'vx-standby-line';
    standbyText = doc.createElement('p');
    standbyText.textContent = 'Your presentation will begin shortly.';
    standby.append(line, standbyText);
    doc.body.append(surface, standby);
    doc.body.className = 'vx-customer-projection' + (embeddedSurface ? ' vx-customer-phone' : '');
    bindEvents(doc, child);
    copyStyles();
  }

  function open({ preparing = false, focus = false, preserve = false } = {}) {
    if (disconnected) return null;
    attachObserver();
    if (!isOpen()) {
      embeddedSurface = null;
      if (globalThis.VXIPhoneApp?.shouldUseEmbeddedCustomer?.()) {
        embeddedSurface = globalThis.VXIPhoneApp.openCustomerSurface({onBack: close, deferShow: preparing,
          onNext: () => customerAction('next'), onPrevious: () => customerAction('previous'), onMenu: () => customerAction('menu')});
        customer = embeddedSurface?.window || null;
      } else {
        const display = engineWindow.screen || {};
        const size = windowSize(engineWindow, Math.min(1920, Math.max(720, positive(display.availWidth, 1920) / 2)), true);
        customer = nativeOpen('', target, 'popup=yes,width=' + size.width + ',height=' + size.height + ',left=' + size.left + ',top=' + size.top + ',resizable=yes,scrollbars=yes');
      }
      if (!customer) return null;
      if (!embeddedSurface) { try { customer.opener = null; } catch (_) {} }
      initialize(customer);
      // The OS may expose the opening viewport before browser chrome has
      // settled. Measure once after that first layout, not during window.open.
      if (!embeddedSurface) {
        openingLayout = {window: customer, ready: new Promise(resolve => engineWindow.setTimeout(resolve, 180))};
        void fit();
      }
    } else if (!accessible()) {
      // A refreshed blank projection can be recovered; never overwrite a window navigated elsewhere.
      try {
        if (customer.location.href !== 'about:blank') return null;
        initialize(customer);
      } catch (_) { return null; }
    }
    if (preparing) showStandby('Preparing your presentation…');
    else { if (!preserve) held = false; render(); }
    if (embeddedSurface) embeddedSurface.focus();
    else if (focus) customer.focus();
    else focusController();
    return customer;
  }

  function close() {
    fitRequest++;
    openingLayout = null;
    if (embeddedSurface) embeddedSurface.close();
    else if (isOpen()) { try { customer.close(); } catch (_) {} }
    embeddedSurface = null;
    customer = null;
    customerDocument = null;
    surface = null;
    standby = null;
    mirror = new WeakMap();
    copiedStyles = new Map();
  }

  attachObserver();
  engineWindow.addEventListener('pagehide', () => {
    fitRequest++;
    openingLayout = null;
    showStandby('Presentation ended.');
    if (embeddedSurface) close();
    disconnected = true;
    viewerObserver?.disconnect();
    if (frameRequest !== null) engineWindow.cancelAnimationFrame(frameRequest);
    frameRequest = null;
  });
  engineWindow.addEventListener('pageshow', event => {
    if (!event.persisted || !disconnected) return;
    disconnected = false;
    sourceViewer = null;
    attachObserver();
    // A restored page stays neutral until the controller deliberately resumes it.
    held = true;
  });
  globalThis.VXCustomerWindow = Object.freeze({
    open, sync, schedule, showStandby, close, fit,
    get window() { return isOpen() ? customer : null; },
    get isOpen() { return isOpen(); },
    get isEmbedded() { return !!embeddedSurface && isOpen(); }
  });
})();
