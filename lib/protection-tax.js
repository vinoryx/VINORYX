/* Apply reviewed product taxability without changing the approved tax rate.
 * The existing calculator, checkbox and deal snapshot remain authoritative. */
(function vinoryxProtectionTax() {
  'use strict';
  if (globalThis.VXProtectionTax || typeof v47EnsureTax !== 'function' || typeof v34Deal === 'undefined') return;
  const corpus = globalThis.VXProtectionTaxRules;
  if (!corpus?.states) return;
  const recordKey = 'vxProtectionTax';
  const documents = new WeakSet();
  const originalEnsure = v47EnsureTax;
  let applying = false, painting = false, lastContext = null;
  const text = value => String(value ?? '').trim();
  const normalize = value => text(value).toUpperCase().replace(/[^A-Z0-9]/g, '');
  const stateAliases = new Map(Object.entries(corpus.states).flatMap(([code, row]) => [[normalize(code), code], [normalize(row.name), code]]));
  stateAliases.set('WASHINGTONDC', 'DC');
  const validState = value => stateAliases.get(normalize(value)) || '';
  const form = () => typeof state === 'undefined' ? {} : state.form || {};
  const facts = () => v34Deal.facts || (v34Deal.facts = {});
  const rows = () => Array.isArray(v34Deal.products) ? v34Deal.products : [];
  const mode = () => text(form().dealtype || 'FINANCE').toUpperCase();
  const own = (value, key) => Object.prototype.hasOwnProperty.call(value || {}, key);
  function identity() {
    const f = facts(), s = form();
    return {vin: normalize(s.vin || f.vin), stock: normalize(s.stock || f.stock),
      deal: normalize(f.darwinDealNumber || s.darwinDealNumber), store: normalize(f.darwinStoreId || s.darwinStoreId)};
  }
  function record() {
    const f = facts(), now = identity();
    let saved = f[recordKey];
    const conflict = saved?.identity && Object.keys(now).some(k => now[k] && saved.identity[k] && now[k] !== saved.identity[k]);
    if (!saved || saved.version !== 1 || conflict) {
      saved = f[recordKey] = {version: 1, identity: now, overrides: {}, decisions: {}, stateOverride: '', stateChosen: false, migrated: false};
    } else for (const k of Object.keys(now)) if (now[k] && !saved.identity[k]) saved.identity[k] = now[k];
    return saved;
  }
  function category(p) {
    const name = text(p?.name).toLowerCase().replace(/[^a-z0-9]+/g, ' ');
    const canonical = value => {
      const key = text(value).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
      if (corpus.categories.includes(key)) return key;
      if (key === 'combo') return 'appearance';
      return /^(?:esc|vsa|service|service contract|service agreement|vehicle service contract|extended service contract|extended warranty)$/.test(key) ? 'vsc' : '';
    };
    // The configured 1Care is a maintenance plan. Other explicitly confirmed
    // product mappings take precedence over a word left in a legacy display name.
    if (/\b1\s*care\b|\bone\s*care\b/.test(name)) return 'maintenance';
    const explicit = canonical(p?.v38GroupOverride);
    if (explicit) return explicit;
    try {
      const learned = globalThis.VXProductKnowledge?.classify?.(p?.name);
      if (learned?.mapped && !learned.ambiguous) return canonical(learned.mappingCategory || learned.category);
      if (learned?.ambiguous) return '';
    } catch (_) { /* Native classification remains available. */ }
    if (/\b(?:vsc|esc|vsa)\b/.test(name) && /\b(?:gap|maintenance|dent|ding|tire|tyre|wheel|key)\b/.test(name)) return '';
    if (/\b(?:gap|guaranteed asset protection|debt cancellation)\b/.test(name)) return 'gap';
    if (/\b1\s*care\b|\bone\s*care\b|maintenance|prepaid.*service/.test(name)) return 'maintenance';
    if (/resist\s*all|paint.*fabric|appearance|ceramic|sealant|sealcoat/.test(name)) return 'appearance';
    if (/dent|ding|paintless/.test(name)) return 'dent';
    if (/road.*hazard|tire|tyre|wheel/.test(name)) return 'tire';
    if (/\bkey\b|keyfetch|remote/.test(name)) return 'key';
    if (/\b(?:vsc|esc|vsa)\b|\b(?:vehicle|extended) service (?:contract|agreement)\b|\bservice (?:contract|agreement)\b|\bextended warranty\b/.test(name)) return 'vsc';
    try {
      const group = typeof v38Group === 'function' ? v38Group(p) : p?.category;
      return canonical(group) || canonical(p?.category);
    } catch (_) { return ''; }
  }
  function productKey(p) {
    // Same-name contracts can be distinct offers. The native importer preserves
    // source keys and supplies an explicit remap for replaced row identifiers.
    if (!p.vxTaxOfferKey) p.vxTaxOfferKey = p.v59SourceKey ? 'source:' + p.v59SourceKey : 'offer:' + text(p.id);
    return category(p) + '|' + p.vxTaxOfferKey;
  }
  function jurisdiction(meta = record()) {
    const f = facts(), s = form();
    if (meta.stateChosen) return {state: validState(meta.stateOverride), source: 'Manager selected', conflict: false};
    const buyerRaw = own(s._vxManualFields, 'state') ? s._vxManualFields.state : f.state || s.state;
    const buyer = validState(buyerRaw);
    const store = normalize(f.darwinStoreId || s.darwinStoreId);
    const directory = typeof v57Directory !== 'undefined' && Array.isArray(v57Directory) ? v57Directory : [];
    const matched = store ? directory.filter(row => normalize(row?.id) === store) : [];
    const dealerStates = [...new Set(matched.map(row => validState(row.state)).filter(Boolean))];
    const dealerRaw = f.dealershipState || s.dealershipState;
    const dealer = dealerStates.length === 1 ? dealerStates[0] : validState(dealerRaw);
    const directoryConflict = dealerStates.length > 1;
    if (directoryConflict) return {state: buyer || '', source: 'Store directory states disagree', conflict: true,
      note: 'The selected store has conflicting directory states. Confirm the tax jurisdiction in the State field.'};
    if (text(buyerRaw) && !buyer || !dealerStates.length && text(dealerRaw) && !validState(dealerRaw)) {
      return {state: buyer || dealer || '', source: 'Captured state needs review', conflict: true,
        note: 'A captured state is unrecognized. Confirm the tax jurisdiction in the State field.'};
    }
    // Different buyer/store states are a sourcing question, not a reason to
    // silently select whichever address happened to arrive last in OCR.
    if (buyer && dealer && buyer !== dealer) return {state: validState(v47Tax.state) || dealer, source: 'Buyer ' + buyer + ' · store ' + dealer, conflict: true};
    const selected = buyer || dealer || validState(v47Tax.state);
    return {state: selected, source: buyer ? 'Captured deal state' : dealerStates.length === 1 ? 'Matched store directory' : dealer ? 'Store state' : selected ? 'Existing deal state' : 'State needed', conflict: false};
  }
  function decisionKey(p, stateCode) { return stateCode + '|' + mode() + '|' + productKey(p); }
  function ruleFor(p, place = jurisdiction()) {
    const group = category(p), stateRules = corpus.states[place.state], rule = stateRules?.rules[group];
    let note = rule?.note || 'No verified automatic rule for this product and state.';
    let taxable = typeof rule?.taxable === 'boolean' ? rule.taxable : null;
    if (!place.state) {taxable = null; note = 'Select the applicable state in Product tax settings.';}
    else if (place.conflict) {taxable = null; note = place.note || 'Buyer and store states differ. Confirm the tax jurisdiction in the State field.';}
    else if (!(rule?.appliesTo || []).includes(mode())) {taxable = null; note = mode() === 'LEASE' ? 'Lease tax treatment requires the dealer-approved setting.' : 'No automatic rule for this transaction type.';}
    else if (p.mandatory === true || p.bundled === true || p.taxExempt === true || form().taxExempt === true || facts().taxExempt === true) {
      taxable = null; note = 'A mandatory/bundled product or transaction exemption requires the dealer-approved setting.';
    } else if (rule?.productScope === 'appliedAppearanceProduct' && !/resist\s*all|ceramic|sealant|sealcoat|paint.*fabric|coating/i.test(p.name || '')) {
      taxable = null; note = 'Confirm whether this appearance plan includes an applied physical product.';
    } else if (rule?.productScope === 'gapWaiver' && (!/waiver|debt[ -]?cancellation/i.test([p.name,p.description,p.sourceDescription].filter(Boolean).join(' ')) || /insurance\s+policy/i.test([p.name,p.description].join(' ')))) {
      taxable = null; note = 'GAP waiver and true insurance treatment differ. Verify the selected GAP contract.';
    }
    const sources = (rule?.sourceIds || []).map(i => stateRules?.sources[i]).filter(s => s?.url);
    return {state: place.state, category: group, taxable, status: taxable === null ? 'review' : 'auto', note, sources, checkedAt: corpus.checkedAt};
  }
  function synchronize() {
    if (applying) return;
    applying = true;
    try {
      const currentFacts = facts(), currentIdentity = identity(), beforeTax = v47Tax;
      const sameContext = lastContext?.facts === currentFacts && lastContext.epoch === globalThis.VXDealSession?.epoch &&
        !Object.keys(currentIdentity).some(key => currentIdentity[key] && lastContext.identity[key] && currentIdentity[key] !== lastContext.identity[key]);
      originalEnsure();
      // The native tax key is VIN/stock only. Filling a previously missing VIN
      // must not discard approved tax settings on the exact same active deal.
      // A new facts object, changed session, or conflicting identity still resets.
      if (sameContext && beforeTax !== v47Tax) {
        for (const key of ['state', 'rate', 'rateEdited', 'included']) v47Tax[key] = beforeTax[key];
        v47Tax.flags = new Map(beforeTax.flags || []);
      }
      if (lastContext?.facts === currentFacts && currentIdentity.store && lastContext.identity.store && currentIdentity.store !== lastContext.identity.store) {
        v47Tax.rate = null; v47Tax.rateEdited = false;
      }
      const meta = record(), place = jurisdiction(meta);
      if (place.state && v47Tax.state !== place.state) {
        v47Tax.state = place.state;
        // An approved rate for one jurisdiction must not become another's rate.
        v47Tax.rate = null; v47Tax.rateEdited = false;
      }
      for (const p of rows()) {
        const key = decisionKey(p, place.state), previous = meta.decisions[key];
        if (!own(meta.overrides, key)) {
          // A product's saved category can be corrected without turning an
          // explicit same-deal checkbox choice back into an automatic choice.
          const prefix = place.state + '|' + mode() + '|', suffix = '|' + p.vxTaxOfferKey;
          const prior = Object.entries(meta.overrides).filter(([old]) => old.startsWith(prefix) && old.endsWith(suffix));
          const values = [...new Set(prior.map(([, value]) => value))];
          if (values.length === 1) meta.overrides[key] = values[0];
        }
        // Existing saved checkbox choices predate this addon and are explicit
        // manager input. Preserve those once, rather than retroactively replacing.
        if (!meta.migrated && !previous && !p.vxTaxDecision && typeof p.v47Taxable === 'boolean') {
          meta.overrides[key] = p.v47Taxable;
        }
        const rule = ruleFor(p, place), manual = own(meta.overrides, key);
        const result = manual ? {...rule, status: 'manual', taxable: meta.overrides[key], note: 'Your tax checkbox selection takes priority. ' + rule.note} : rule;
        if (result.taxable === null) {
          delete p.v47Taxable; v47Tax.flags.delete(String(p.id));
        } else {
          p.v47Taxable = result.taxable; v47Tax.flags.set(String(p.id), result.taxable);
        }
        p.vxTaxDecision = {state: place.state, mode: mode(), category: result.category, status: result.status, taxable: result.taxable, version: corpus.version};
        meta.decisions[key] = {product: productKey(p), status: result.status, taxable: result.taxable};
      }
      meta.migrated = true;
      meta.lastState = place.state;
      lastContext = {facts: currentFacts, identity: currentIdentity, epoch: globalThis.VXDealSession?.epoch};
    } finally { applying = false; }
  }
  function setManual(p, checked, refresh = true) {
    if (!p) return false;
    synchronize();
    const meta = record(), place = jurisdiction(meta);
    meta.overrides[decisionKey(p, place.state)] = checked === true;
    synchronize();
    if (refresh) update();
    return true;
  }
  function useAutomatic(p) {
    if (!p) return false;
    const meta = record(), place = jurisdiction(meta), key = decisionKey(p, place.state);
    const prefix = place.state + '|' + mode() + '|', suffix = '|' + p.vxTaxOfferKey;
    for (const old of Object.keys(meta.overrides)) if (old === key || old.startsWith(prefix) && old.endsWith(suffix)) delete meta.overrides[old];
    // Keep the decision record so a deliberate reset cannot be reclassified as
    // a pre-addon manual choice when the native checkbox value is still present.
    meta.decisions[key] = {product: productKey(p), status: 'auto', taxable: null};
    synchronize(); update(); return true;
  }
  function setState(value, refresh = true) {
    const meta = record(), selected = validState(value);
    meta.stateOverride = selected; meta.stateChosen = !!selected;
    if (selected && selected !== v47Tax.state) {v47Tax.rate = null; v47Tax.rateEdited = false;}
    if (selected) v47Tax.state = selected;
    synchronize(); if (refresh) update();
  }
  function update() {
    if (typeof v38Update === 'function') v38Update();
    if (typeof v38RenderManager === 'function') v38RenderManager();
    if (typeof v46ScheduleVisibleSlides === 'function') v46ScheduleVisibleSlides();
    if (typeof v49ScheduleSave === 'function') v49ScheduleSave();
  }
  function managerDocument() {
    try {return typeof v38Manager !== 'undefined' && v38Manager && !v38Manager.closed ? v38Manager.document : null;}
    catch (_) {return null;}
  }
  function status() {
    synchronize();
    const place = jurisdiction(), counts = {auto: 0, manual: 0, review: 0};
    for (const p of rows().filter(p => !p.deleted && !p.v38Blocked)) counts[p.vxTaxDecision?.status || 'review']++;
    return {...place, ...counts, checkedAt: corpus.checkedAt};
  }
  function mount() {
    if (painting) return;
    const doc = managerDocument(); if (!doc) return;
    painting = true;
    try {
      if (!doc.getElementById('vxProtectionTaxStyle')) {
        const style = doc.createElement('style'); style.id = 'vxProtectionTaxStyle';
        style.textContent = 'body.vx-private .v47-price-tax:has(input:checked){background:transparent!important}body.vx-private .v47-price-tax>label{color:#d5e1ed!important}body.vx-private #vxProtectionTaxSources a{color:#acd8ff}';
        doc.head.append(style);
      }
      const info = status();
      if (!documents.has(doc)) {
        documents.add(doc);
        const target = doc.defaultView || doc;
        // Native document handlers stop propagation. Window capture sees the
        // human action before the calculator's document handler, without replacing it.
        target.addEventListener('change', event => {
          const checkbox = event.target?.closest?.('[data-v47-tax-id]');
          if (checkbox) {
            const p = rows().find(p => String(p.id) === checkbox.dataset.v47TaxId);
            setManual(p, checkbox.checked, false);
          }
          if (event.target?.id === 'v47TaxState') setState(event.target.value, false);
        }, true);
        target.addEventListener('input', event => {
          if (event.target?.id === 'v47TaxState' && validState(event.target.value)) setState(event.target.value, false);
        }, true);
      }
      const panel = doc.getElementById('v47TaxPanel');
      if (panel) {
        const note = panel.querySelector('.v47-tax-note');
        if (note) note.textContent = 'State rules set product tax checkboxes automatically. Your checkbox edits take priority. Keep the approved total product tax rate; vehicle tax already in Darwin stays separate.';
        const jurisdictionLabel = doc.getElementById('v47TaxJurisdiction');
        if (jurisdictionLabel) jurisdictionLabel.textContent = (info.state || 'Select state') + ' · ' + info.source;
        let details = doc.getElementById('vxProtectionTaxSources');
        if (!details) {
          details = doc.createElement('details'); details.id = 'vxProtectionTaxSources';
          details.style.cssText = 'margin-top:8px;font-size:12px;line-height:1.45';
          const summary = doc.createElement('summary'); summary.id = 'vxProtectionTaxStatus'; summary.style.cursor = 'pointer';
          const body = doc.createElement('div'); body.id = 'vxProtectionTaxSourceBody'; body.style.marginTop = '8px';
          details.append(summary, body); panel.append(details);
        }
        const message = (info.state || 'State needed') + ' · ' + info.auto + ' automatic · ' + info.manual + ' manual' + (info.review ? ' · ' + info.review + ' to review' : '') + ' · rules checked ' + corpus.checkedAt;
        doc.getElementById('vxProtectionTaxStatus').textContent = message;
        const body = doc.getElementById('vxProtectionTaxSourceBody');
        const fingerprint = JSON.stringify([info.state, info.conflict, mode(), rows().filter(p => !p.deleted).map(p => [p.name, p.vxTaxDecision])]);
        if (body.dataset.fingerprint !== fingerprint) {
          body.dataset.fingerprint = fingerprint; body.replaceChildren();
          const seen = new Set();
          for (const p of rows().filter(p => !p.deleted && !p.v38Blocked)) {
            const rule = ruleFor(p), key = rule.category + '|' + rule.note;
            if (seen.has(key)) continue; seen.add(key);
            const line = doc.createElement('p'); line.style.margin = '5px 0';
            line.append(doc.createTextNode(text(p.name) + ': ' + rule.note + ' '));
            for (const source of rule.sources) {
              const link = doc.createElement('a'); link.href = source.url; link.target = '_blank'; link.rel = 'noopener noreferrer';
              link.textContent = 'Official source'; link.title = source.title; link.style.marginRight = '7px'; line.append(link);
            }
            body.append(line);
          }
        }
        // The old directory footer only knew four links. Its obsolete lack-of-
        // rules note must not contradict the reviewed corpus above.
        const old = doc.getElementById('v57JurisdictionSummary');
        for (const node of old?.querySelectorAll('small') || []) if (/No authoritative product-tax rules/.test(node.textContent)) node.remove();
      }
      for (const checkbox of doc.querySelectorAll('[data-v47-tax-id]')) {
        const p = rows().find(p => String(p.id) === checkbox.dataset.v47TaxId); if (!p) continue;
        const result = p.vxTaxDecision, rule = ruleFor(p);
        checkbox.checked = p.v47Taxable === true;
        checkbox.indeterminate = result?.status === 'review';
        const label = checkbox.closest('label');
        if (label) label.title = (result?.status === 'manual' ? 'Manual selection. ' : result?.status === 'auto' ? 'Automatic ' + result.state + ' rule. ' : 'Needs review. ') + rule.note;
        const wrap = checkbox.closest('.v47-price-tax');
        if (!wrap) continue;
        let reset = wrap.querySelector('[data-vx-tax-auto]');
        if (!reset) {
          reset = doc.createElement('button'); reset.type = 'button'; reset.dataset.vxTaxAuto = String(p.id);
          reset.textContent = 'Use state rule'; reset.style.cssText = 'font:inherit;font-size:10px;border:0;background:none;color:inherit;text-decoration:underline;padding:0;cursor:pointer';
          reset.addEventListener('click', () => useAutomatic(rows().find(p => String(p.id) === reset.dataset.vxTaxAuto)));
          wrap.append(reset);
        }
        reset.hidden = result?.status !== 'manual';
      }
    } finally { painting = false; }
  }
  v47EnsureTax = function() {synchronize();};
  if (typeof v59Reconcile === 'function') {
    const previous = v59Reconcile;
    v59Reconcile = function(prior, incomingFacts, fields, incomingProducts) {
      const result = previous.apply(this, arguments);
      if (result?.same) for (const old of prior?.products || []) {
        const id = result.remap?.get(String(old.id));
        const fresh = id === undefined ? null : incomingProducts.find(p => String(p.id) === String(id));
        if (!fresh) continue;
        if (old.vxTaxOfferKey) fresh.vxTaxOfferKey = old.vxTaxOfferKey;
        if (old.vxTaxDecision) fresh.vxTaxDecision = {...old.vxTaxDecision};
      }
      return result;
    };
  }
  if (typeof v47Details === 'function') {
    const previous = v47Details;
    v47Details = function(tier) {
      const result = previous.apply(this, arguments);
      // $0 optional coverage can still be taxable, but never requires a rate
      // to calculate $0 tax. Positive/unknown amounts retain existing safeguards.
      const taxed = typeof v38TierRows === 'function' ? v38TierRows(tier).filter(p => p.v47Taxable === true) : [];
      const missingAmount = p => p.price === null || p.price === undefined || text(p.price) === '' || !Number.isFinite(Number(p.price)) || Number(p.price) < 0;
      const missingFor = list => list.some(missingAmount) || list.some(p => Number(p.price) > 0) && (result.rate === null || !Number.isFinite(result.rate) || result.rate < 0 || result.rate > 30);
      const separate = p => typeof v42SeparateProduct === 'function' && v42SeparateProduct(p);
      return {...result, missing: !!result.invalidCredit || missingFor(taxed),
        vehicleMissing: !!result.invalidCredit || missingFor(taxed.filter(p => !separate(p))),
        sppMissing: missingFor(taxed.filter(separate))};
    };
  }
  for (const name of ['v42Price','v38Pricing','v39PaymentCalc']) {
    const previous = globalThis[name];
    if (typeof previous !== 'function') continue;
    globalThis[name] = function(tier) {
      const result = previous.apply(this, arguments);
      if (!result || typeof result !== 'object' || result.taxRulesPending) return result;
      synchronize();
      const selected = typeof v38TierRows === 'function' ? v38TierRows(tier) : [];
      const pending = selected.filter(p => Number(p.price) > 0 && p.vxTaxDecision?.status === 'review');
      if (!pending.length) return result;
      const out = {...result, taxRulesPending: true,
        label: 'Estimate · tax review',
        info: 'Product tax treatment needs review; the displayed estimate may not include all applicable product tax. ' + (result.info || '')};
      if (pending.some(p => typeof v42SeparateProduct === 'function' && v42SeparateProduct(p))) out.sppLabel = 'SPP estimate · tax review';
      return out;
    };
  }
  for (const name of ['v38RenderManager','v38OpenManager']) {
    const previous = globalThis[name];
    if (typeof previous === 'function') globalThis[name] = function() {const result = previous.apply(this, arguments); mount(); return result;};
  }
  globalThis.VXProtectionTax = Object.freeze({synchronize, category, ruleFor, jurisdiction, normalizeState: validState, setManual, useAutomatic, setState, status, mount});
  synchronize(); mount();
})();
