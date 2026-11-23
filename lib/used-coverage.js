/* R5.10.16 — used-vehicle coverage, included dealer warranty and direct CPO tools.
 * The dealer's 1 month / 1,000 mile default is separate from manufacturer CPO.
 * Rendering never treats missing inputs or a sale designation as proof of expiry.
 */
(function vinoryxUsedCoverage() {
  'use strict';
  if (globalThis.VXUsedCoverage || typeof state === 'undefined') return;
  const KEY = '_vxUsedCoverage';
  const clean = value => String(value ?? '').trim();
  const number = value => {
    const raw = clean(value).replace(/,/g, '');
    return /^\d+(?:\.\d+)?$/.test(raw) && Number.isFinite(Number(raw)) ? Number(raw) : null;
  };
  const positive = value => { const n = number(value); return n > 0 ? n : null; };
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const format = value => Number(value).toLocaleString('en-US', {maximumFractionDigits: 0});
  const form = () => state.form || (state.form = {});
  const facts = () => typeof v34Deal !== 'undefined' ? (v34Deal.facts || {}) : {};
  const products = () => typeof v34Deal !== 'undefined' && Array.isArray(v34Deal.products) ? v34Deal.products : [];
  const call = (name, ...args) => typeof globalThis[name] === 'function' ? globalThis[name](...args) : undefined;
  const epoch = () => globalThis.VXDealSession?.epoch;
  const isLimited = p => !!p && (globalThis.VXCoverageTerms?.isLimited?.(p) || /^jmalimited(?:powertrain)?warranty$/.test(clean(p.name).toLowerCase().replace(/[^a-z0-9]/g, '')));
  const unavailable = p => !!(p.deleted || p.v38Blocked || p.redShaded || p.v38OriginalDecision === 'excluded' || p.v58NameNeedsReview || p.v52NameUncertain);
  const blocked = () => typeof v59QC !== 'undefined' && v59QC.importBusy || typeof v49Restoring !== 'undefined' && v49Restoring;
  let mounting = false, refreshing = false, synchronizing = false;

  function date(value) {
    const raw = clean(value); if (!/^\d{4}-\d\d-\d\d$/.test(raw)) return null;
    const result = new Date(raw + 'T12:00:00Z');
    return Number.isFinite(+result) && result.toISOString().slice(0, 10) === raw ? result : null;
  }
  function asOf(f = form(), fallback = new Date()) { return date(f.transaction) || fallback; }
  function afterMonths(start, months) {
    if (!start || !Number.isInteger(months)) return null;
    const end = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + months, 1, 12));
    const last = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() + 1, 0)).getUTCDate();
    end.setUTCDate(Math.min(start.getUTCDate(), last)); return end;
  }
  function factoryStatus(f = form(), fallback = new Date()) {
    const used = f.vehiclecondition === 'USED', now = asOf(f, fallback), start = state.inserviceEstimated ? null : date(f.inservice);
    const elapsed = start && +start <= +now ? Math.max(0, (+now - +start) / 86400000) * 12 / 365.2425 : null;
    const odo = number(f.odometer);
    const rows = [['Basic', 'basicyears', 'basicmiles'], ['Powertrain', 'poweryears', 'powermiles'], ['High-tech', 'techyears', 'techmiles']].map(([label, mo, mi]) => {
      const months = positive(f[mo]);
      const limit = typeof vxOEMMileage === 'function' ? vxOEMMileage(f, mi) : {miles: positive(f[mi]), unlimited: clean(f[mi]).toUpperCase() === 'UNLIMITED', valid: positive(f[mi]) !== null || clean(f[mi]).toUpperCase() === 'UNLIMITED'};
      const end = afterMonths(start, months);
      const expiredTime = used && months !== null && elapsed !== null && (end ? +now >= +end : elapsed >= months);
      const expiredMiles = used && limit.valid && !limit.unlimited && odo !== null && odo >= limit.miles;
      const status = expiredTime || expiredMiles ? 'expired' : months === null || !limit.valid || used && (elapsed === null || odo === null) ? 'unknown' : 'active';
      return {label, status, months: status === 'expired' ? 0 : months === null || used && elapsed === null ? null : used ? Math.max(0, months - elapsed) : months,
        miles: status === 'expired' ? 0 : !limit.valid || used && odo === null ? null : limit.unlimited ? null : used ? Math.max(0, limit.miles - odo) : limit.miles,
        unlimited: !!limit.unlimited, expiredTime, expiredMiles};
    });
    return {used, date: now, rows, allExpired: used && rows.every(row => row.status === 'expired'), remaining: rows.some(row => row.status === 'active'), unknown: rows.some(row => row.status === 'unknown')};
  }
  function identity(f = form()) {
    return Object.fromEntries(['vin','darwinDealNumber','stock','year','make','model'].map(key => [key, clean(f[key] || facts()[key]).toUpperCase()]));
  }
  function sameVehicle(a, b) {
    if (!a || !b) return false;
    for (const key of ['vin', 'darwinDealNumber', 'stock']) if (a[key] && b[key] && a[key] !== b[key]) return false;
    if (!a.vin || !b.vin) for (const key of ['year','make','model']) if (a[key] && b[key] && a[key] !== b[key]) return false;
    return true;
  }
  function record(f = form(), create = false) {
    const current = identity(f), saved = f[KEY];
    if (saved?.version === 1 && sameVehicle(saved.identity, current)) return saved;
    const next = {version: 1, identity: current, included: null, months: 1, miles: 1000, termsManual: false, inspected: true, asIs: null};
    if (create) f[KEY] = next;
    return next;
  }
  function limited(f = form()) {
    const saved = record(f), candidates = sameVehicle(identity(f), identity(form())) ? products().filter(isLimited) : [], active = candidates.filter(p => !unavailable(p));
    const p = active.find(p => p.v40ShowSlides === true) || active[0] || candidates[0] || null;
    const actual = p && !unavailable(p), terms = actual && globalThis.VXCoverageTerms?.offer?.(p);
    const identified = !!(clean(f.vin) || clean(f.stock) || clean(f.year) && clean(f.make) && clean(f.model));
    const defaultOn = f.vehiclecondition === 'USED' && identified && (actual || f.ownershipstatus !== 'CPO');
    const applicable = f.vehiclecondition === 'USED' || saved.included === true || actual && p.v40ShowSlides === true;
    const shown = applicable && identified && (saved.included !== null ? saved.included : actual ? p.v40ShowSlides !== false : candidates.length ? false : defaultOn);
    return {shown: !!shown, included: !!shown, months: saved.termsManual ? positive(saved.months) : positive(terms?.months) || positive(saved.months) || 1,
      miles: saved.termsManual ? positive(saved.miles) : positive(terms?.miles) || positive(saved.miles) || 1000,
      inspected: saved.inspected !== false, product: p, source: actual ? 'Captured agreement' : 'Dealer program default', price: 0};
  }
  function asIs(f = form(), snapshot = factoryStatus(f)) {
    const saved = record(f);
    if (saved.asIs !== null) return saved.asIs;
    if (f._vxManualFields && Object.prototype.hasOwnProperty.call(f._vxManualFields, 'soldasis')) return f._vxManualFields.soldasis === 'YES';
    return f.vehiclecondition === 'USED' && f.ownershipstatus !== 'CPO' && (f.soldasis === 'YES' || snapshot.allExpired);
  }
  function reconcileCoverageIssues(issues) {
    const f = form(), status = factoryStatus(f), saved = record(f);
    const manuallySet = f._vxManualFields && Object.prototype.hasOwnProperty.call(f._vxManualFields, 'soldasis');
    const automaticExpiryView = status.allExpired && f.ownershipstatus !== 'CPO' && asIs(f, status) && saved.asIs === null && !manuallySet && !['YES','NO'].includes(f.soldasis);
    if (!automaticExpiryView || !Array.isArray(issues)) return issues;
    // This view describes exhausted factory limits and then separately adds the
    // included dealer warranty. It does not assert a legal "No Dealer Warranty"
    // sale designation. Keep that source field unchanged and remove only the
    // old correction that would block this supported automatic presentation.
    return issues.filter(issue => !((issue?.field === 'soldasis' || issue?.key === 'soldasis') && issue.message === 'Confirm the actual dealership sale designation; factory expiry alone does not mean AS-IS.'));
  }
  function synchronize() {
    if (synchronizing || blocked()) return;
    synchronizing = true;
    try {
      const f = form(), saved = record(f, true); saved.identity = identity(f);
      // The user specifies JM&A limited warranty is always included at no charge.
      // Preserve every source term, package choice and other product's price.
      for (const p of products().filter(isLimited)) {
        p.price = 0; p.monthly = 0; p.vxIncludedNoCharge = true;
        if (saved.termsManual) { p.v45TermMonths = saved.months; p.v45TermMiles = saved.miles; p.v59CleanupTermManual = true; p.vxMileageManual = true; p.vxUnlimitedMiles = false; }
      }
    } finally { synchronizing = false; }
  }
  function refresh() {
    if (refreshing) return;
    refreshing = true;
    try { synchronize(); if (typeof v34Dirty !== 'undefined') v34Dirty = true;
      call('v40SyncDeck'); call('v38RenderMenu'); call('v38RenderManager'); call('v49ScheduleSave'); call('v46ScheduleVisibleSlides'); mount();
    } finally { refreshing = false; }
  }
  function setOptions(values, expected) {
    if (blocked()) return {ok: false, error: 'Finish the current import before changing coverage.'};
    if (expected && (expected.form !== form() || expected.epoch !== epoch())) return {ok: false, error: 'The deal changed. Use the current vehicle controls.'};
    const f = form(), saved = record(f, true);
    for (const key of ['included','inspected','asIs']) if (Object.prototype.hasOwnProperty.call(values, key) && typeof values[key] !== 'boolean') return {ok: false, error: 'Choose the coverage setting.'};
    for (const [key, max] of [['months', 36], ['miles', 100000]]) if (Object.prototype.hasOwnProperty.call(values, key) && !(Number.isInteger(number(values[key])) && number(values[key]) > 0 && number(values[key]) <= max)) return {ok: false, error: 'Enter valid limited-warranty ' + key + '.'};
    for (const key of ['included','inspected','asIs']) if (Object.prototype.hasOwnProperty.call(values, key)) saved[key] = values[key];
    for (const key of ['months','miles']) if (Object.prototype.hasOwnProperty.call(values, key)) { saved[key] = number(values[key]); saved.termsManual = true; }
    if (Object.prototype.hasOwnProperty.call(values, 'included')) for (const p of products().filter(isLimited)) if (!unavailable(p)) p.v40ShowSlides = values.included;
    globalThis.VXDealSession?.mark?.(KEY, JSON.parse(JSON.stringify(saved)));
    refresh(); return {ok: true, coverage: limited()};
  }

  function managerDocument() { try { return typeof v38Manager !== 'undefined' && v38Manager && !v38Manager.closed ? v38Manager.document : null; } catch (_) { return null; } }
  function focusCPO(doc = managerDocument()) {
    const panel = doc?.getElementById('vxCPOControls'); if (!panel) return false;
    panel.open = true;
    const reference = doc.getElementById('vxCPOQuickReference'); if (reference) reference.open = true;
    if (globalThis.VXManagerLayout?.jump) return VXManagerLayout.jump(doc, 'vxCPOControls');
    for (let n = panel; n; n = n.parentElement) if (n.tagName === 'DETAILS') n.open = true;
    panel.scrollIntoView?.({block: 'nearest'}); return true;
  }
  const css = `
    body.vx-private #vxUsedCoverageControls{margin-top:8px;padding-top:8px;border-top:1px solid #40576b}
    body.vx-private #vxUsedCoverageControls .vx-used-line{display:flex;align-items:center;flex-wrap:wrap;gap:6px 9px}
    body.vx-private #vxUsedCoverageControls label.vx-used-check,body.vx-private #vxSaleDesignation label.vx-used-check{display:inline-flex;flex-direction:row;align-items:center;gap:5px;font-size:12px;color:#dce8f4}
    body.vx-private #vxUsedCoverageControls input[type=checkbox],body.vx-private #vxSaleDesignation input[type=checkbox]{width:16px;min-width:16px;height:16px;margin:0}
    body.vx-private #vxUsedCoverageControls strong{font-size:12px;color:#ace6d5}
    body.vx-private #vxUsedCoverageControls .vx-used-terms{display:grid;grid-template-columns:1.25fr .8fr 1fr;gap:6px;margin:7px 0}
    body.vx-private #vxUsedCoverageControls .vx-used-terms label{font-size:11px;gap:3px}
    body.vx-private #vxUsedCoverageControls :is(input:not([type=checkbox]),select){min-height:31px;height:31px;font-size:12px;width:100%;min-width:0;box-sizing:border-box;padding:4px 6px}
    body.vx-private #vxUsedCoverageControls p{font-size:11px;line-height:1.4;margin:5px 0;color:#c4d6e7}
    body.vx-private #vxSaleDesignation .vx-sale-line{gap:7px}
    body.vx-private #vxSaleDesignation [data-vx-cpo-reference]{font-size:11px;padding:5px 8px}
    body.vx-private #vxCPOControls{margin:0!important;padding:9px 10px!important}
    body.vx-private #vxCPOQuickReference{margin:7px 0 4px;border:1px solid #425b70;border-radius:6px;padding:7px}
    body.vx-private #vxCPOQuickReference>summary{font-size:12px;cursor:pointer;font-weight:600}
    body.vx-private #vxCPOQuickReference article{padding-top:7px;margin-top:7px;border-top:1px solid #3d5266}
    body.vx-private #vxCPOQuickReference h4{font-size:12px;margin:0 0 4px;color:#e2eef8}
    body.vx-private #vxCPOQuickReference p,body.vx-private #vxCPOQuickReference a{font-size:11px;line-height:1.4;margin:4px 0;overflow-wrap:anywhere}
    body.vx-private #vxCPOQuickReference a{color:#9bd7ff}
  `;
  function reference(doc, panel, f) {
    let box = doc.getElementById('vxCPOQuickReference');
    if (!box) { box = doc.createElement('details'); box.id = 'vxCPOQuickReference'; box.innerHTML = '<summary>CPO quick reference</summary><div data-vx-cpo-reference-body></div>'; panel.append(box); }
    const options = typeof cpoOptions === 'function' ? cpoOptions(f) : [];
    const selected = options.find(p => p.id === f.cpoprogram), rows = selected ? [selected] : options;
    const signature = JSON.stringify([f.make, f.year, f.odometer, f.cpoprogram, rows.map(p => [p.id,p.name,p.coverage,p.url])]);
    if (box.dataset.signature === signature) return;
    box.dataset.signature = signature;
    const body = box.querySelector('[data-vx-cpo-reference-body]'); body.replaceChildren();
    const note = doc.createElement('p'); note.textContent = rows.length ? 'Program reference for ' + (f.make || 'this vehicle') + '. Select CPO only when the vehicle is enrolled; remaining factory coverage is separate.' : 'Choose the vehicle manufacturer to see its existing CPO program references.'; body.append(note);
    for (const p of rows) {
      const article = doc.createElement('article'), heading = doc.createElement('h4'), coverage = doc.createElement('p'), screening = doc.createElement('p');
      heading.textContent = p.name; coverage.textContent = p.coverage || ''; screening.textContent = typeof cpoScreen === 'function' ? cpoScreen(p, f) : 'Confirm the program and certificate.';
      article.append(heading, coverage, screening);
      if (/^https:\/\//i.test(p.url || '')) { const link = doc.createElement('a'); link.href = p.url; link.target = '_blank'; link.rel = 'noopener noreferrer'; link.textContent = 'Program source'; article.append(link); }
      body.append(article);
    }
  }
  function mount() {
    if (mounting) return; mounting = true;
    try {
      synchronize(); const doc = managerDocument(), vehicle = doc?.getElementById('vxUnifiedVehicle'); if (!vehicle) return;
      if (!doc.getElementById('vxUsedCoverageStyle')) { const style = doc.createElement('style'); style.id = 'vxUsedCoverageStyle'; style.textContent = css; doc.head.append(style); }
      const f = form(), used = f.vehiclecondition === 'USED', status = factoryStatus(f), current = limited(f);
      const cpo = doc.getElementById('vxCPOControls');
      if (cpo) { if (vehicle.nextElementSibling !== cpo) vehicle.after(cpo); reference(doc, cpo, f); }
      let sale = doc.getElementById('vxSaleDesignation');
      if (used && !sale) { sale = doc.createElement('section'); sale.id = 'vxSaleDesignation'; sale.innerHTML = '<div class="vx-sale-line"><button type="button" data-vx-as-is>Mark AS-IS</button></div><p data-vx-sale-status role="status"></p>'; vehicle.append(sale); }
      if (sale && used) {
        if (sale.parentElement !== vehicle) vehicle.append(sale);
        const line = sale.querySelector('.vx-sale-line'), button = sale.querySelector('[data-vx-as-is]');
        if (button && !button.dataset.vxUsedBound) {
          button.dataset.vxUsedBound = '1';
          button.addEventListener('click', event => { event.preventDefault(); event.stopImmediatePropagation(); if (blocked()) return;
            const on = !asIs(); const result = setOptions({asIs: on}); if (result.ok) globalThis.VXSaleDesignation?.setAsIs?.(on);
          }, true);
        }
        if (button) { const on = asIs(f, status); button.textContent = on ? status.allExpired ? 'AS-IS / factory expired' : 'AS-IS selected' : 'AS-IS'; button.setAttribute('aria-pressed', String(on)); button.disabled = !!blocked(); }
        if (line && !line.querySelector('[data-vx-used-cpo]')) {
          const label = doc.createElement('label'); label.className = 'vx-used-check'; label.innerHTML = '<input type="checkbox" data-vx-used-cpo>CPO'; line.append(label);
          label.querySelector('input').addEventListener('change', event => {
            const native = doc.querySelector('#vxCPOControls [data-vx-cpo-enabled]');
            if (native && !blocked()) { native.checked = event.target.checked; native.dispatchEvent(new doc.defaultView.Event('change', {bubbles: true})); }
            mount();
          });
          const quick = doc.createElement('button'); quick.type = 'button'; quick.dataset.vxCpoReference = '1'; quick.textContent = 'CPO reference'; quick.addEventListener('click', () => focusCPO(doc)); line.append(quick);
        }
        const checkbox = sale.querySelector('[data-vx-used-cpo]'); if (checkbox) { checkbox.checked = f.ownershipstatus === 'CPO'; checkbox.disabled = !!blocked(); }
        const note = sale.querySelector('[data-vx-sale-status]');
        if (note) note.textContent = status.allExpired ? 'Basic, powertrain and high-tech factory coverage: Expired. Review included dealer coverage below.' : status.remaining ? 'Factory coverage remains: ' + status.rows.filter(row => row.status === 'active').map(row => row.label).join(', ') + '. CPO follows the enrolled program.' : 'Factory status needs the original terms, in-service date and odometer.';
      }
      let box = doc.getElementById('vxUsedCoverageControls');
      if (!used) { box?.remove(); return; }
      if (!box) {
        box = doc.createElement('section'); box.id = 'vxUsedCoverageControls'; box.setAttribute('aria-label', 'Included JM&A limited powertrain');
        box.innerHTML = '<div class="vx-used-line"><label class="vx-used-check"><input type="checkbox" data-vx-jma-included>JM&A limited powertrain</label><strong>Included · $0</strong></div><div class="vx-used-terms"><label>Term preset<select data-vx-jma-preset aria-label="JM&A term preset"><option value="1">1 month / 1,000 miles</option><option value="2">2 months / 2,000 miles</option><option value="3">3 months / 3,000 miles</option><option value="custom">Custom</option></select></label><label>Months<input type="number" min="1" max="36" data-vx-jma-months aria-label="JM&A months"></label><label>Additional miles<input type="number" min="1" max="100000" data-vx-jma-miles aria-label="JM&A additional miles"></label></div><label class="vx-used-check"><input type="checkbox" data-vx-jma-inspected>Dealer inspected and reconditioned</label><p data-vx-jma-status role="status"></p>';
        const apply = values => { const result = setOptions(values, box._vxScope); if (!result.ok) box.querySelector('[data-vx-jma-status]').textContent = result.error; };
        box.querySelector('[data-vx-jma-included]').addEventListener('change', e => apply({included: e.target.checked}));
        box.querySelector('[data-vx-jma-inspected]').addEventListener('change', e => apply({inspected: e.target.checked}));
        box.querySelector('[data-vx-jma-preset]').addEventListener('change', e => { if (['1','2','3'].includes(e.target.value)) apply({months: Number(e.target.value), miles: Number(e.target.value) * 1000}); });
        box.querySelector('[data-vx-jma-months]').addEventListener('change', e => apply({months: e.target.value}));
        box.querySelector('[data-vx-jma-miles]').addEventListener('change', e => apply({miles: e.target.value}));
        vehicle.append(box);
      }
      if (box.parentElement !== vehicle || vehicle.lastElementChild !== box) vehicle.append(box);
      box._vxScope = {form: f, epoch: epoch()};
      box.querySelector('[data-vx-jma-included]').checked = current.shown;
      box.querySelector('[data-vx-jma-inspected]').checked = current.inspected;
      for (const key of ['months','miles']) { const input = box.querySelector('[data-vx-jma-' + key + ']'); if (doc.activeElement !== input) input.value = current[key]; }
      const preset = box.querySelector('[data-vx-jma-preset]'); if (doc.activeElement !== preset) preset.value = [1,2,3].includes(current.months) && current.miles === current.months * 1000 ? String(current.months) : 'custom';
      box.querySelector('[data-vx-jma-status]').textContent = current.shown ? current.source + ' · ' + format(current.months) + (current.months === 1 ? ' month' : ' months') + ' / ' + format(current.miles) + ' miles from delivery, whichever comes first.' : 'Limited warranty presentation is off. CPO and factory coverage remain separate.';
      for (const input of box.querySelectorAll('input,select')) input.disabled = !!blocked();
      for (const row of doc.querySelectorAll('#v38ManagerProducts .p-row')) {
        const id = row.querySelector('[data-v38-edit="name"]')?.dataset.v38Id, p = products().find(p => String(p.id) === String(id)); if (!isLimited(p)) continue;
        const price = row.querySelector('[data-v38-edit="price"]'); if (price) { price.value = '0'; price.readOnly = true; price.setAttribute('aria-label', 'Included JM&A limited warranty: no charge'); }
      }
    } finally { mounting = false; }
  }

  function includedMenu() {
    const doc = typeof document === 'undefined' ? null : document, area = doc?.getElementById('v34IncludedList'); if (!area) return;
    const current = limited(), old = doc.getElementById('vxIncludedWarrantyMenu');
    const ids = new Set(products().filter(isLimited).map(p => String(p.id)));
    const existing = Array.from(area.querySelectorAll('[data-v38-product]')).filter(node => ids.has(node.dataset.v38Product));
    const label = 'Included · no charge · ' + format(current.months) + (current.months === 1 ? ' month' : ' months') + ' / ' + format(current.miles) + ' additional miles';
    for (const item of existing) {
      let note = item.querySelector('[data-vx-included-warranty]');
      if (!current.shown) { note?.remove(); continue; }
      if (!note) { note = doc.createElement('small'); note.dataset.vxIncludedWarranty = '1'; note.style.cssText = 'display:block;font-size:12px;line-height:1.4;margin-top:5px'; item.append(note); }
      note.textContent = label;
    }
    if (!current.shown || existing.length) { old?.remove(); return; }
    const note = old || doc.createElement('aside'); note.id = 'vxIncludedWarrantyMenu';
    note.style.cssText = 'margin:10px 0;padding:12px 14px;border:1px solid #bedecf;border-radius:8px;background:#eff8f3;color:#164637;font:500 14px/1.4 Arial,Segoe UI,sans-serif';
    note.textContent = 'Included with your vehicle: JM&A limited powertrain warranty. ' + label + ', whichever limit comes first.';
    if (!old) area.append(note);
  }

  const svgText = (value, x, y, size = 22, fill = '#112943', weight = 500, extra = '') => '<text x="' + x + '" y="' + y + '" font-size="' + size + '" fill="' + fill + '" font-weight="' + weight + '" ' + extra + '>' + esc(value) + '</text>';
  const svgRect = (x,y,w,h,fill,stroke = 'none') => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="13" fill="' + fill + '" stroke="' + stroke + '"/>';
  function stripIntroduction(markup) {
    return markup.replace(/<text\b([^>]*)>[\s\S]*?<\/text>/g, (node, attrs) => {
      const x = Number(/\bx="([\d.]+)"/.exec(attrs)?.[1]), y = Number(/\by="([\d.]+)"/.exec(attrs)?.[1]);
      return x >= 64 && x < 900 && y >= 280 && y <= 800 ? '' : node;
    });
  }
  function expiryLabels(markup, status) {
    const expired = status.rows.map((row, index) => row.status === 'expired' ? index : -1).filter(index => index >= 0);
    if (!expired.length) return markup;
    // A known exceeded time OR mileage limit proves expiry even when the other
    // input is missing. Retain the native geometry and service-contract labels.
    markup = markup.replace(/<text\b([^>]*)>([\s\S]*?)<\/text>/g, (node, attrs, content) => {
      const x = Number(/\bx="([\d.]+)"/.exec(attrs)?.[1]), y = Number(/\by="([\d.]+)"/.exec(attrs)?.[1]);
      if (expired.some(index => x === 81 + index * 284)) {
        if (y === 198) return '<text' + attrs + '>Expired</text>';
        if (y === 224) return '<text' + attrs + '>Time or mileage limit met</text>';
      }
      if (x === 1530 && expired.some(index => y === 205 + index * 69 || y === 237 + index * 69)) {
        const revised = content.replace(/(<tspan\b[^>]*>)([\s\S]*?)(<\/tspan>)/, (match, before, text, after) => {
          const tail = /\s(?:→|·)\s([\s\S]*)$/.exec(text);
          return before + 'Factory expired' + (tail ? ' · ' + tail[1] : '') + after;
        });
        return '<text' + attrs + '>' + revised + '</text>';
      }
      return node;
    });
    for (const index of expired) {
      markup = markup.replace(new RegExp('(data-vx-(?:time|mile)-row="' + index + '" data-vx-factory-status=")[^"]*"', 'g'), '$1expired"');
    }
    return markup.replace(/<line\b[^>]*data-vx-lane="factory"[^>]*\/>/g, node => {
      const y = Number(/\by1="([\d.]+)"/.exec(node)?.[1]);
      return expired.some(index => [217,214,248,245].some(base => y === base + index * 69)) ? '' : node;
    });
  }
  function limitedMarkup(f, coverage, status) {
    const term = format(coverage.months) + (coverage.months === 1 ? ' month' : ' months'), miles = format(coverage.miles) + ' additional miles';
    let out = '<g data-vx-jma-included="true">';
    out += svgText('Your included JM&A limited powertrain warranty',64,307,29,'#112943',750);
    out += svgRect(64,337,824,181,'#eef7f2','#bddbcf') + svgText('INCLUDED AT NO CHARGE',86,369,15,'#10694f',800);
    out += svgText(term + ' / ' + miles,86,414,32,'#10694f',750);
    out += svgText('Coverage starts at delivery. Whichever limit comes first.',86,452,19,'#294e42');
    out += svgText('Covered powertrain components follow your limited warranty agreement.',86,485,18,'#294e42');
    out += svgText(coverage.inspected ? 'Inspected and reconditioned by your dealership.' : 'Included limited protection for the road ahead.',64,566,25,'#112943',700);
    out += svgText('Build on your included warranty for the years and miles ahead.',64,608,20,'#64748b');
    out += svgText('Next: compare available service contracts for broader',64,661,22,'#112943',650);
    out += svgText('coverage and a longer term or mileage limit.',64,694,22,'#112943',650);
    // A dedicated dealer-coverage lane is shown only on this reveal. The native
    // factory/VSC graphs remain intact on subsequent Premium Wrap steps.
    out += svgRect(960,135,590,312,'#fff');
    out += svgText('INCLUDED DEALER COVERAGE',970,153,16,'#112943',700);
    out += svgText('JM&A limited powertrain · $0',970,180,14,'#967018',700);
    out += svgText('TIME FROM DELIVERY',970,220,13,'#64748b',700) + svgText(term,1530,220,18,'#967018',700,'text-anchor="end"');
    out += '<line x1="970" y1="237" x2="1530" y2="237" stroke="#d9b35b" stroke-width="8" stroke-linecap="round"/>';
    out += svgText('ADDITIONAL MILES FROM DELIVERY',970,283,13,'#64748b',700) + svgText(format(coverage.miles) + ' miles',1530,283,18,'#967018',700,'text-anchor="end"');
    out += '<line x1="970" y1="300" x2="1530" y2="300" stroke="#d9b35b" stroke-width="8" stroke-linecap="round"/>';
    out += svgText('Whichever limit comes first. Agreement terms apply.',970,344,13,'#64748b');
    out += svgText(status.remaining ? 'Remaining factory coverage continues separately.' : status.allExpired ? 'Dealer coverage is separate from expired factory coverage.' : 'Factory and dealer coverage are reviewed separately.',970,372,12,'#64748b');
    out += svgText('Your optional service contract is reviewed next.',970,400,13,'#64748b');
    return out + '</g>';
  }
  function appendSequence(steps, f, c) {
    const coverage = limited(f), status = factoryStatus(f);
    const at = steps.findIndex(step => step.xml?.includes('data-v32-view="package"'));
    if (at < 0 || !coverage.shown) return;
    if (steps.some(step => step.xml?.includes('data-v32-view="jma"'))) return;
    const template = steps[at].xml, doc = xmlParse(template);
    doc.documentElement.setAttribute('data-v32-view', 'jma');
    doc.documentElement.setAttribute('data-v32-stage', '2');
    doc.documentElement.setAttribute('data-v32-slot', '-1');
    steps.splice(at, 0, {xml: xmlText(doc), label: 'Included JM&A limited powertrain'});
    if (status.allExpired) for (const step of steps) if (step.xml?.includes('data-v32-view="factory"')) step.label = 'AS-IS · factory coverage expired';
    c.vxIncludedLimited = {shown: true, months: coverage.months, miles: coverage.miles, inspected: coverage.inspected, price: 0};
    // Keep the master footer counters accurate after inserting the existing
    // overview frame; source slide shapes and original reveals are preserved.
    for (let i = 0; i < steps.length; i++) if (steps[i].xml) {
      const d = xmlParse(steps[i].xml), map = typeof shapeMap === 'function' ? shapeMap(d) : {};
      if (map.BIND_progress_footer && typeof setShape === 'function') setShape(map.BIND_progress_footer, readShape(map.BIND_progress_footer).replace(/\d+\s*\/\s*\d+$/, (i + 1) + ' / ' + steps.length));
      for (const [bg, fill] of [['PROGRESS_BG','PROGRESS_FILL'],['V3_PROGRESS_BG','V3_PROGRESS_FILL']]) if (map[bg] && map[fill]) setShapeWidth(map[fill], getXW(map[bg]).w * (i + 1) / steps.length);
      steps[i].xml = xmlText(d);
    }
  }

  if (typeof calc === 'function') {
    const previous = calc;
    globalThis.calc = function(f, ...args) {
      synchronize(); const result = previous.call(this, f, ...args), status = factoryStatus(f);
      if (status.used) {
        result.factorySkipped = status.allExpired || f.factoryremaining === 'NO';
        result.vxFactoryStatus = status.rows;
      }
      return result;
    };
  }
  if (typeof v32OverviewMarkup === 'function') {
    const previous = v32OverviewMarkup;
    globalThis.v32OverviewMarkup = function(meta, f, c, ...rest) {
      const status = factoryStatus(f, rest[0] || new Date()), coverage = limited(f), jma = meta?.view === 'jma';
      // Native factorySkipped is a sequencing decision. It must not erase known
      // expiry or the separate still-active components from the coverage cards.
      const renderingForm = {...f, factoryremaining: 'AUTO', ...(state.inserviceEstimated ? {inservice: ''} : {})}, renderingCalc = {...c, factorySkipped: false};
      const renderingMeta = jma ? {...meta, view: 'factory', stage: 2} : status.allExpired && meta?.view === 'factory' ? {...meta, stage: 2} : meta;
      let markup = previous.call(this, renderingMeta, renderingForm, renderingCalc, status.date, ...rest.slice(1));
      if (typeof markup !== 'string') return markup;
      markup = expiryLabels(markup.replace(/>Coverage ended</g, '>Expired<'), status);
      if (jma) return stripIntroduction(markup).replace('</svg>', limitedMarkup(f, coverage, status) + '</svg>');
      if (status.allExpired && meta?.view === 'factory') {
        markup = stripIntroduction(markup);
        let intro = '<g data-vx-factory-expired="true">' + svgText('Factory coverage: Expired',64,310,34,'#112943',750);
        intro += svgText('Basic, powertrain and high-tech factory limits have ended.',64,360,23,'#64748b');
        intro += svgRect(64,407,824,183,'#f5f8fb','#dbe4ed');
        intro += svgText(asIs(f, status) ? 'AS-IS factory-coverage starting point' : 'Your used-vehicle coverage starting point',84,447,25,'#112943',700);
        intro += svgText(coverage.shown && coverage.inspected ? 'Your dealership has inspected and reconditioned this vehicle.' : 'Let’s review the coverage included with your vehicle.',84,491,20,'#334c63');
        intro += svgText(coverage.shown ? 'Next, we add your included JM&A limited powertrain protection.' : 'Next, compare the available protection for the road ahead.',84,535,19,'#334c63');
        intro += svgText('Dealer warranties and any other documented coverage remain separate.',64,639,18,'#64748b');
        intro += svgText(coverage.shown ? 'Included protection first. Upgrade options next.' : 'Your Premium Wrap options',64,713,26,'#112943',700) + '</g>';
        markup = markup.replace('</svg>', intro + '</svg>');
      }
      if (status.allExpired && meta?.view === 'package') {
        markup = markup.replace(/<text\b[^>]*>Mis-built[\s\S]*?<\/text>/, '').replace(/>Coverage for qualifying breakdowns beyond factory defects\*</, '>Protection for the years and miles ahead*<').replace(/>Factory coverage focuses on covered defects\*</, '>Factory coverage expired · review your protection options<');
      }
      if (coverage.shown && meta?.view === 'package') markup = markup.replace(/<text\b([^>]*\bx="970"[^>]*\by="417"[^>]*)>[\s\S]*?<\/text>/, '<text $1>' + esc('Included JM&A: ' + format(coverage.months) + (coverage.months === 1 ? ' month' : ' months') + ' / ' + format(coverage.miles) + ' additional miles · $0') + '</text>');
      return markup;
    };
  }
  if (typeof v54CustomProductRows === 'function') { const previous = v54CustomProductRows; globalThis.v54CustomProductRows = function(...args) { return previous.apply(this, args).filter(p => !isLimited(p)); }; }
  if (typeof v54AppendCoverageReveals === 'function') { const previous = v54AppendCoverageReveals; globalThis.v54AppendCoverageReveals = function(steps,f,c,...args) { const result = previous.call(this,steps,f,c,...args); appendSequence(steps,f,c); return result; }; }
  if (typeof v38SetProduct === 'function') { const previous = v38SetProduct; globalThis.v38SetProduct = function(id,key,value,...args) { const p = products().find(p => String(p.id) === String(id)); const result = previous.call(this,id,key,isLimited(p) && key === 'price' ? '0' : value,...args); synchronize(); return result; }; }
  if (typeof globalThis.V59CleanupCoverage?.issues === 'function') {
    const previous = globalThis.V59CleanupCoverage;
    const issues = function(...args) { return reconcileCoverageIssues(previous.issues.apply(previous, args)); };
    globalThis.V59CleanupCoverage = Object.freeze({...previous, issues});
    if (globalThis.v59CleanupCoverageIssues === previous.issues) globalThis.v59CleanupCoverageIssues = issues;
  }
  for (const name of ['v38RenderBoard','v38RenderMenu']) { const previous = globalThis[name]; if (typeof previous === 'function') globalThis[name] = function(...args) { synchronize(); const result = previous.apply(this,args); includedMenu(); return result; }; }
  for (const name of ['v38RenderManager','v38OpenManager']) { const previous = globalThis[name]; if (typeof previous === 'function') globalThis[name] = function(...args) { synchronize(); const result = previous.apply(this,args); mount(); return result; }; }
  if (typeof collectForm === 'function') { const previous = collectForm; globalThis.collectForm = function(...args) { synchronize(); return previous.apply(this,args); }; }
  if (typeof v40SyncDeck === 'function') { const previous = v40SyncDeck; globalThis.v40SyncDeck = function(...args) { synchronize(); return previous.apply(this,args); }; }
  globalThis.VXUsedCoverage = Object.freeze({version: 'R5.10.16', factoryStatus, limited, asIs, setOptions, synchronize, mount, focusCPO, appendSequence, limitedMarkup, includedMenu});
  synchronize(); mount();
})();
