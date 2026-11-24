/* The original engine owns the deal. Its existing Manager is the main screen;
 * a separate presentation-only window receives the customer view. */
(function vinoryxControllerMain() {
  'use strict';
  if (globalThis.VXControllerMain) return;
  const release = 'R5.10.30-rc.10';
  const boundDocuments = new WeakSet();
  const imports = new WeakMap();
  let frame = null, opening = false, booted = false, lastEpoch;
  let activeImport = null, serial = 0, blocked = false, launchGeneration = 0, captureAwaiting = false, launchAttempt = null, queuedGeneration = null;
  let fitGeneration = 0;
  let clipboardImport = null;
  const epoch = () => globalThis.VXDealSession?.epoch;
  const projection = () => globalThis.VXCustomerWindow;
  const phonePresentation = () => !!projection()?.isEmbedded || !!globalThis.VXIPhoneApp?.shouldUseEmbeddedCustomer?.();
  const presentationPending = () => captureAwaiting || queuedGeneration === launchGeneration || (typeof v59QC !== 'undefined' && !!v59QC.importBusy);
  const managerDocument = () => {
    try { return typeof v38Manager !== 'undefined' && v38Manager && !v38Manager.closed ? v38Manager.document : null; }
    catch (_) { return null; }
  };

  function installShell() {
    document.body.classList.add('vx-controller-root');
    if (!document.getElementById('vxControllerShellStyles')) {
      const style = document.createElement('style');
      style.id = 'vxControllerShellStyles';
      style.textContent = `
        html:has(body.vx-controller-root){height:100%;overflow:clip!important}
        body.vx-controller-root{margin:0!important;height:100vh!important;overflow:clip!important;background:#0c0f14!important;visibility:visible!important}
        body.vx-controller-root> :not(#vxControllerHost):not(#liveViewer):not(script):not(style){display:none!important}
        body.vx-controller-root>#vxControllerHost{position:fixed!important;inset:0!important;display:block!important;width:100%!important;height:100%!important;min-height:0;box-sizing:border-box;z-index:2147483000;background:#0c0f14}
        #vxControllerFrame{display:block;width:100%;height:100%;min-height:0;box-sizing:border-box;border:0;background:#0c0f14;color-scheme:dark}
        body.vx-controller-root>#liveViewer{position:fixed!important;left:-20000px!important;top:0!important;width:1600px!important;height:900px!important;max-width:none!important;max-height:none!important;pointer-events:none!important}
        body.vx-controller-root>#liveViewer[hidden]{display:none!important}
      `;
      document.head.append(style);
    }
    let host = document.getElementById('vxControllerHost');
    if (!host) {
      host = document.createElement('main');
      host.id = 'vxControllerHost';
      host.setAttribute('aria-label', 'VINORYX Manager Controls');
      document.body.append(host);
    }
    if (!frame?.isConnected) {
      frame = document.createElement('iframe');
      frame.id = 'vxControllerFrame';
      frame.title = 'VINORYX Manager Controls';
      frame.setAttribute('aria-label', 'Private Manager Controls');
      frame.setAttribute('allow', 'clipboard-read; clipboard-write; display-capture');
      host.replaceChildren(frame);
    }
    document.title = 'VINORYX | Manager Controls | ' + globalThis.VXSiteBuild;
    return frame;
  }

  function openManagerSurface() {
    const surface = installShell();
    return surface.contentWindow;
  }

  function focusManager() {
    try { window.focus(); frame?.contentWindow?.focus(); } catch (_) {}
  }

  function status(text, needsAction = false) {
    const doc = managerDocument();
    const box = doc?.getElementById('vxCustomerWindowStatus');
    if (!box) return;
    box.textContent = text;
    box.dataset.attention = String(needsAction);
    box.hidden = !text;
    if (needsAction && blocked) {
      const retry = doc.createElement('button');
      retry.type = 'button'; retry.id = 'vxOpenCustomerRecovery';
      retry.textContent = phonePresentation() ? 'Open customer view' : 'Open customer window';
      retry.addEventListener('click', () => openCustomer());
      box.append(retry);
    }
  }

  function openCustomer(options = {}) {
    const customer = projection()?.open?.({preparing: !!options.preparing || presentationPending(), focus: !!options.focus, preserve: !!options.preserve});
    blocked = !customer;
    if (blocked) status(phonePresentation() ? 'Customer view could not open. Try Open customer view again.' : 'Customer window blocked. Open it here, or allow pop-ups for automatic launch.', true);
    else status(projection()?.isEmbedded ? 'Customer view ready · use Back to Manager to return.' : 'Customer window ready · share that window in Zoom.');
    if (customer && !options.focus) focusManager();
    return customer || null;
  }

  async function fitCustomer() {
    const request = ++fitGeneration, startEpoch = epoch(), startLaunch = launchGeneration;
    const child = openCustomer({preserve: true});
    if (!child) return false;
    let fitted = false;
    try { fitted = await projection()?.fit?.(); } catch (_) {}
    if (request !== fitGeneration || epoch() !== startEpoch || launchGeneration !== startLaunch || projection()?.window !== child) return false;
    status(projection()?.isEmbedded ? (fitted ? 'Customer view fits your phone.' : 'Return to Manager and open customer view again.') : fitted ? 'Customer window fitted for TV · share that window in Zoom.' :
      'Restore the customer window from maximized view, then use Fit TV window.', !fitted);
    return !!fitted;
  }

  function imageInput(source) {
    if (!source) return false;
    if (typeof source.type === 'string' && source.type.startsWith('image/')) return true;
    const data = source.clipboardData || source.dataTransfer;
    const files = data?.files || source.target?.files || [];
    if (Array.from(files).some(file => String(file.type || '').startsWith('image/'))) return true;
    return Array.from(data?.items || []).some(item => item.kind === 'file' && String(item.type || '').startsWith('image/'));
  }

  function prepareImport(source) {
    if (!imageInput(source)) return false;
    launchGeneration++;
    captureAwaiting = true;
    openCustomer({preparing: true});
    return true;
  }

  function labelPaste(button) {
    if (!button || clipboardImport?.button === button) return;
    const shortcut = /Mac|iPhone|iPad/.test(globalThis.navigator?.platform || '') ? '⌘V' : 'Ctrl+V';
    // A Manager redraw between pointerdown and click must preserve the chip.
    if (button.textContent !== 'Paste Darwin Screenshot ' + shortcut || !button.querySelector('kbd'))
      button.innerHTML = 'Paste Darwin Screenshot <kbd>' + shortcut + '</kbd>';
    button.title = 'Click to paste a copied screenshot, or press ' + shortcut;
  }

  async function pasteScreenshot(button, doc) {
    if (clipboardImport) return false;
    const clipboard = doc.defaultView?.navigator?.clipboard || globalThis.navigator?.clipboard;
    if (typeof clipboard?.read !== 'function') {
      button.focus();
      status('Click-to-paste is unavailable in this browser. Press Ctrl+V to paste your screenshot, or choose a file.', true);
      return false;
    }
    const request = {button, doc, epoch: epoch()}, wasDisabled = button.disabled;
    const current = () => clipboardImport === request && request.epoch === epoch() && doc === managerDocument();
    clipboardImport = request;
    button.disabled = true;
    button.textContent = 'Reading clipboard…';
    button.setAttribute('aria-busy', 'true');
    try {
      // Start the permission-gated read directly in the click gesture. Read only
      // an image representation; ordinary clipboard text never becomes deal data.
      const items = await clipboard.read();
      if (!current()) return false;
      const item = Array.from(items || []).find(candidate =>
        Array.from(candidate.types || []).some(type => /^image\/(png|jpeg|webp|bmp)$/i.test(type)));
      const type = Array.from(item?.types || []).find(value => /^image\/(png|jpeg|webp|bmp)$/i.test(value));
      if (!item || !type) {
        status('No screenshot found on the clipboard. Copy a screenshot, then click Paste Darwin Screenshot.', true);
        return false;
      }
      const blob = await item.getType(type);
      if (!current()) return false;
      if (!imageInput(blob) || !blob.size) throw new Error('Empty clipboard image');
      if (typeof v34SmartImport !== 'function') throw new Error('Screenshot import is unavailable');
      const file = typeof File === 'function' ? new File([blob], 'clipboard-screenshot.' + type.split('/')[1], {type}) : blob;
      button.textContent = 'Importing screenshot…';
      prepareImport(file);
      // Reuse the native import queue, VIN extraction, undo, and deal safeguards.
      await v34SmartImport(file);
      return true;
    } catch (error) {
      if (!current()) return false;
      const denied = error?.name === 'NotAllowedError' || error?.name === 'SecurityError';
      status(denied ? 'Clipboard access was blocked. Allow clipboard access for VINORYX, or press Ctrl+V to paste the screenshot.' :
        'The screenshot could not be pasted. Copy it again, press Ctrl+V, or choose a file.', true);
      return false;
    } finally {
      if (clipboardImport === request) clipboardImport = null;
      button.disabled = wasDisabled;
      button.removeAttribute('aria-busy');
      labelPaste(button);
    }
  }

  function checkEpoch() {
    const current = epoch();
    if (lastEpoch === undefined) { lastEpoch = current; return false; }
    if (current === lastEpoch) return false;
    lastEpoch = current;
    activeImport = null;
    captureAwaiting = false;
    launchGeneration++;
    projection()?.showStandby?.('Your presentation will appear here.');
    status(projection()?.isOpen ? (projection()?.isEmbedded ? 'Customer view ready for the next deal.' : 'Customer window ready for the next deal.') : '');
    return true;
  }

  const originalLaunch = typeof v44LaunchPresentation === 'function' ? v44LaunchPresentation : null;
  const changedBuildMessage = 'Deal details changed while slides were being prepared. Launch again to show the current details.';
  const busyMessages = new Set([
    'The presentation is still updating. Your current slides are unchanged.',
    'The screenshot is still being read. Your current presentation is unchanged; launch when the import finishes.',
  ]);
  if (typeof v41ManagerMessage === 'function') {
    const previous = v41ManagerMessage;
    globalThis.v41ManagerMessage = function(message, ...args) {
      if (message === changedBuildMessage && launchAttempt?.generation === launchGeneration) launchAttempt.changed = true;
      if (busyMessages.has(message) && launchAttempt?.generation === launchGeneration) launchAttempt.busy = true;
      return previous.call(this, message, ...args);
    };
  }
  const engineBusy = () => (typeof v59QC !== 'undefined' && !!v59QC.importBusy) ||
    (typeof v20Busy !== 'undefined' && !!v20Busy) || (typeof v21CatalogBusy !== 'undefined' && !!v21CatalogBusy) ||
    (typeof v44RefreshBusy !== 'undefined' && !!v44RefreshBusy) || (typeof v41Moving !== 'undefined' && !!v41Moving) ||
    (typeof liveState !== 'undefined' && !!liveState.loading);
  async function runLaunchAttempt(generation) {
    const attempt = {generation, changed: false, busy: false};
    launchAttempt = attempt;
    try { return {result: await originalLaunch.call(window), attempt}; }
    finally { if (launchAttempt === attempt) launchAttempt = null; }
  }
  async function waitForEngine(current, budget) {
    // Share one finite wait budget across native busy responses. The native
    // launch lock can outlast its public busy flags, so always yield once.
    do {
      if (!current() || budget.ticks >= 100) return false;
      budget.ticks++;
      await new Promise(resolve => setTimeout(resolve, 150));
    } while (current() && engineBusy());
    return current();
  }
  async function launch(fromGesture, token = null) {
    const generation = ++launchGeneration, startEpoch = epoch(), importScope = activeImport;
    const failedAtStart = !!importScope?.failed;
    const current = () => generation === launchGeneration && epoch() === startEpoch && activeImport === importScope &&
      !!importScope?.failed === failedAtStart && (!token || activeImport?.token === token);
    if (fromGesture) openCustomer({preparing: true});
    let result = false;
    try {
      if (originalLaunch) {
        const budget = {ticks: 0};
        let rebuilt = false;
        while (current()) {
          const next = await runLaunchAttempt(generation);
          result = next.result;
          if (!current()) return false;
          if (result !== false) break;
          // Retain the click while a native edit/import refresh finishes. A
          // changed-build rejection still gets only one actual fresh rebuild.
          const changed = next.attempt.changed && !rebuilt;
          if (!changed && !next.attempt.busy) break;
          if (changed) rebuilt = true;
          if (next.attempt.busy || engineBusy()) {
            queuedGeneration = generation;
            status('Presentation updating · it will open automatically when ready.');
            if (!await waitForEngine(current, budget)) {
              if (current()) status('The presentation is still updating. Use Launch presentation again when it finishes.', true);
              break;
            }
          }
        }
      }
      if (!current()) return false;
      if (result !== false) {
        if (queuedGeneration === generation) queuedGeneration = null;
        captureAwaiting = false;
        projection()?.sync?.();
        status(phonePresentation() ? (blocked ? 'Presentation ready. Open customer view.' : 'Presentation live · use Previous, Next, or Menu / slides.') : blocked ? 'Presentation ready. Open the customer window to share it.' : 'Presentation live · control slides here.', blocked);
      } else {
        projection()?.showStandby?.('Your presentation will appear here.');
      }
      return result;
    } catch (error) {
      if (!current()) return false;
      projection()?.showStandby?.('Your presentation will appear here.');
      status('Presentation could not open. Use Launch presentation to try again.', true);
      return false;
    } finally {
      if (queuedGeneration === generation) queuedGeneration = null;
    }
  }

  function completeImport(token) {
    const record = token && imports.get(token);
    if (!record || record.done || !record.committed || record.failed || record.epoch !== epoch() || record !== activeImport) return Promise.resolve(false);
    record.done = true;
    return new Promise(resolve => {
      setTimeout(async () => {
        if (record.epoch !== epoch() || record !== activeImport || record.failed) { resolve(false); return; }
        resolve(await launch(false, token));
      }, 0);
    });
  }

  function bind(doc) {
    if (boundDocuments.has(doc)) return;
    boundDocuments.add(doc);
    // Capture at the window, before legacy document handlers can consume paste.
    // Only actual image data reserves a popup; typing/pasting text stays ordinary.
    const captureTarget = doc.defaultView?.addEventListener ? doc.defaultView : doc;
    captureTarget.addEventListener('paste', prepareImport, true);
    captureTarget.addEventListener('drop', event => {
      if (event.target?.closest?.('#vxManagerCapture')) prepareImport(event);
    }, true);
    captureTarget.addEventListener('change', event => {
      if (event.target?.id === 'vxManagerScreenshotFile') prepareImport(event);
    }, true);
    captureTarget.addEventListener('click', event => {
      const element = event.target?.closest?.('button');
      if (!element) return;
      if (element.id === 'vxPasteScreenshot') {
        event.preventDefault(); event.stopImmediatePropagation();
        void pasteScreenshot(element, doc);
      } else if (element.id === 'v38ShowMenu') {
        openCustomer();
      } else if (element.id === 'vxFitCustomerWindow') {
        event.preventDefault(); event.stopImmediatePropagation();
        void fitCustomer();
      } else if (element.id === 'vxCustomerScreenCommand' || element.id === 'vxFocusCustomerView') {
        event.preventDefault(); event.stopImmediatePropagation();
        openCustomer({focus: true});
        if (!presentationPending()) projection()?.sync?.();
      }
    }, true);
  }

  function mount() {
    checkEpoch();
    const doc = managerDocument();
    if (!doc?.body) return;
    doc.title = 'VINORYX | Manager Controls | ' + globalThis.VXSiteBuild;
    const badge = doc.getElementById('vxManagerBuild');
    if (badge) badge.textContent = globalThis.VXSiteBuild;
    labelPaste(doc.getElementById('vxPasteScreenshot'));
    if (!doc.getElementById('vxFitCustomerWindow')) {
      const fitButton = doc.createElement('button');
      fitButton.type = 'button'; fitButton.id = 'vxFitCustomerWindow';
      fitButton.textContent = 'Fit TV window';
      fitButton.title = 'Fit the customer window to widescreen without cropping the slides or camera space';
      doc.getElementById('v38ShowMenu')?.after(fitButton);
    }
    doc.getElementById('vxManagerOpenMode')?.remove();
    // The old command fullscreened the original document, now the controller.
    // Keep its slot useful without taking over the user's ultrawide monitor.
    const fullscreen = doc.getElementById('vxCustomerScreenCommand');
    if (fullscreen) {
      fullscreen.textContent = phonePresentation() ? 'Open customer view' : 'Open customer window';
      fullscreen.title = phonePresentation() ? 'Show the customer presentation here; use Back to Manager to return' : 'Customer presentation fills its own resizable window';
      fullscreen.disabled = false;
    }
    const oldSetup = doc.getElementById('v41Setup');
    if (oldSetup) oldSetup.hidden = true;
    doc.getElementById('vxCustomerScreenNotice')?.setAttribute('hidden', '');
    if (!doc.getElementById('vxControllerManagerStyles')) {
      const style = doc.createElement('style');
      style.id = 'vxControllerManagerStyles';
      style.textContent = `
        body.vx-private #vxManagerOpenMode,body.vx-private #v41Setup,body.vx-private #vxCustomerScreenNotice{display:none!important}
        body.vx-private #vxCustomerWindowStatus{margin:4px 0 0;color:#b8cee3;font:12px/1.4 Arial,sans-serif;white-space:normal}
        body.vx-private #vxCustomerWindowStatus[data-attention=true]{color:#ffd59c}
        body.vx-private #vxOpenCustomerRecovery{margin-left:10px;padding:4px 8px}
        body.vx-private #vxCustomerWindowStatus[hidden]{display:none!important}
      `;
      doc.head.append(style);
    }
    if (!doc.getElementById('vxCustomerWindowStatus')) {
      const note = doc.createElement('div');
      note.id = 'vxCustomerWindowStatus'; note.setAttribute('role', 'status');
      note.setAttribute('aria-live', 'polite'); note.hidden = true;
      doc.querySelector('header')?.append(note);
    }
    bind(doc);
  }

  function boot() {
    if (opening) return false;
    opening = true;
    try {
      installShell();
      if (typeof v38OpenManager === 'function') v38OpenManager();
      mount(); booted = true;
      return !!managerDocument()?.getElementById('v38Summary');
    } catch (_) {
      const host = document.getElementById('vxControllerHost');
      if (host && !managerDocument()?.getElementById('v38Summary')) {
        const retry = document.createElement('button');
        retry.textContent = 'Open Manager Controls';
        retry.addEventListener('click', boot); host.append(retry);
      }
      return false;
    } finally { opening = false; }
  }

  globalThis.VXControllerMain = Object.freeze({
    openManagerSurface, mount, boot, openCustomer, prepareImport, completeImport, focusManager,
    get managerFrame() { return frame; },
    get ready() { return booted; },
    release,
  });

  for (const name of ['v38OpenManager', 'v38RenderManager']) {
    const action = globalThis[name];
    if (typeof action !== 'function') continue;
    globalThis[name] = function (...args) {
      const result = action.apply(this, args); mount(); return result;
    };
  }
  if (originalLaunch) globalThis.v44LaunchPresentation = function () { return launch(true); };
  for (const name of ['v41Navigate', 'v34ReturnToSlides']) {
    const action = globalThis[name];
    if (typeof action !== 'function') continue;
    globalThis[name] = async function (...args) {
      const startEpoch = epoch(), result = await action.apply(this, args);
      if (result !== false && startEpoch === epoch() && !presentationPending()) projection()?.sync?.();
      return result;
    };
  }
  if (typeof v34OpenMenu === 'function') {
    const action = v34OpenMenu;
    globalThis.v34OpenMenu = function (...args) {
      const result = action.apply(this, args); projection()?.schedule?.(); return result;
    };
  }
  if (typeof v34SmartImport === 'function') {
    const action = v34SmartImport;
    globalThis.v34SmartImport = function (file, ...args) {
      if (imageInput(file) && !projection()?.isOpen) prepareImport(file);
      return action.call(this, file, ...args);
    };
  }
  const session = globalThis.VXDealSession;
  if (session) {
    lastEpoch = epoch();
    for (const name of ['begin', 'committed', 'failed', 'finish', 'newDeal', 'restore']) {
      const action = session[name];
      if (typeof action !== 'function') continue;
      session[name] = function (...args) {
        const result = action.apply(this, args), token = args[0];
        if (name === 'begin' && result && typeof result === 'object') {
          captureAwaiting = true;
          const record = {token: result, epoch: epoch(), serial: ++serial, committed: false, failed: false, done: false};
          imports.set(result, record); activeImport = record;
          projection()?.showStandby?.('Preparing your presentation…');
        } else if (name === 'committed') {
          const record = token && imports.get(token); if (record) record.committed = true;
        } else if (name === 'failed') {
          const record = token && imports.get(token);
          if (record) record.failed = true;
          if (record === activeImport) projection()?.showStandby?.('Your presentation will appear here.');
        } else if (name === 'finish') {
          void completeImport(token);
        } else checkEpoch();
        return result;
      };
    }
  }
  // The native New deal button closes over its original session function.
  // Render/open wrappers observe its epoch change immediately, including recall.
  window.addEventListener('pageshow', () => { if (booted) boot(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, {once: true});
  else setTimeout(boot, 0);
})();
