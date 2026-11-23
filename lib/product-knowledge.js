/* VINORYX R5.10.13 — approved product names classify before import review.
 * Reuse the existing account-scoped name/category dictionary. Never learn a
 * customer's price, vehicle, terms, package choice, or contract eligibility.
 */
(function vinoryxProductKnowledge() {
  'use strict';
  if (globalThis.VXProductKnowledge) return;
  const approved = globalThis.VXApprovedMappings;
  const originalClassification = globalThis.v59NameClassification;
  const originalGuessCategory = globalThis.v21GuessCategory;
  if (!approved || typeof originalClassification !== 'function') return;

  const categoryValue = {appearance:'combo', vsc:'vsc', maintenance:'maintenance', tire:'tire', dent:'dent', key:'key', gap:'gap', unique:'other'};
  const completeName = name => typeof name === 'string' && name.trim().length >= 2 && name.length <= 160 &&
    !/[?\uFFFD]|\.{2,}|…|[\u0000-\u001f\u007f<>]/.test(name);
  const normalize = name => String(name || '').normalize('NFKC').toLowerCase()
    .replace(/\b(?:v[\s./-]*s[\s./-]*c|e[\s./-]*s[\s./-]*c|v[\s./-]*s[\s./-]*a)\b/g, word => word.replace(/[^a-z]/g, ''))
    .replace(/[^a-z0-9]+/g, ' ').trim();
  const serviceName = name => /\b(?:vsc|esc|vsa|(?:vehicle|extended) service (?:contract|agreement)|service (?:contract|agreement)|extended warranty|premium wrap|mechanical (?:breakdown|repair) (?:coverage|protection|contract))\b/.test(normalize(name));
  let cachedRaw, index = new Map(), exactIndex = new Map(), synchronizing = false;

  function mappings() {
    let raw;
    try { raw = localStorage.getItem(approved.key); }
    catch (_) { exactIndex = new Map(); return new Map(); }
    if (raw === cachedRaw) return index;
    const next = new Map(), exact = new Map();
    try {
      for (const row of approved.read().mappings) {
        const key = normalize(row.name);
        if (!key) continue;
        exact.set(approved.normalize(row.name), {name:row.name, category:row.category});
        // Punctuation is immaterial, but conflicting approved classifications
        // for the same normalized name require a correction in the dictionary.
        if (next.has(key) && next.get(key)?.category !== row.category) next.set(key, null);
        else if (!next.has(key)) next.set(key, {name:row.name, category:row.category});
      }
    } catch (_) { /* The existing dictionary UI owns storage/validation errors. */ }
    cachedRaw = raw;
    index = next;
    exactIndex = exact;
    return index;
  }

  function classify(name) {
    const base = originalClassification.call(this, name);
    if (!completeName(name)) return base;
    const saved = mappings(), key = normalize(name), learned = exactIndex.get(approved.normalize(name)) || saved.get(key);
    if (saved.has(key) && !learned) return {...base, category:'other', mapped:false, ambiguous:true, confidence:0, knowledgeConflict:true};
    if (learned) return {...base, category:categoryValue[learned.category], mapped:true, ambiguous:false,
      truncated:false, confidence:.99, sourceName:String(name).trim(), knowledge:'remembered',
      mappingName:learned.name, mappingCategory:learned.category};
    if (!serviceName(name) || base.truncated || base.ambiguous) return base;
    const legacyCategory = typeof originalGuessCategory === 'function' ? originalGuessCategory.call(this, name) : 'other';
    if (base.mapped && base.category !== 'vsc' || legacyCategory !== 'other' && legacyCategory !== 'vsc')
      return {...base, category:'other', mapped:false, ambiguous:true, confidence:0, knowledgeConflict:true};
    return {...base, category:'vsc', mapped:true, ambiguous:false, confidence:Math.max(.96, base.confidence || 0),
      sourceName:String(name).trim(), knowledge:'service-alias'};
  }

  function safeRow(p) {
    if (!completeName(p?.name)) return false;
    const confidence = p.v52NameConfidence;
    if (confidence !== null && confidence !== undefined && (!Number.isFinite(Number(confidence)) || Number(confidence) < 71)) return false;
    return !p.vxNameWholeLine && !p.vxNameIncomplete;
  }

  function repair(p, context) {
    if (!p || !safeRow(p)) return false;
    if (context?.table) {
      const row = context.lines?.find(row => row.y === p.v59SourceY);
      if (!row || row.words.some(w => w.x >= context.table.tableStart && w.x < (context.table.actionLeft ?? context.table.nameRight) && w.wholeLine)) return false;
    }
    let classification;
    const override = p.v38GroupOverride && p.v38GroupOverride !== 'auto' ? p.v38GroupOverride : null;
    const snapshot = p.vxApprovedMappingName && normalize(p.vxApprovedMappingName) === normalize(p.name) && Object.hasOwn(categoryValue, override || '');
    if (snapshot) classification = {mapped:true, category:categoryValue[override], mappingCategory:override,
      mappingName:p.vxApprovedMappingName, knowledge:'remembered'};
    else if (override) return false; // A current-deal correction is authoritative.
    else classification = classify(p.name);
    // Editing the reusable dictionary affects the next import, not a deal
    // already open. Previously imported approval snapshots remain repairable.
    if (context?.existing && classification.knowledge === 'remembered' && !snapshot) return false;
    if (!classification.mapped || classification.ambiguous || classification.truncated ||
      !classification.knowledge) return false;

    p.category = classification.category;
    p.v59RecognizedCategory = classification.category;
    if (classification.mappingCategory) {
      p.v38GroupOverride = classification.mappingCategory;
      p.vxApprovedMappingName = classification.mappingName;
    }
    p.vxProductKnowledge = {version:1, source:classification.knowledge, name:normalize(p.name), category:p.category};
    const hadNameReview = !!(p.v58NameNeedsReview || p.v52NameUncertain);
    p.v58NameNeedsReview = false;
    p.v52NameUncertain = false;
    // Resolving a known name never resolves an uncertain selling price, rating
    // hold, source decision or eligibility. Leave every independent hold intact.
    const price = p.price === null || p.price === undefined || String(p.price).trim() === '' ? null : Number(p.price);
    const priceReview = price === null || !Number.isFinite(price) || price < 0 || !!p.v59PriceUncertain ||
      !!p.pricePendingRate || !!p.priceUnverified && !p.v52ManualPrice || !!p.v52PriceConflict && !p.v52ManualPrice;
    if (hadNameReview) p.v59NeedsReview = priceReview;
    else if (priceReview) p.v59NeedsReview = true;
    return true;
  }

  function apply(rows, context) {
    for (const p of rows || []) repair(p, context);
    return rows;
  }
  function synchronize() {
    if (synchronizing) return;
    synchronizing = true;
    try { if (typeof v34Deal !== 'undefined') apply(v34Deal.products, {existing:true}); }
    finally { synchronizing = false; }
  }
  function decorate() {
    let doc;
    try { doc = typeof v38Manager !== 'undefined' && v38Manager && !v38Manager.closed ? v38Manager.document : null; } catch (_) {}
    const panel = doc?.getElementById('vxApprovedMappings');
    if (!panel) return;
    for (const option of panel.querySelectorAll('option[value="vsc"]')) option.textContent = 'Service contract (VSC / ESC / VSA)';
    const message = panel.querySelector('.vx-mapping-body > p');
    if (message) message.textContent = 'Remember a product once to classify it automatically on future screenshots. Saved names and categories stay in this browser; each deal keeps its own prices and terms.';
    const remember = panel.querySelector('#vxMappingRemember');
    if (remember) remember.textContent = 'Remember product';
  }

  globalThis.v59NameClassification = classify;
  if (typeof v21GuessCategory === 'function') {
    const prior = v21GuessCategory;
    globalThis.v21GuessCategory = function (name) {
      const result = classify(name);
      return result.mapped ? result.category : result.ambiguous || result.knowledgeConflict ? 'other' : prior.apply(this, arguments);
    };
  }
  if (typeof v59ReadProducts === 'function') {
    const prior = v59ReadProducts;
    globalThis.v59ReadProducts = function (...args) {
      const result = prior.apply(this, args);
      for (const p of result.products || []) {
        const source = args[1]?.find(row => row.y === p.v59SourceY), table = args[2];
        if (table && source?.words.some(w => w.x >= table.tableStart && w.x < (table.actionLeft ?? table.nameRight) && w.wholeLine)) p.vxNameWholeLine = true;
        // The native name cleaner strips trailing periods. Retain evidence of
        // an ellipsis before that cleanup can make a cut-off label look exact.
        if (p.v59NameRaw && !completeName(p.v59NameRaw)) {
          p.vxNameIncomplete = true;
          p.v52NameUncertain = p.v58NameNeedsReview = p.v59NeedsReview = true;
          p.decision = 'review';
          const prefix = 'Review ' + String(p.name).slice(0, 55);
          result.warnings = (result.warnings || []).filter(w => !w.startsWith(prefix + ' ('));
          result.warnings.push(prefix + ' (name/mapping)' + (p.v59PriceUncertain ? ' (sell price)' : ''));
        }
      }
      apply(result.products, {lines:args[1], table:args[2]});
      result.warnings = (result.warnings || []).flatMap(warning => {
        const row = result.products?.find(p => p.vxProductKnowledge && !p.v58NameNeedsReview &&
          warning.startsWith('Review ' + String(p.name).slice(0, 55) + ' (name/mapping)'));
        if (!row) return [warning];
        const rest = warning.replace(' (name/mapping)', '');
        return rest === 'Review ' + String(row.name).slice(0, 55) ? [] : [rest];
      });
      return result;
    };
  }
  if (typeof v34ParseProducts === 'function') {
    const prior = v34ParseProducts;
    globalThis.v34ParseProducts = function (...args) {return apply(prior.apply(this, args));};
  }
  if (typeof v59Reconcile === 'function') {
    const prior = v59Reconcile;
    globalThis.v59Reconcile = function (old, facts, fields, rows, ...rest) {
      const result = prior.call(this, old, facts, fields, rows, ...rest);
      if (result?.same) for (const before of old?.products || []) {
        const id = result.remap?.get(String(before.id)), after = rows.find(p => String(p.id) === String(id));
        if (!after) continue;
        if (before.vxApprovedMappingName) after.vxApprovedMappingName = before.vxApprovedMappingName;
        if (before.vxProductKnowledge) after.vxProductKnowledge = {...before.vxProductKnowledge};
      }
      if (result?.same) apply(rows, {existing:true});
      return result;
    };
  }
  for (const name of ['v38Ensure','v38RenderMenu','v38RenderManager','v38OpenManager']) {
    const prior = globalThis[name];
    if (typeof prior !== 'function') continue;
    globalThis[name] = function (...args) {
      synchronize();
      const result = prior.apply(this, args);
      if (name === 'v38RenderManager' || name === 'v38OpenManager') decorate();
      return result;
    };
  }
  globalThis.VXProductKnowledge = Object.freeze({classify, normalize, repair, apply, synchronize, decorate});
  synchronize();
})();
