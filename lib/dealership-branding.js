/* VINORYX R5.10.24 — current-deal branded dealership lines on slides and menu.
 * This is a display binding only. The dealership resolver remains authoritative;
 * the presentation master, manufacturer artwork and deal accounting are untouched.
 */
(function vinoryxDealershipBranding() {
  'use strict';
  if (globalThis.VXDealershipBranding) return;

  const clean = value => String(value ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().replace(/\s+/g, ' ');
  const placeholder = /^(?:not confirmed|unknown|unavailable|not available|not provided|pending(?: verification)?|n\/?a|none|null|undefined|empty|dealership(?: name)?|store(?: name)?|[-–—.]+)$/i;
  const group1 = /\bgroup\s*(?:1|one)\b/gi;
  const brandedLabels = new WeakMap();
  let painting = false;

  function currentName(presentation = true) {
    try {
      // An old deck must never acquire the next deal's dealership identity.
      if (presentation && typeof liveState !== 'undefined') {
        if (liveState?.steps?.[0]?.introOnly) return '';
        const liveEpoch = liveState?.vxDealEpoch, epoch = globalThis.VXDealSession?.epoch;
        if (liveEpoch !== undefined && epoch !== undefined && liveEpoch !== epoch) return '';
      }
      const record = globalThis.VXDealerIdentity?.snapshot?.();
      if (record?.conflict) return '';
      const usable = value => {const name = clean(value); return name && name.length <= 140 && !placeholder.test(name) ? name : '';};
      const resolved = usable(record?.name);
      if (resolved) return resolved;
      const f = typeof state !== 'undefined' ? state.form || {} : {};
      const a = typeof v34Deal !== 'undefined' ? v34Deal.facts || {} : {};
      // The Manager already shows this captured name while its store number is
      // unresolved. Keep that same name under the emblem; a missing directory
      // match must not erase the current deal's dealership from the customer.
      // Do not use last-store caches or infer a dealer from the vehicle make.
      if ([a.vxStoreMatchReview, f.vxStoreMatchReview].some(value => /conflicting|more than one/i.test(clean(value)))) return '';
      const ids = [a.darwinStoreId, f.darwinStoreId].map(clean).filter(Boolean);
      if (new Set(ids.map(value => value.toUpperCase())).size > 1) return '';
      const manual = usable(f._vxManualFields?.dealershipName);
      if (manual) return manual;
      const captured = [a.vxCapturedStoreName, f.vxCapturedStoreName].map(usable).filter(Boolean);
      if (new Set(captured.map(value => value.toLocaleLowerCase())).size > 1) return '';
      return captured[0] || '';
    } catch (_) { return ''; }
  }

  function style() {
    if (document.getElementById('vxDealershipBrandingStyle')) return;
    const node = document.createElement('style'); node.id = 'vxDealershipBrandingStyle';
    node.textContent = `
#liveSlideFrame>#vxOemClean>[data-vx-dealer-name]{position:absolute;left:50%;top:calc(100% + 4px);transform:translateX(-50%);display:block;box-sizing:border-box;width:200%;max-width:none;margin:0;padding:0;text-align:center;color:#52677d;font:600 clamp(9px,.95vw,16px)/1.2 Arial,Helvetica,sans-serif;letter-spacing:.015em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none}
#liveSlideFrame>#vxOemClean>[data-vx-dealer-name][hidden]{display:none!important}
#liveSlideFrame>#vxOemClean>[data-vx-dealer-name]>.vx-dealer-group1-logo{display:inline-block!important;vertical-align:-.14em;width:auto!important;height:1em!important;max-width:none!important;max-height:none!important;margin:0 .12em 0 0;padding:0!important;border:0!important;border-radius:0!important;background:transparent!important;object-fit:contain;filter:url(#vx-dealer-group1-clear)!important;mix-blend-mode:normal!important}
#v34Menu #vxDealerMenuName>.vx-dealer-group1-logo{display:inline-block!important;vertical-align:-.14em;width:auto!important;height:1em!important;max-width:none!important;max-height:none!important;margin:0 .12em 0 0;padding:0!important;border:0!important;border-radius:0!important;background:transparent!important;object-fit:contain;filter:url(#vx-menu-group1-clear)!important;mix-blend-mode:normal!important}
`;
    document.head.appendChild(node);
  }

  function renderName(label, name) {
    // Reuse the approved Group 1 artwork already loaded by the presentation.
    // Plain text nodes preserve the remaining dealer name without HTML parsing.
    const source = document.querySelector('img.vx-group1-logo')?.getAttribute('src') || '';
    const matches = [...name.matchAll(group1)];
    const artwork = /^data:image\/(?:png|jpeg|webp);base64,/i.test(source) ? source : '';
    if (!matches.length || !artwork) {
      if (label.textContent !== name || label.querySelector('.vx-dealer-group1-logo')) label.textContent = name;
      label.removeAttribute('role'); label.removeAttribute('aria-label');
      brandedLabels.delete(label);
      return;
    }
    const prior = brandedLabels.get(label);
    // Native identity repaint may have replaced our children with plain text.
    // Check retained nodes as well as the name before skipping a repaint.
    if (prior?.name === name && prior.artwork === artwork && prior.images.every(image => image.parentElement === label)) return;
    label.textContent = '';
    const images = [];
    let offset = 0;
    for (const match of matches) {
      if (match.index > offset) label.appendChild(document.createTextNode(name.slice(offset, match.index)));
      const image = document.createElement('img');
      image.className = 'vx-dealer-group1-logo';
      image.setAttribute('src', artwork); image.setAttribute('alt', ''); image.setAttribute('aria-hidden', 'true');
      image.draggable = false;
      label.appendChild(image); images.push(image);
      offset = match.index + match[0].length;
    }
    if (offset < name.length) label.appendChild(document.createTextNode(name.slice(offset)));
    label.setAttribute('role', 'img'); label.setAttribute('aria-label', name);
    brandedLabels.set(label, {name, artwork, images});
  }

  function refresh() {
    if (painting) return;
    painting = true;
    try {
      style();
      const host = document.getElementById('vxOemClean');
      globalThis.VXGroup1Logo?.install(document,host,'vx-dealer-group1-clear');
      globalThis.VXGroup1Logo?.install(document,document.getElementById('v34Menu'),'vx-menu-group1-clear');
      // Reuse the native label so its retained OEM host stays intact at every
      // reveal. A browser resize only scales this line; no deck rebuild occurs.
      let label = host?.querySelector('[data-vx-dealer-name]');
      if (host && !label) {
        label = document.createElement('small'); label.dataset.vxDealerName = '';
        host.appendChild(label);
      }
      if (label) {
        const name = currentName();
        label.id = 'vxSlideDealershipName';
        renderName(label, name);
        if (label.title !== name) label.title = name;
        label.hidden = !name;
      }
      const menuLabel = document.getElementById('vxDealerMenuName');
      if(menuLabel) {
        const name=currentName(false);
        renderName(menuLabel,name);
        menuLabel.title=name;menuLabel.hidden=!name;
      }
      const vehicle=document.getElementById('v34MenuVehicle');
      if(vehicle && globalThis.VXOpeningCover?.yearMakeModel) {
        const f={...(typeof state!=='undefined'?state.form:{}),...(typeof v34Deal!=='undefined'?v34Deal.facts:{})};
        const name=globalThis.VXOpeningCover.yearMakeModel(f);
        if(vehicle.textContent!==name) vehicle.textContent=name;
      }
    } finally { painting = false; }
  }

  for (const name of ['liveSetStep', 'v38RenderMenu', 'v38RenderManager', 'v38OpenManager', 'v41AfterImport']) {
    const previous = globalThis[name];
    if (typeof previous !== 'function') continue;
    globalThis[name] = function(...args) {
      const result = previous.apply(this, args);
      refresh();
      return result;
    };
  }

  globalThis.VXDealershipBranding = Object.freeze({version: 'R5.10.20', currentName, refresh});
  refresh();
})();
