/* VINORYX R5.10.13 — one buyer identity for the menu and every slide path.
 * Only buyer/co-buyer names enter customer-facing bindings. Contact fields stay
 * in Manager Controls. The original master, artwork and reveal sequence remain
 * authoritative; editing a name redraws its text only, never the whole slide.
 */
(function vinoryxCustomerPersonalization() {
  'use strict';
  if (globalThis.VXCustomerPersonalization || typeof state === 'undefined') return;

  const KEYS = ['customer', 'coBuyer'];
  const BINDINGS = new Set(['BIND_header', 'BIND_customer_line', 'BIND_welcome_customer']);
  const own = (object, key) => Object.prototype.hasOwnProperty.call(object || {}, key);
  const text = value => String(value ?? '').trim().replace(/\s+/g, ' ');
  const form = () => state.form || (state.form = {});
  const facts = () => typeof v34Deal === 'undefined' ? {} : (v34Deal.facts || (v34Deal.facts = {}));
  const epoch = () => globalThis.VXDealSession?.epoch;
  const normalized = value => text(value).toLocaleUpperCase();
  const shapeGroups = new WeakMap();
  let synchronizing = false, refreshing = false, editingName = false, editingLiveName = false;

  function cleanName(value) {
    let name = text(value).replace(/[<>\r\n]/g, ' ').replace(/\b(?:Empty|Null|Not available|Not provided)\b/gi, ' ').replace(/\s+/g, ' ').trim();
    // Darwin may visibly truncate a surname. Keep only complete, readable words;
    // neither the missing suffix nor a previous customer's surname is inferred.
    name = name.replace(/(?:^|\s)\S*(?:\.{2,}|…).*$/, '').trim();
    if (/@|https?:\/\/|\b(?:phone|mobile|telephone|e-?mail)\s*[:=]|(?:\+?\d[\s().-]*){7,}/i.test(name)) return '';
    if (typeof v59PersonDisplay === 'function') return v59PersonDisplay(name).slice(0, 120);
    if (/^(?:unknown|not available|unavailable|pending(?: verification)?|n\/?a|none|null|undefined|empty|your customer|customer name|buyer(?: name)?|co[- ]?buyer(?: name| phone)?|customer|phone|mobile|telephone|e-?mail|[-–—|·•/]+)$/i.test(name)) return '';
    return (typeof canonicalPerson === 'function' ? canonicalPerson(name) : name).slice(0, 120);
  }

  function cleanCapturedName(value) {
    // Exact OCR readings of Darwin's Empty control, only at import boundaries.
    // Do not fuzzy-match names or apply these aliases to a manager's own edit.
    const cleaned = String(value ?? '').replace(/(^|[\s|])(?:Emply|Emptv|Ernpty|Empt\))(?=$|[\s|])/gi, '$1');
    return cleanName(cleaned);
  }

  function buyerFromText(raw) {
    const found = [];
    for (const row of String(raw || '').split(/[\r\n]+/)) {
      const match = row.match(/^\s*(?:Buyer|Customer)(?:\s+name)?\b\s*[:|]?\s*(.*?)(?=\s+\b(?:Vehicle|VIN|Phone|Mobile|Email|Stock|CoBuyer|Co[- ]buyer)\b|$)/i);
      if (!match || !text(match[1])) continue;
      const visible = match[1].replace(/\b(?:Empty|None|Null|N\/?A|Not available|Not provided)\b/gi, ' ').trim();
      const name = cleanCapturedName(visible), partial = /\.{2,}|…/.test(visible);
      if (name && !/^[\p{L}\p{M}'’.,\- ]{1,120}$/u.test(name)) continue;
      if (name && /^(?:first name|last name|first middle last|information|details)$/i.test(name)) continue;
      if (name || partial) found.push({name, partial});
    }
    if (!found.length) return null;
    const names = [...new Set(found.map(item => item.name))];
    return {name: names.length === 1 ? names[0] : '', partial: found.some(item => item.partial)};
  }
  if (typeof v20ParseOCRText === 'function') {
    const previous = v20ParseOCRText;
    globalThis.v20ParseOCRText = function(raw, ...rest) {
      const result = previous.call(this, raw, ...rest), buyer = buyerFromText(raw);
      if (buyer) {
        result.customer = buyer.name;
        if (buyer.partial) result.customerPartial = buyer.name;
        else delete result.customerPartial;
      } else if (result.customer) {
        // The legacy word-boundary matcher also sees "Buyer" in "Co-buyer".
        // A co-buyer-only crop cannot introduce a primary buyer.
        const coRows = String(raw || '').split(/[\r\n]+/).filter(row => /^\s*Co[- ]?Buyer\b(?!\s+Phone)/i.test(row));
        const mistaken = coRows.some(row => cleanName(row.replace(/^\s*Co[- ]?Buyer\b\s*[:|]?\s*/i, '').replace(/\s+\b(?:Vehicle|VIN|Phone|Mobile|Email)\b.*$/i, '')) === cleanName(result.customer));
        if (mistaken) { delete result.customer; delete result.customerPartial; }
      }
      for (const key of [...KEYS, 'customerPartial']) if (own(result, key)) result[key] = cleanCapturedName(result[key]);
      return result;
    };
  }
  function cleanCapturedNames(read) {
    if (!read || typeof read !== 'object') return read;
    for (const target of [read.facts, read.fields]) {
      if (!target) continue;
      for (const key of KEYS) if (own(target, key)) target[key] = cleanCapturedName(target[key]);
    }
    return read;
  }
  // The full-screen spatial pass runs after the text parser and can replace its
  // buyer with the raw "Customer:" cell. Normalize that final evidence too.
  if (typeof vxApplyVehicleRows === 'function') {
    const previous = vxApplyVehicleRows;
    globalThis.vxApplyVehicleRows = function(read, ...rest) {
      const result = previous.call(this, read, ...rest);
      cleanCapturedNames(read);
      return result;
    };
  }
  if (typeof v58ExtractDeal === 'function') {
    const previous = v58ExtractDeal;
    globalThis.v58ExtractDeal = function(...args) {return cleanCapturedNames(previous.apply(this, args));};
  }

  function differentIdentity(left, right) {
    return ['vin', 'stock', 'darwinDealNumber'].some(key => text(left?.[key]) && text(right?.[key]) && normalized(left[key]) !== normalized(right[key]));
  }

  function identity() {
    const f = form(), a = facts(), manual = f._vxManualFields || {};
    const different = differentIdentity(f, a);
    const established = ['vin', 'stock', 'darwinDealNumber', 'customer'].some(key => text(a[key]));
    const value = key => {
      if (!different && own(manual, key)) return cleanName(manual[key]);
      if (own(a, key)) return cleanName(a[key]);
      // A different/missing buyer on a newly identified deal cannot borrow the
      // previous form's customer, even when the screenshot has no readable VIN.
      return different || established ? '' : cleanName(f[key]);
    };
    const customer = value('customer'), coBuyer = value('coBuyer');
    const names = [customer, coBuyer && normalized(coBuyer) !== normalized(customer) ? coBuyer : ''].filter(Boolean).join(' & ');
    return {customer, coBuyer, names};
  }

  function importing() {
    return typeof v59QC !== 'undefined' && v59QC.importBusy || typeof v20Busy !== 'undefined' && v20Busy || typeof v49Restoring !== 'undefined' && v49Restoring;
  }

  function synchronize(force = false) {
    const value = identity();
    if (synchronizing || !force && importing()) return value;
    synchronizing = true;
    try {
      const f = form(), a = facts();
      for (const key of KEYS) { f[key] = value[key]; a[key] = value[key]; }
      // The legacy collector reads the hidden setup inputs. Keep those inputs
      // current so building the presentation cannot erase a captured name.
      for (const key of KEYS) {
        const input = document.getElementById('fld_' + key);
        if (input && input !== document.activeElement) input.value = value[key];
      }
      for (const input of document.querySelectorAll?.('[data-snip-field]') || []) {
        if (KEYS.includes(input.dataset.snipField) && input !== document.activeElement) input.value = value[input.dataset.snipField];
      }
      return value;
    } finally { synchronizing = false; }
  }

  function presentationIdentity(f) {
    const current = synchronize();
    // An old, still-finishing render is never relabelled as the next customer.
    return f && differentIdentity(f, {...form(), ...facts()}) ? {customer: '', coBuyer: '', names: ''} : current;
  }

  function vehicleLabel(f) {
    const make = text(f?.make), model = text(f?.model);
    return [text(f?.year), make && (typeof canonicalMakeDisplay === 'function' ? canonicalMakeDisplay(make) : make),
      model && (typeof canonicalModel === 'function' ? canonicalModel(model, make) : model),
      typeof canonicalTrim === 'function' ? canonicalTrim(f?.trim) : text(f?.trim)].filter(Boolean).join(' ');
  }

  function personalizeCalculation(c, f, value = presentationIdentity(f)) {
    if (!c) return c;
    c.customer = value.names;
    if (c.replacements) {
      c.replacements.BIND_header = [c.vehicle || vehicleLabel(f), value.names].filter(Boolean).join(' • ');
      c.replacements.BIND_customer_line = value.names ? 'Prepared for: ' + value.names : 'Prepared for your delivery';
      c.replacements.BIND_welcome_customer = c.replacements.BIND_customer_line;
    }
    return c;
  }

  function bindingValue(name) {
    const f = typeof liveState !== 'undefined' && liveState.f && Object.keys(liveState.f).length ? liveState.f : form();
    const value = presentationIdentity(f);
    return name === 'BIND_header' ? [vehicleLabel(f), value.names].filter(Boolean).join(' • ') : value.names ? 'Prepared for: ' + value.names : 'Prepared for your delivery';
  }

  const nativeDrawShape = typeof liveDrawShape === 'function' ? liveDrawShape : null;
  if (nativeDrawShape) globalThis.liveDrawShape = function(svg, shape, ...rest) {
    const name = typeof shapeName === 'function' ? shapeName(shape) : '';
    if (!BINDINGS.has(name)) return nativeDrawShape.call(this, svg, shape, ...rest);
    setShape(shape, bindingValue(name));
    const group = liveSvg('g', {'data-vx-customer-binding': name});
    shapeGroups.set(group, {shape, rest});
    svg.appendChild(group);
    return nativeDrawShape.call(this, group, shape, ...rest);
  };

  if (typeof calc === 'function') {
    const previous = calc;
    globalThis.calc = function(f, ...rest) {
      const value = presentationIdentity(f);
      f.customer = value.customer; f.coBuyer = value.coBuyer;
      return personalizeCalculation(previous.call(this, f, ...rest), f, value);
    };
  }

  if (typeof v32OverviewMarkup === 'function') {
    const previous = v32OverviewMarkup;
    globalThis.v32OverviewMarkup = function(meta, f, c, ...rest) {
      const value = presentationIdentity(f);
      const markup = previous.call(this, meta, {...f, customer: value.names}, {...c, customer: value.names}, ...rest);
      // This is the existing name line, below the vehicle at the top right.
      return markup.replace(/<text x="1530" y="82"(?=\s|>)/, '<text data-vx-customer-name="overview" x="1530" y="82"');
    };
  }

  function addFallbackName(svg) {
    const value = presentationIdentity(typeof liveState !== 'undefined' ? liveState.f : null);
    const existing = svg.querySelector?.('[data-vx-customer-name="fallback"]');
    if (existing) { existing.textContent = value.names ? 'Prepared for: ' + value.names : ''; return svg; }
    const width = Number(typeof liveState !== 'undefined' && liveState.slideSize?.w) || 13.333333;
    const node = liveSvg('text', {x: width - .55, y: .49, 'text-anchor': 'end', 'font-family': 'Segoe UI, Arial, sans-serif',
      'font-size': 12 / 72, 'font-weight': 500, fill: '#647389', 'data-vx-customer-name': 'fallback'});
    node.textContent = value.names ? 'Prepared for: ' + value.names : '';
    svg.appendChild(node);
    return svg;
  }
  for (const name of ['v21RenderCatalogSlide', 'v21RenderCustomProductSlide']) {
    const previous = globalThis[name];
    if (typeof previous === 'function') globalThis[name] = function(...args) { return addFallbackName(previous.apply(this, args)); };
  }

  function refreshPresentation(force = false) {
    if (refreshing || !force && importing()) return;
    refreshing = true;
    try {
      const value = synchronize(force);
      if (typeof liveState === 'undefined' || differentIdentity(liveState.f, {...form(), ...facts()})) return;
      if (liveState.f) for (const key of KEYS) liveState.f[key] = value[key];
      personalizeCalculation(liveState.c, liveState.f || form(), value);
      if (liveState.vxLaunchKey && liveState.f && globalThis.VXPresentationLaunch?.identity) {
        // Only the names in the actual deck snapshot changed. Other stale deck
        // fields still fail the native current-deck identity comparison.
        liveState.vxLaunchKey = VXPresentationLaunch.identity(liveState.f);
      }
      const frame = document.getElementById('liveSlideFrame');
      for (const group of frame?.querySelectorAll('[data-vx-customer-binding]') || []) {
        const record = shapeGroups.get(group);
        if (!record) continue;
        const next = bindingValue(group.dataset.vxCustomerBinding);
        if (typeof readShape === 'function' && readShape(record.shape) === next) continue;
        setShape(record.shape, next);
        group.replaceChildren();
        nativeDrawShape(group, record.shape, ...record.rest);
      }
      for (const node of frame?.querySelectorAll('[data-vx-customer-name]') || []) {
        const next = node.dataset.vxCustomerName === 'fallback' ? (value.names ? 'Prepared for: ' + value.names : '') : value.names;
        if (node.textContent !== next) node.textContent = next;
      }
    } finally { refreshing = false; }
  }

  // Name edits are immediate and do not restart the current animation or switch
  // the customer's selected slide/menu. All subsequent renders bind fresh names.
  if (typeof v41RefreshDeckInPlace === 'function') {
    const previous = v41RefreshDeckInPlace;
    globalThis.v41RefreshDeckInPlace = function(...args) {
      if (editingName) { refreshPresentation(); return Promise.resolve(true); }
      return previous.apply(this, args);
    };
  }
  if (typeof v41SetContact === 'function') {
    const previous = v41SetContact;
    globalThis.v41SetContact = function(key, value, ...rest) {
      if (!KEYS.includes(key)) return previous.call(this, key, value, ...rest);
      const clean = cleanName(value);
      globalThis.VXDealSession?.mark?.(key, clean);
      const wasEditing = editingName;
      editingName = true;
      try {
        const result = previous.call(this, key, clean, ...rest);
        synchronize(); refreshPresentation();
        if (typeof v49ScheduleSave === 'function') v49ScheduleSave();
        return result;
      } finally { editingName = wasEditing; }
    };
  }
  if (typeof v46ScheduleVisibleSlides === 'function') {
    const previous = v46ScheduleVisibleSlides;
    globalThis.v46ScheduleVisibleSlides = function(...args) {
      if (editingLiveName) {refreshPresentation(); return;}
      return previous.apply(this, args);
    };
  }
  if (typeof v46LiveSetInput === 'function') {
    const previous = v46LiveSetInput;
    globalThis.v46LiveSetInput = function(event, ...rest) {
      const input = event?.target, key = input?.dataset?.v41Contact;
      if (!KEYS.includes(key) || input.tagName !== 'INPUT' || input.type === 'checkbox' || !input.closest?.('#v41ContactFields')) {
        return previous.call(this, event, ...rest);
      }
      // Manager's own document captures input/change before the older contact
      // setter. Mark this edit before its menu render can restore an older
      // manual value; the focused iframe input remains in place while typing.
      globalThis.VXDealSession?.mark?.(key, cleanName(input.value));
      const wasEditing = editingName, wasLive = editingLiveName;
      editingName = true; editingLiveName = true;
      try {
        const result = previous.call(this, event, ...rest);
        if (result) {
          synchronize(); refreshPresentation();
          if (typeof v49ScheduleSave === 'function') v49ScheduleSave();
        }
        return result;
      } finally {editingName = wasEditing; editingLiveName = wasLive;}
    };
  }

  if (typeof collectForm === 'function') {
    const previous = collectForm;
    globalThis.collectForm = function(...args) {
      synchronize();
      const result = previous.apply(this, args), value = synchronize();
      for (const key of KEYS) result[key] = value[key];
      return result;
    };
  }
  for (const name of ['v34SyncCoreDealData', 'v38RenderMenu', 'v38RenderManager', 'v49Snapshot']) {
    const previous = globalThis[name];
    if (typeof previous === 'function') globalThis[name] = function(...args) {
      synchronize();
      const result = previous.apply(this, args);
      if (name === 'v38RenderMenu') refreshPresentation();
      return result;
    };
  }
  if (typeof v59MenuIdentity === 'function') {
    const previous = v59MenuIdentity;
    globalThis.v59MenuIdentity = function(...args) {
      const value = synchronize(), result = previous.apply(this, args);
      return {...result, names: value.names};
    };
  }
  if (globalThis.VXDealSession?.committed) {
    const session = VXDealSession, previous = session.committed;
    session.committed = function(token, ...args) {
      if (token && token.epoch !== epoch()) return previous.call(this, token, ...args);
      synchronize(true);
      const result = previous.call(this, token, ...args);
      refreshPresentation(true);
      return result;
    };
  }

  globalThis.VXCustomerPersonalization = Object.freeze({cleanName, identity, synchronize, refreshPresentation});
  synchronize();
})();
