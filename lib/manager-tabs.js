/* A tab or window for the existing Manager. The original app owns all deal state. */
(function vinoryxManagerTabs() {
  'use strict';
  if (globalThis.VXManagerTabs) return;

  const release = 'R5.10.30-rc.10';
  const preferenceKey = 'vinoryx.manager.openMode.v1';
  const token = globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2);
  const target = 'VINORYXManager_' + token;
  const nativeOpen = window.open.bind(window);
  const documents = new WeakSet();
  let preferredMode = 'tab', activeMode = null, recoveryMode = null, opening = false, heartbeat = null;
  try { if (localStorage.getItem(preferenceKey) === 'window') preferredMode = 'window'; } catch (_) {}

  function manager() {
    try { return typeof v38Manager !== 'undefined' && v38Manager && !v38Manager.closed ? v38Manager : null; }
    catch (_) { return null; }
  }

  function customerVisible() {
    const viewer = document.getElementById('liveViewer');
    return !!viewer && !viewer.hidden;
  }

  function focusCustomer() {
    if (globalThis.VXControllerMain) return !!globalThis.VXControllerMain.openCustomer({focus: true});
    if (!customerVisible()) return false;
    document.title = 'VINORYX | Customer View | ' + release;
    window.focus();
    return true;
  }

  function openManagerSurface() {
    if (globalThis.VXControllerMain) {
      activeMode = 'main';
      return globalThis.VXControllerMain.openManagerSurface();
    }
    // Omitting popup features lets Chrome open a regular tab. Browser preferences
    // still decide tab placement; the connection to the original app is retained.
    const mode = recoveryMode || preferredMode;
    const child = mode === 'window'
      ? nativeOpen('', target, 'popup=yes,width=1080,height=850,resizable=yes,scrollbars=yes')
      : nativeOpen('', target);
    if (child) activeMode = mode;
    return child;
  }

  function setPreferredMode(value) {
    if (value !== 'tab' && value !== 'window') return false;
    preferredMode = value;
    try { localStorage.setItem(preferenceKey, value); } catch (_) {}
    mount();
    return true;
  }

  function blankManager(child) {
    try {
      return child && !child.closed && child.location.href === 'about:blank' &&
        child.document.readyState === 'complete' && !child.document.getElementById('v38Summary');
    } catch (_) { return false; }
  }

  function recoverBlankManager() {
    const child = manager();
    if (opening || !blankManager(child)) return false;
    // Reuse the same named surface. Rebuild through every existing initializer;
    // never copy a second deal or bind controls to a different app instance.
    v38OpenManager();
    if (!manager()) v38Manager = child;
    return !!manager()?.document?.getElementById('v38Summary');
  }

  function startHeartbeat() {
    if (heartbeat !== null) return;
    heartbeat = window.setInterval(() => {
      try { recoverBlankManager(); updateCustomerButton(); } catch (_) {}
    }, 1200);
  }

  function updateCustomerButton() {
    const child = manager();
    if (!child) return;
    const button = child.document.getElementById('vxFocusCustomerView');
    if (button) button.hidden = !customerVisible();
  }

  function mount() {
    const child = manager();
    let doc;
    try { doc = child?.document; } catch (_) { return; }
    if (!doc?.body?.classList.contains('vx-private')) return;
    document.getElementById('vxPopupRecovery')?.remove();
    doc.title = 'VINORYX | Manager Controls | ' + globalThis.VXSiteBuild;
    const badge = doc.getElementById('vxManagerBuild');
    if (badge) badge.textContent = globalThis.VXSiteBuild;
    if (!doc.getElementById('vxManagerTabStyles')) {
      const style = doc.createElement('style');
      style.id = 'vxManagerTabStyles';
      style.textContent = `
        body.vx-private #vxManagerOpenMode{padding:9px 8px;border-top:1px solid #405166;display:grid;gap:7px}
        body.vx-private #vxManagerOpenMode label{display:flex;align-items:center;justify-content:space-between;gap:12px;font-size:14px;color:#edf2f8}
        body.vx-private #vxManagerOpenMode select{min-height:34px;min-width:98px;padding:5px 9px;border:1px solid #71859c;border-radius:5px;background:#203044;color:#f4f8ff;font-size:14px}
        body.vx-private #vxManagerOpenMode p{margin:0;max-width:280px;white-space:normal;font-size:12px;line-height:1.5;color:#bac9d9}
        body.vx-private #vxManagerOpenMode select:focus-visible{outline:2px solid #8fc8f1;outline-offset:2px}
        body.vx-private #vxFocusCustomerView[hidden]{display:none!important}
        body.vx-private #vxFocusCustomerView{white-space:nowrap}
      `;
      doc.head.append(style);
    }

    const more = doc.getElementById('vxManagerMore');
    const items = more?.querySelector('.vx-more-items');
    if (items && !globalThis.VXControllerMain && !doc.getElementById('vxManagerOpenMode')) {
      const group = doc.createElement('div');
      group.id = 'vxManagerOpenMode';
      const label = doc.createElement('label');
      label.htmlFor = 'vxManagerOpenModeSelect';
      label.append('Manager opens in');
      const select = doc.createElement('select');
      select.id = 'vxManagerOpenModeSelect';
      select.setAttribute('aria-describedby', 'vxManagerOpenModeHelp');
      for (const [value, text] of [['tab', 'Tab'], ['window', 'Window']]) {
        const option = doc.createElement('option');
        option.value = value;
        option.textContent = text;
        select.append(option);
      }
      select.addEventListener('change', () => setPreferredMode(select.value));
      label.append(select);
      const help = doc.createElement('p');
      help.id = 'vxManagerOpenModeHelp';
      const share = doc.createElement('p');
      share.textContent = 'Keep the main VINORYX tab open. In Zoom, share the customer tab or its separate window.';
      group.append(label, help, share);
      items.append(group);
    }
    const select = doc.getElementById('vxManagerOpenModeSelect');
    if (select) select.value = preferredMode;
    const help = doc.getElementById('vxManagerOpenModeHelp');
    if (help) help.textContent = activeMode !== preferredMode
      ? 'Applies after you close and reopen Manager Controls. Your current controls stay open.'
      : 'Customer view returns to the current slide or menu. Press C there to return to Manager.';

    const menuButton = doc.getElementById('v38ShowMenu');
    let customerButton = doc.getElementById('vxFocusCustomerView');
    if (menuButton && !customerButton) {
      customerButton = doc.createElement('button');
      customerButton.id = 'vxFocusCustomerView';
      customerButton.type = 'button';
      customerButton.textContent = 'Customer view';
      customerButton.title = 'Return to the current customer slide or menu without restarting';
      customerButton.addEventListener('click', focusCustomer);
    }
    // Keep the established compact header unchanged. Launch and Show menu
    // already bring the customer forward; this is the resume-only action.
    if (items && customerButton && items.firstElementChild !== customerButton) items.prepend(customerButton);
    updateCustomerButton();

    if (!documents.has(doc)) {
      documents.add(doc);
      doc.addEventListener('click', event => {
        if (activeMode === 'tab' && event.target.closest?.('#v38ShowMenu')) focusCustomer();
      });
      startHeartbeat();
    }
  }

  if (typeof v38OpenManager === 'function') {
    const open = v38OpenManager;
    v38OpenManager = function (...args) {
      const child = manager();
      // OCR completes outside a click gesture. Do not interrupt an otherwise
      // successful import with repeated browser popup-blocked alerts. The
      // existing Open Manager button remains the direct, permitted entry point.
      if (!child && !globalThis.VXControllerMain && globalThis.navigator?.userActivation?.isActive === false) return false;
      if (blankManager(child)) { recoveryMode = activeMode; v38Manager = null; }
      opening = true;
      try {
        const result = open.apply(this, args);
        if (!manager() && child && !child.closed) v38Manager = child;
        mount();
        return result;
      } finally { opening = false; recoveryMode = null; }
    };
  }
  if (typeof v38RenderManager === 'function') {
    const render = v38RenderManager;
    v38RenderManager = function (...args) {
      const result = render.apply(this, args);
      mount();
      return result;
    };
  }
  for (const name of ['v44LaunchPresentation', 'v41Navigate']) {
    const action = globalThis[name];
    if (typeof action !== 'function') continue;
    globalThis[name] = async function (...args) {
      const result = await action.apply(this, args);
      if (result !== false && activeMode === 'tab') focusCustomer();
      updateCustomerButton();
      return result;
    };
  }

  // A Manager is connected to this exact app. Disable stranded controls if the
  // app is closed or reloaded instead of allowing them to appear usable.
  window.addEventListener('pagehide', () => {
    if (heartbeat !== null) window.clearInterval(heartbeat);
    heartbeat = null;
    const child = manager();
    try {
      if (!child?.document?.body) return;
      const doc = child.document;
      doc.body.inert = true;
      const notice = doc.createElement('div');
      notice.id = 'vxManagerDisconnected';
      notice.setAttribute('role', 'alert');
      notice.style.cssText = 'position:fixed;inset:0;z-index:2147483647;display:grid;place-content:center;padding:32px;background:#111e2ef5;color:#edf2f8;font:18px/1.6 Arial,sans-serif;text-align:center';
      notice.textContent = 'The main VINORYX tab was closed or reloaded. Open Manager Controls from VINORYX again, then close this old Manager tab.';
      doc.documentElement.append(notice);
    } catch (_) {}
  });
  window.addEventListener('pageshow', () => {
    const child = manager();
    try {
      child?.document?.getElementById('vxManagerDisconnected')?.remove();
      if (child?.document?.body) child.document.body.inert = false;
      if (child) startHeartbeat();
    } catch (_) {}
  });

  globalThis.VXManagerTabs = Object.freeze({
    openManagerSurface, focusCustomer, setPreferredMode, recoverBlankManager, mount,
    get preferredMode() { return preferredMode; },
    get activeMode() { return activeMode; },
    release,
  });
  document.title = 'VINORYX | Workspace | ' + release;
  const meta = document.querySelector('meta[name="vinoryx-build"]');
  if (meta) meta.content = release + ' / 2026-11-19';
  mount();
})();
