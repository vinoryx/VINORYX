/* Phone presentation surface and touch layout. The existing engine owns all deals. */
(function vinoryxIPhoneApp() {
  'use strict';
  if (globalThis.VXIPhoneApp) return;

  const rootWindow = window, rootDocument = document;
  const documents = new WeakMap(), frames = new WeakSet();
  let queued = false, customerSurface = null;
  const match = query => { try { return !!rootWindow.matchMedia?.(query).matches; } catch (_) { return false; } };
  const narrow = () => match('(max-width: 760px)') || (Number(rootWindow.innerWidth) > 0 && rootWindow.innerWidth <= 760);
  const touch = () => Number(rootWindow.navigator?.maxTouchPoints || globalThis.navigator?.maxTouchPoints || 0) > 0 || match('(pointer: coarse)');
  const phoneScreen = () => {
    const screen = rootWindow.screen || {};
    const width = Number(screen.width || screen.availWidth), height = Number(screen.height || screen.availHeight);
    return touch() && width > 0 && height > 0 && Math.min(width, height) <= 760;
  };
  const phoneLayout = () => narrow() || phoneScreen();
  const shouldUseEmbeddedCustomer = () => phoneLayout() && touch();
  const nextFrame = action => typeof rootWindow.requestAnimationFrame === 'function' ? rootWindow.requestAnimationFrame(action) : rootWindow.setTimeout(action, 0);

  function managerFrame() { return rootDocument.getElementById('vxControllerFrame'); }

  function setPhoneMode(doc, view) {
    const active = phoneLayout();
    if (!doc.documentElement.classList.contains('vx-phone-manager')) doc.documentElement.classList.add('vx-phone-manager');
    if (doc.documentElement.classList.contains('vx-phone-active') !== active) doc.documentElement.classList.toggle('vx-phone-active', active);
    if (active) {
      if (!view.active) view.restoreFixed = doc.documentElement.classList.contains('vx-meeting-fixed');
      // The desktop layout deliberately resets outer scroll. Phone content needs
      // its normal document scroll, so suspend that mode without saving a preference.
      if (doc.documentElement.classList.contains('vx-meeting-fixed')) doc.documentElement.classList.remove('vx-meeting-fixed');
    } else if (view.active && view.restoreFixed) {
      doc.documentElement.classList.add('vx-meeting-fixed');
    }
    view.active = active;
  }

  function installManager(doc) {
    if (!doc?.head || !doc.body?.classList.contains('vx-private')) return;
    let view = documents.get(doc);
    if (!view) {
      view = {active: false, restoreFixed: false};
      documents.set(doc, view);
      doc.defaultView?.addEventListener?.('resize', schedule, {passive: true});
    }
    if (typeof MutationObserver === 'function' && view.root !== doc.documentElement) {
      view.observer?.disconnect(); view.root = doc.documentElement;
      view.observer = new MutationObserver(schedule);
      view.observer.observe(view.root, {childList: true, subtree: true, attributes: true, attributeFilter: ['class']});
    }
    setPhoneMode(doc, view);
    let style = doc.getElementById('vxIPhoneManagerCss');
    if (!style) {
      style = doc.createElement('link'); style.id = 'vxIPhoneManagerCss';
      style.rel = 'stylesheet'; style.href = '/iphone-app.css?v=20261120-iphone-1';
      style.setAttribute('data-vx-controller-only', ''); doc.head.append(style);
    }
    if (!doc.getElementById('vxIPhoneInstallLink')) {
      const parent = doc.getElementById('vxManagerTopline') || doc.querySelector('body > header');
      if (parent) {
        const link = doc.createElement('a'); link.id = 'vxIPhoneInstallLink';
        link.href = '/install'; link.target = '_top'; link.className = 'vx-phone-install';
        link.textContent = 'Install app'; parent.append(link);
      }
    }
    const viewport = doc.querySelector('meta[name="viewport"]');
    if (viewport && !String(viewport.getAttribute('content') || '').includes('viewport-fit=cover')) {
      viewport.setAttribute('content', 'width=device-width, initial-scale=1, viewport-fit=cover');
    } else if (!viewport) {
      const meta = doc.createElement('meta'); meta.name = 'viewport';
      meta.content = 'width=device-width, initial-scale=1, viewport-fit=cover'; doc.head.append(meta);
    }
  }

  function hookRenders() {
    for (const name of ['v38RenderManager', 'v38OpenManager']) {
      const original = globalThis[name];
      if (typeof original !== 'function' || original.vxIPhoneHook) continue;
      const wrapped = function (...args) { const result = original.apply(this, args); mount(); return result; };
      Object.defineProperty(wrapped, 'vxIPhoneHook', {value: true});
      globalThis[name] = wrapped;
    }
  }

  function mount() {
    const installed = rootDocument.getElementById('vxInstalledStatus');
    if (installed && (rootWindow.navigator?.standalone === true || globalThis.navigator?.standalone === true || match('(display-mode: standalone)'))) installed.hidden = false;
    hookRenders();
    const frame = managerFrame();
    if (!frame) return;
    if (!frames.has(frame)) { frames.add(frame); frame.addEventListener('load', schedule); }
    try { installManager(frame.contentDocument || frame.contentWindow?.document); } catch (_) {}
  }

  function schedule() {
    if (queued) return;
    queued = true;
    nextFrame(() => { queued = false; mount(); });
  }

  function openCustomerSurface({onBack, onNext, onPrevious, onMenu, deferShow = false} = {}) {
    if (!shouldUseEmbeddedCustomer()) return null;
    if (customerSurface?.isOpen()) { customerSurface.focus(); return customerSurface; }
    const host = rootDocument.getElementById('vxControllerHost');
    if (!host) return null;
    const manager = managerFrame(), previousFocus = rootDocument.activeElement;
    const previous = manager ? {hidden: manager.hidden, inert: manager.inert, ariaHidden: manager.getAttribute('aria-hidden')} : null;
    const panel = rootDocument.createElement('section'); panel.id = 'vxIPhonePresentation';
    panel.hidden = !!deferShow;
    panel.className = 'vx-phone-presentation'; panel.setAttribute('data-vx-controller-only', '');
    panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-labelledby', 'vxIPhonePresentationTitle');
    const bar = rootDocument.createElement('header'); bar.className = 'vx-phone-presentation-bar';
    const button = (label, action, id) => {
      const node = rootDocument.createElement('button'); node.type = 'button'; node.textContent = label;
      if (id) node.id = id;
      node.addEventListener('click', () => action?.()); return node;
    };
    const back = button('Back to Manager', onBack, 'vxIPhonePresentationBack');
    const heading = rootDocument.createElement('h2'); heading.id = 'vxIPhonePresentationTitle'; heading.textContent = 'Customer view';
    bar.append(back, heading);
    const stage = rootDocument.createElement('div'); stage.className = 'vx-phone-presentation-stage';
    const frame = rootDocument.createElement('iframe'); frame.id = 'vxIPhoneCustomerFrame';
    frame.title = 'VINORYX customer presentation'; frame.setAttribute('aria-label', 'Customer presentation and protection menu');
    stage.append(frame);
    const controls = rootDocument.createElement('nav'); controls.className = 'vx-phone-presentation-controls'; controls.setAttribute('aria-label', 'Presentation controls');
    controls.append(button('Previous', onPrevious, 'vxIPhonePresentationPrevious'), button('Menu / slides', onMenu, 'vxIPhonePresentationMenu'), button('Next', onNext, 'vxIPhonePresentationNext'));
    const note = rootDocument.createElement('p'); note.className = 'vx-phone-presentation-note'; note.textContent = 'Turn your phone sideways for a larger slide.';
    panel.append(bar, stage, controls, note); host.append(panel);
    if (!frame.contentWindow) { panel.remove(); return null; }
    let closed = false, shown = false;
    const handle = {
      window: frame.contentWindow,
      isOpen: () => !closed && panel.isConnected,
      show() {
        if (closed || shown) return;
        shown = true; panel.hidden = false;
        if (manager) { manager.hidden = true; manager.inert = true; manager.setAttribute('aria-hidden', 'true'); }
        handle.focus();
      },
      focus() { nextFrame(() => { if (!closed && shown && panel.isConnected) back.focus?.({preventScroll: true}); }); },
      close() {
        if (closed) return;
        closed = true; panel.remove();
        if (manager && previous) {
          manager.hidden = previous.hidden; manager.inert = previous.inert;
          if (previous.ariaHidden === null) manager.removeAttribute('aria-hidden'); else manager.setAttribute('aria-hidden', previous.ariaHidden);
          try { manager.contentWindow?.focus(); } catch (_) {}
        }
        if (previousFocus?.isConnected && previousFocus !== manager) previousFocus.focus?.({preventScroll: true});
        if (customerSurface === handle) customerSurface = null;
      },
    };
    panel.addEventListener('keydown', event => {
      if (event.key === 'Escape') { event.preventDefault(); onBack?.(); }
      if (event.key === 'Tab') {
        const focusable = [back, frame, ...controls.querySelectorAll('button')];
        const current = rootDocument.activeElement;
        if (event.shiftKey && current === focusable[0]) { event.preventDefault(); focusable.at(-1)?.focus(); }
        else if (!event.shiftKey && current === focusable.at(-1)) { event.preventDefault(); back.focus(); }
      }
    });
    customerSurface = handle;
    if (!deferShow) handle.show();
    return handle;
  }

  // Only intercept the browser's install promotion on the guide itself.
  const installButton = rootDocument.getElementById('vxPromptInstall');
  if (installButton) {
    const status = rootDocument.getElementById('vxInstalledStatus');
    let pendingInstall = null;
    rootWindow.addEventListener('beforeinstallprompt', event => {
      if (match('(display-mode: standalone)') || rootWindow.navigator?.standalone || typeof event.prompt !== 'function') return;
      event.preventDefault();
      pendingInstall = event;
      installButton.hidden = false;
    });
    installButton.addEventListener('click', async () => {
      const event = pendingInstall;
      if (!event) return;
      pendingInstall = null;
      installButton.hidden = true;
      try {
        await event.prompt();
      } catch {
        status.textContent = 'Use the instructions below to add VINORYX to your device.';
        status.hidden = false;
      }
    });
    rootWindow.addEventListener('appinstalled', () => {
      pendingInstall = null;
      installButton.hidden = true;
      status.textContent = 'VINORYX is installed. Open it from your device’s apps.';
      status.hidden = false;
    });
  }

  globalThis.VXIPhoneApp = Object.freeze({mount, shouldUseEmbeddedCustomer, openCustomerSurface});
  rootWindow.addEventListener('resize', schedule, {passive: true});
  rootWindow.addEventListener('pageshow', schedule);
  if (typeof MutationObserver === 'function') {
    const outer = new MutationObserver(schedule);
    outer.observe(rootDocument.documentElement || rootDocument, {childList: true, subtree: true});
  }
  if (rootDocument.readyState === 'loading') rootDocument.addEventListener('DOMContentLoaded', mount, {once: true});
  else mount();
})();
