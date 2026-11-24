/* VINORYX R5.10.11 — configured protection terms on the existing offer records. */
(function vinoryxProtectionDefaults() {
  'use strict';
  if (globalThis.VXProtectionDefaults || typeof state === 'undefined') return;

  const RECORD = 'vxProtectionDefaults';
  const CARE_MAX_SELL = 149;
  const CARE_BENEFIT = '3 visits: lube, oil and filter service + tire rotation';
  const ROLE = 'Virtual Finance & Insurance Manager';
  const defaultCategories = new Set(['resistall', 'dent', 'tire']);
  const formKeys = {resistall:'resistallyears', dent:'dentyears', tire:'tireyears', gap:'gapmonths'};
  let synchronizing = false;
  const rows = () => typeof v34Deal !== 'undefined' && Array.isArray(v34Deal.products) ? v34Deal.products : [];
  const number = (value, max = 240) => {
    if (value === null || value === undefined || String(value).trim() === '') return null;
    const n = Number(value);
    return Number.isInteger(n) && n > 0 && n <= max ? n : null;
  };
  const category = p => {
    try { return typeof v40Category === 'function' ? v40Category(p) : p?.category; }
    catch (_) { return p?.category; }
  };
  function isOneCare(p) {
    return !!p && (globalThis.VXOneCareOffer?.isOneCare?.(p) ||
      /^(?:[1il]|one)[\s-]*care(?:\s+(?:maintenance|plan|program))?(?:\s+[yv])?$/i.test(String(p.name || '').trim()));
  }
  function policyFor(p) {
    if (!p) return '';
    const name = String(p.name || '').trim();
    if (isOneCare(p)) return 'onecare';
    const kind = category(p);
    if (kind === 'gap' || /\bgap\b/i.test(name)) return 'gap';
    if (kind === 'dent' || /\b(?:dent\s*(?:&|and)\s*ding|dentzone|paintless\s+dent)\b/i.test(name)) return 'dent';
    if (kind === 'tire' || /\b(?:road[\s-]*hazard|tire\s*(?:&|and)\s*wheel)\b/i.test(name)) return 'tire';
    if (/\bresist\s*all\b/i.test(name) || kind === 'combo' && /\b(?:combo|appearance)\b/i.test(name)) return 'resistall';
    return '';
  }
  function financeTerm() {
    const f = state.form || {};
    const mode = String(f.dealtype || 'FINANCE').toUpperCase();
    if (mode !== 'FINANCE' || globalThis.VXLoanTermSafeguard?.invalidTerm?.()) return null;
    // The edited deal structure wins, including an intentional clear or an
    // invalid input. Never resurrect the previous term from a captured field.
    if (typeof v38Structure !== 'undefined' && Object.hasOwn(v38Structure, 'term')) return number(v38Structure.term, 120);
    if (Object.hasOwn(f, 'priceTerm')) return number(f.priceTerm, 120);
    if (Object.hasOwn(f, 'term')) return number(f.term, 120);
    return typeof v34Deal !== 'undefined' ? number(v34Deal.facts?.term, 120) : null;
  }
  function namedTerm(p) {
    const match = String(p.name || '').match(/\b(\d{1,3})\s*(months?|mos?\.?|years?|yrs?\.?)\b/i);
    return match ? number(Number(match[1]) * (/^(?:year|yr)/i.test(match[2]) ? 12 : 1)) : null;
  }
  function sellingPrice(value) {
    if (typeof value !== 'number' && typeof value !== 'string') return null;
    const raw = String(value).trim();
    if (!/^\$?\s*(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(raw) && !/^\.\d+$/.test(raw)) return null;
    const amount = Number(raw.replace(/[$,\s]/g,''));
    return Number.isFinite(amount) ? amount : null;
  }
  function configuredCare(p) {
    const current = sellingPrice(p.price);
    const captured = sellingPrice(p.vxCapturedSellPrice) ?? sellingPrice(p.v52ImportedPrice);
    const forcedLegacyPrice = p.vxConfiguredOffer?.version === 1 && p.vxConfiguredOffer.price === 249 && current === 249;
    const manual = p.v52ManualPrice || p.v39ManualPrice;
    const sourcePrice = !manual && (current === null || forcedLegacyPrice) ? captured ?? current : current;
    if (!manual && captured === null && current > CARE_MAX_SELL && /darwin|screenshot/i.test(p.source || '')) {
      p.vxCapturedSellPrice = current;
    }
    p.price = Math.min(sourcePrice ?? CARE_MAX_SELL, CARE_MAX_SELL);
    // Keep the imported installment as evidence. Menu estimates must use the
    // effective selling price and the current deal's finance terms.
    if (p.vxCapturedMonthly == null && p.monthly != null && /darwin/i.test(p.source || '') &&
        !p.v52ManualPrice && !p.v39ManualPrice) p.vxCapturedMonthly = p.monthly;
    p.monthly = null;
    p.v45TermMonths = 36;
    p.v45TermMiles = null;
    p.vxUnlimitedMiles = true;
    p.vxMaintenanceVisits = 3;
    p.v49Description = CARE_BENEFIT;
    p.vxConfiguredOffer = {version:2, source:'Manager product settings', price:p.price, maxSell:CARE_MAX_SELL, months:36, unlimited:true, visits:3};
    // This is the owner's configured offer, not a claim that Darwin accepted
    // the product. Source status, captured price, eligibility and tiers remain.
    p.pricePendingRate = false;
    p.priceUnverified = false;
    p.v52PriceConflict = false;
    p.v59PriceUncertain = false;
    p.v59NeedsReview = !!(p.v58NameNeedsReview || p.v52NameUncertain);
    p[RECORD] = {version:1, kind:'onecare', source:'configured', months:36};
  }
  function isUntouchedOffer(p) {
    return policyFor(p) === 'onecare' && p.vxOneCarePlaceholder === true &&
      p.source === '1Care default offer' && p.vxConfiguredOffer?.version === 2 &&
      p.vxOneCareOffer?.version === 1 && !p.vxOneCareOffer.touched &&
      !p.deleted && !p.v38Blocked && !p.redShaded && !p.v52ManualPrice &&
      p.vxTaxDecision?.status !== 'manual' && p.price === CARE_MAX_SELL &&
      p.v45TermMonths === 36 && p.vxUnlimitedMiles === true && p.v49Description === CARE_BENEFIT;
  }
  function normalize(p) {
    const kind = policyFor(p);
    if (!kind) return p;
    if (kind === 'onecare') { configuredCare(p); return p; }
    if (kind === 'gap') {
      const months = financeTerm();
      p.v45TermMonths = months;
      p[RECORD] = {version:1, kind, source:'finance', months};
      return p;
    }
    const before = p[RECORD]?.version === 1 && p[RECORD].kind === kind ? p[RECORD] : null;
    if (before?.manual === true || p.v59CleanupTermManual === true) {
      p[RECORD] = {version:1, kind, source:'manual', manual:true, months:number(p.v45TermMonths)};
      return p;
    }
    const captured = number(p.v59CapturedCoverage?.v45TermMonths) ?? namedTerm(p);
    if (captured !== null) {
      p.v45TermMonths = captured;
      p[RECORD] = {version:1, kind, source:'captured', months:captured};
      return p;
    }
    const reference = number(p.v38CoverageTerm) ?? number(p.v38Months);
    const current = number(p.v45TermMonths);
    // Preserve existing saved/entered contract terms. Only values known to be
    // this addon's default, or missing values, receive the 60-month default.
    const existing = reference ?? (before?.source !== 'default' || current !== before.months ? current : null);
    const months = existing ?? 60;
    p.v45TermMonths = months;
    p[RECORD] = {version:1, kind, source:existing === null ? 'default' : before?.source === 'captured' ? 'captured' : 'existing', months};
    return p;
  }
  function synchronize() {
    if (synchronizing) return;
    synchronizing = true;
    try {
      // Reuse the current 1Care offer. Its own module owns deduplication,
      // default inclusion, exclusion and the customer's package choices.
      const offer = globalThis.VXOneCareOffer;
      if (offer) {
        // Register equivalent source spellings with the native deduplicator
        // before it decides whether to create a second default offer.
        for (const p of rows()) if (isOneCare(p) && !offer.isOneCare(p)) p.vxOneCareRequired = true;
        offer.ensure();
      }
      for (const p of rows()) normalize(p);
      if (state.form && rows().some(p => policyFor(p) === 'gap')) state.form.gapmonths = String(financeTerm() ?? '');
    } finally { synchronizing = false; }
  }
  function markManual(p, value) {
    const kind = policyFor(p);
    if (!defaultCategories.has(kind)) return;
    const empty = value === null || value === undefined || String(value).trim() === '';
    const months = empty ? null : number(value);
    if (!empty && months === null) return;
    p.v45TermMonths = months;
    p[RECORD] = {version:1, kind, source:'manual', manual:true, months};
  }
  function capitalizeRole(value) {
    if (typeof value !== 'string') return value;
    return value.replace(/virtual\s+finance\s*(&amp;|&#38;|&#x26;|&)\s*insurance\s+manager/gi,
      (_, amp) => ROLE.replace('&', amp));
  }
  function managerDocument() {
    try { return typeof v38Manager !== 'undefined' && v38Manager && !v38Manager.closed ? v38Manager.document : null; }
    catch (_) { return null; }
  }
  function decorate(doc) {
    if (!doc?.querySelectorAll) return;
    for (const row of doc.querySelectorAll('#v38ManagerProducts .p-row')) {
      const id = row.querySelector('[data-v38-edit="name"]')?.dataset.v38Id;
      const p = rows().find(p => String(p.id) === String(id));
      const kind = policyFor(p);
      if (!kind) continue;
      const term = row.querySelector('[data-v45-term="months"]');
      if (term) {
        term.readOnly = kind === 'gap' || kind === 'onecare';
        term.title = kind === 'gap' ? 'Follows the finance term in Deal structure' : kind === 'onecare' ? 'Configured 1Care term: 36 months' : 'Defaults to 60 months; enter the contract term to override';
        if (doc.activeElement !== term) term.value = p.v45TermMonths ?? '';
      }
      if (kind === 'onecare') {
        const classification = row.querySelector('.p-name small');
        if (classification && typeof classification.textContent === 'string') classification.textContent = classification.textContent.replace('Unclassified · check overlap type', 'Maintenance');
        const price = row.querySelector('[data-v38-edit="price"]');
        if (price) {
          price.readOnly = false;
          price.min = '0';
          price.max = String(CARE_MAX_SELL);
          price.title = '1Care maximum selling price is $' + CARE_MAX_SELL;
          if (doc.activeElement !== price || Number(price.value) > CARE_MAX_SELL) price.value = String(p.price);
        }
        const note = row.querySelector('[data-vx-onecare-offer]');
        if (note) {
          const captured = sellingPrice(p.vxCapturedSellPrice) ?? sellingPrice(p.v52ImportedPrice);
          const source = captured > CARE_MAX_SELL ? 'Darwin captured $' + captured.toFixed(2) + ' · ' : '';
          note.textContent = source + '$' + CARE_MAX_SELL + ' max · 36 months · Unlimited miles · 3 LOF + rotation visits';
        }
      }
    }
  }
  function wrap(name, before, after) {
    const previous = globalThis[name];
    if (typeof previous !== 'function') return;
    globalThis[name] = function (...args) {
      before?.(...args);
      const result = previous.apply(this, args);
      if (result && typeof result.then === 'function') return result.then(value => {after?.(value, args); return value;});
      after?.(result, args);
      return result;
    };
  }

  const originalTerm = globalThis.v45ProductTerm;
  if (typeof originalTerm === 'function') globalThis.v45ProductTerm = function (p) {normalize(p); return originalTerm.apply(this, arguments);};
  const originalSlideTerm = globalThis.v45CurrentSlideMonths;
  if (typeof originalSlideTerm === 'function') globalThis.v45CurrentSlideMonths = function (p) {
    if (policyFor(p)) {normalize(p); return p.v45TermMonths;}
    return originalSlideTerm.apply(this, arguments);
  };
  wrap('v45SetTerm', (id, kind, value) => {if (kind === 'months') markManual(rows().find(p => String(p.id) === String(id)), value);}, synchronize);
  wrap('v46LiveSetInput', event => {
    const el = event?.target;
    if (el?.dataset?.v38Edit === 'price' && Number(el.value) > CARE_MAX_SELL &&
        isOneCare(rows().find(p => String(p.id) === String(el.dataset.v38Id)))) el.value = String(CARE_MAX_SELL);
    if (el?.dataset?.v45Term === 'months') markManual(rows().find(p => String(p.id) === String(el.dataset.v45Id)), el.value);
  }, synchronize);
  // The native Manager input, custom-product editor and other setters can
  // price and render synchronously. Bound their argument before they do so.
  const setProduct = globalThis.v38SetProduct;
  if (typeof setProduct === 'function') globalThis.v38SetProduct = function (id, key, value) {
    const p = key === 'price' && rows().find(row => String(row.id) === String(id));
    if (isOneCare(p)) {
      const n = typeof v34Num === 'function' ? v34Num(value) : Number(value);
      if (n > CARE_MAX_SELL) value = CARE_MAX_SELL;
    }
    return setProduct.call(this, id, key, value);
  };
  // Taxes, SPP and every package payment consume native tier rows. This also
  // catches restored or bulk-added records before their first displayed quote.
  const tierRows = globalThis.v38TierRows;
  if (typeof tierRows === 'function') globalThis.v38TierRows = function (...args) {
    const selected = tierRows.apply(this, args);
    for (const p of selected) if (isOneCare(p)) configuredCare(p);
    return selected;
  };
  for (const name of ['v38Ensure', 'v38AutoBuild', 'v38Dedup', 'v38SetProduct', 'v38SetStructure', 'v38RenderMenu', 'v38RenderManager', 'v40SyncDeck', 'v45PushTermsToDeck', 'v49Snapshot']) {
    wrap(name, synchronize, () => {synchronize(); if (name === 'v38RenderManager') decorate(managerDocument());});
  }
  wrap('v49Recall', null, () => {synchronize(); decorate(managerDocument());});
  const originalReconcile = globalThis.v59Reconcile;
  if (typeof originalReconcile === 'function') globalThis.v59Reconcile = function (prior, facts, fields, products) {
    const result = originalReconcile.apply(this, arguments);
    if (result?.same) {
      for (const old of prior?.products || []) {
        const newID = result.remap?.get(String(old.id));
        if (newID === undefined) continue;
        const p = products.find(p => String(p.id) === String(newID));
        if (p && old[RECORD]?.version === 1) p[RECORD] = {...old[RECORD]};
      }
    }
    for (const p of products || []) normalize(p);
    return result;
  };
  for (const name of ['v49Benefit', 'v49DefaultBenefit']) {
    const previous = globalThis[name];
    if (typeof previous === 'function') globalThis[name] = function (p) {return policyFor(p) === 'onecare' ? CARE_BENEFIT : previous.apply(this, arguments);};
  }
  const originalLabel = globalThis.v49TermLabel;
  if (typeof originalLabel === 'function') globalThis.v49TermLabel = function (p) {
    if (policyFor(p) === 'onecare') return 'Term: 36 months · Unlimited miles · 3 visits';
    normalize(p);
    return originalLabel.apply(this, arguments);
  };
  // Capitalize only the role text at serialization/display time. The source
  // deck's layout comparisons still see their original unmodified labels.
  for (const name of ['xmlText', 'liveRenderSlide']) {
    const previous = globalThis[name];
    if (typeof previous !== 'function') continue;
    if (name === 'xmlText') globalThis[name] = function () {return capitalizeRole(previous.apply(this, arguments));};
    else globalThis[name] = function (xml, ...args) {return previous.call(this, capitalizeRole(xml), ...args);};
  }
  for (const type of ['input', 'change']) document.addEventListener?.(type, event => {
    const field = String(event.target?.id || '').replace(/^fld_/, '');
    const kind = Object.keys(formKeys).find(key => defaultCategories.has(key) && formKeys[key] === field);
    if (!kind) return;
    const selected = typeof v40OrderedSlideRows === 'function' ? v40OrderedSlideRows() : rows();
    const p = selected.find(p => policyFor(p) === kind);
    if (p) markManual(p, event.target.value);
  }, true);

  globalThis.VXProtectionDefaults = Object.freeze({normalize, synchronize, policyFor, isOneCare, financeTerm, markManual, capitalizeRole, decorate, isUntouchedOffer});
  synchronize();
})();
