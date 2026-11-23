/* VINORYX R5.10.5: quick edits for the currently presented service contract.
 * Existing contract fields and start/mileage bases remain authoritative.
 * Wrap is an explicit designation only; it does not change covered components.
 */
(function vinoryxVSCQuickControls() {
  'use strict';
  if (globalThis.VXVSCQuick) return;

  const views = new WeakMap();
  const timeBases = ['TODAY', 'ORIGINAL'];
  const mileBases = ['TOTAL', 'ADDITIONAL'];
  const css = `
    body.vx-private #v38ManagerProducts .vx-vsc-quick {
      display:grid;grid-template-columns:76px minmax(120px,1.2fr) minmax(90px,.8fr) minmax(130px,1.2fr) minmax(105px,1fr);
      gap:5px 8px;flex:1 1 100%;min-width:0;padding-top:6px;border-top:1px solid #40566d;
    }
    body.vx-private #v38ManagerProducts .vx-vsc-quick label {
      display:flex;flex-direction:column;gap:4px;min-width:0;text-align:left;font-size:10px;color:#dce8f3;
    }
    body.vx-private #v38ManagerProducts .vx-vsc-quick .vx-vsc-wrap {
      flex-direction:row;align-items:center;gap:6px;align-self:center;font-size:12px;cursor:pointer;
    }
    body.vx-private #v38ManagerProducts .vx-vsc-quick .vx-vsc-wrap input {
      width:17px!important;height:17px!important;min-width:17px!important;margin:0;accent-color:#61c4ae;
    }
    body.vx-private #v38ManagerProducts .vx-vsc-quick select,
    body.vx-private #v38ManagerProducts .vx-vsc-quick input:not([type=checkbox]) {width:100%;box-sizing:border-box}
    body.vx-private #v38ManagerProducts .vx-vsc-quick input[aria-invalid=true] {outline:2px solid #f3a89f!important}
    body.vx-private #v38ManagerProducts .vx-vsc-quick-output {
      grid-column:1/-1;display:block;font-size:11px;line-height:1.4;color:#a9e1d2;margin:1px 0 0;
    }
    body.vx-private #v38ManagerProducts .vx-vsc-quick-error {color:#ffc3b9}
    @media(max-width:700px){
      body.vx-private #v38ManagerProducts .vx-vsc-quick {grid-template-columns:repeat(2,minmax(0,1fr))}
      body.vx-private #v38ManagerProducts .vx-vsc-quick .vx-vsc-wrap {grid-column:1/-1}
    }
  `;

  function form() { return typeof state === 'undefined' ? null : state.form; }
  function current() {
    const p = globalThis.VXCoverageTerms?.getPresentedOffer?.();
    return p && !p.deleted && !globalThis.VXCoverageTerms?.isLimited?.(p) ? p : null;
  }
  function managerDoc() {
    try { return typeof v38Manager !== 'undefined' && v38Manager && !v38Manager.closed ? v38Manager.document : null; }
    catch (_) { return null; }
  }
  function scope() {
    const f = form() || {};
    return JSON.stringify([globalThis.VXDealSession?.epoch ?? '', f.vin || '', f.darwinStoreId || '', f.darwinDealNumber || '', f.stock || '', f.customer || '']);
  }
  function basis() {
    const f = form() || {};
    return {
      time: timeBases.includes(f.planbasis) ? f.planbasis : '',
      miles: mileBases.includes(f.milebasis) ? f.milebasis : ''
    };
  }
  const displayNumber = value => Number(value).toLocaleString('en-US', { maximumFractionDigits:6 });

  function parseYears(raw) {
    const text = String(raw ?? '').trim();
    if (!text) return { value:null };
    if (!/^\d+(?:\.\d+)?$/.test(text)) return { error:'Enter years as a number, or leave blank to clear the term.' };
    const years = Number(text), months = Math.round(years * 12);
    if (!(years > 0) || months < 1 || months > 240 || Math.abs(years * 12 - months) > 0.00001)
      return { error:'Enter a positive term of 1–240 whole months (for example, 5.5 years = 66 months), or leave blank.' };
    return { value:months };
  }
  function parseMiles(raw) {
    const text = String(raw ?? '').trim();
    if (!text) return { value:null };
    if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(text)) return { error:'Enter whole miles, or leave blank to clear the mileage.' };
    const miles = Number(text.replace(/,/g,''));
    return Number.isInteger(miles) && miles > 0 && miles <= 1000000 ? { value:miles } :
      { error:'Enter 1–1,000,000 miles, or leave blank. Use Unlimited for a contract without a mileage limit.' };
  }
  function summary(p = current()) {
    if (!p) return '';
    const coverage = globalThis.VXCoverageTerms.offer(p), b = basis();
    const time = coverage.months == null ? 'Confirm term' : displayNumber(coverage.months) +
      (b.time === 'TODAY' ? ' additional months from today / delivery' : b.time === 'ORIGINAL' ? ' months total from original in-service' : ' months · select term start');
    const miles = coverage.unlimited ? 'Unlimited miles' : coverage.miles == null ? 'Confirm mileage' : displayNumber(coverage.miles) +
      (b.miles === 'ADDITIONAL' ? ' additional miles from the current odometer' : b.miles === 'TOTAL' ? ' miles total odometer limit' : ' miles · select mileage basis');
    return (p.vxVscWrap === true ? 'Wrap · ' : '') + time + ' / ' + miles;
  }
  function setNative(key,value) {
    const f = form(); if (!f) return;
    f[key] = value;
    const input = document.getElementById('fld_' + key);
    if (input) input.value = value;
  }
  function syncTermBlanks() {
    const p = current(); if (!p) return;
    // The old mileage push skips nulls. An explicit quick clear must also clear
    // its form value so collectForm/export cannot revive the previous limit.
    if (p.v59CleanupTermManual === true && p.v45TermMonths === null) setNative('planyears','');
    if (p.vxMileageManual === true && p.v45TermMiles === null) setNative('planmiles','');
  }
  function refresh() {
    syncTermBlanks();
    if (typeof v34Dirty !== 'undefined') v34Dirty = true;
    const hadLive = typeof v46LiveInput !== 'undefined', wasLive = hadLive && v46LiveInput;
    if (hadLive) v46LiveInput = true;
    try { if (typeof v38RenderMenu === 'function') v38RenderMenu(); }
    finally { if (hadLive) v46LiveInput = wasLive; }
    if (typeof v49ScheduleSave === 'function') v49ScheduleSave();
    if (typeof v46ScheduleVisibleSlides === 'function') v46ScheduleVisibleSlides();
    decorate(managerDoc());
    decorateMenu();
  }
  function edit(id,key,raw) {
    const p = current();
    if (!p || String(p.id) !== String(id)) return { ok:false, error:'The presented VSC changed. Review its current values before editing.' };
    if (key === 'wrap') {
      if (typeof raw !== 'boolean') return { ok:false, error:'Choose whether this contract is Wrap coverage.' };
      p.vxVscWrap = raw;
    } else if (key === 'timeBasis' || key === 'mileBasis') {
      const choices = key === 'timeBasis' ? timeBases : mileBases;
      if (!choices.includes(raw)) return { ok:false, error:'Choose a valid contract basis.' };
      // A deliberate basis change changes only the interpretation. Neither
      // current vehicle age nor odometer is ever added to the entered limit.
      setNative(key === 'timeBasis' ? 'planbasis' : 'milebasis', raw);
    } else if (key === 'years' || key === 'miles') {
      if (key === 'miles' && p.vxUnlimitedMiles === true) return { ok:false, error:'Turn off Unlimited before entering a mileage limit.' };
      const parsed = key === 'years' ? parseYears(raw) : parseMiles(raw);
      if (parsed.error) return { ok:false, error:parsed.error };
      const kind = key === 'years' ? 'months' : 'miles';
      if (typeof v45SetTerm !== 'function') return { ok:false, error:'The contract editor is not ready.' };
      v45SetTerm(p.id, kind, parsed.value === null ? '' : String(parsed.value));
      if (kind === 'months' && typeof v59CleanupRememberVSC === 'function')
        v59CleanupRememberVSC(parsed.value === null ? '' : String(parsed.value));
      if (parsed.value === null) setNative(kind === 'months' ? 'planyears' : 'planmiles','');
    } else return { ok:false, error:'Unknown quick-edit field.' };
    refresh();
    return { ok:true, summary:summary(p) };
  }

  function makeControl(doc, box, key, title, type, options) {
    const label = doc.createElement('label'), caption = doc.createElement('span');
    caption.dataset.vxVscQuickLabel = key; caption.textContent = title;
    const input = doc.createElement(type === 'select' ? 'select' : 'input');
    input.dataset.vxVscQuick = key;
    if (type !== 'select') input.type = type;
    if (type === 'select') for (const [value,text] of options) {
      const option = doc.createElement('option'); option.value = value; option.textContent = text;
      if (!value) option.disabled = true;
      input.append(option);
    }
    input.setAttribute('aria-label', title);
    if (key === 'years') { input.inputMode = 'decimal'; input.placeholder = 'e.g. 6'; }
    if (key === 'miles') { input.inputMode = 'numeric'; input.placeholder = 'e.g. 60,000'; }
    if (type === 'checkbox') { label.className = 'vx-vsc-wrap'; label.append(input, caption); }
    else label.append(caption, input);
    box.append(label);
    return input;
  }
  function decorate(doc) {
    if (!doc) return;
    const grid = doc.getElementById('v38ManagerProducts'); if (!grid) return;
    const p = current(), identity = scope(), old = views.get(doc);
    const same = !!old && old.scope === identity && old.product === p && old.form === form();
    const record = same ? old : { scope:identity, product:p, form:form(), error:'' };
    views.set(doc,record);
    for (const box of grid.querySelectorAll('.vx-vsc-quick')) if (!p || box.dataset.vxVscQuickId !== String(p.id)) box.remove();
    if (!p) return;
    const row = [...grid.querySelectorAll('.p-row')].find(item => item.querySelector('[data-v38-edit="name"]')?.dataset.v38Id === String(p.id));
    if (!row) return;
    if (!doc.getElementById('vxVscQuickStyle')) {
      const style = doc.createElement('style'); style.id = 'vxVscQuickStyle'; style.textContent = css; doc.head.append(style);
    }
    let box = row.querySelector('.vx-vsc-quick');
    if (!box) {
      box = doc.createElement('div'); box.className = 'vx-vsc-quick'; box.dataset.vxVscQuickId = String(p.id);
      box.setAttribute('role','group'); box.setAttribute('aria-label','Quick VSC coverage controls');
      makeControl(doc,box,'wrap','Wrap','checkbox');
      makeControl(doc,box,'timeBasis','Term starts','select',[['','Select term start'],['TODAY','Today / delivery'],['ORIGINAL','Original in-service']]);
      makeControl(doc,box,'years','Additional years','text');
      makeControl(doc,box,'mileBasis','Mileage means','select',[['','Select mileage basis'],['TOTAL','Total odometer limit'],['ADDITIONAL','Additional miles']]);
      makeControl(doc,box,'miles','Additional miles','text');
      const output = doc.createElement('output'); output.className = 'vx-vsc-quick-output'; output.setAttribute('aria-live','polite'); output.setAttribute('role','status'); box.append(output);
      (row.querySelector('.v59-vsc-fields') || row).append(box);
      box.addEventListener('change', e => {
        const control = e.target, key = control?.dataset?.vxVscQuick; if (!key) return;
        e.stopPropagation();
        const context = box._vxVscContext;
        if (!context || context.product !== current() || context.form !== form() || context.scope !== scope() || !box.isConnected) return;
        const result = edit(context.product.id,key,key === 'wrap' ? control.checked : control.value);
        const view = views.get(doc);
        if (view) { view.error = result.error || ''; view.invalid = result.ok ? '' : key; }
        control.setAttribute('aria-invalid', String(!result.ok));
        decorate(doc);
      });
      box.addEventListener('keydown', e => {
        if (e.key === 'Enter' && ['years','miles'].includes(e.target?.dataset?.vxVscQuick)) {
          e.preventDefault();
          e.target.dispatchEvent(new doc.defaultView.Event('change',{bubbles:true}));
        }
      });
    }
    box._vxVscContext = { product:p, form:form(), scope:identity };
    const b = basis(), coverage = globalThis.VXCoverageTerms.offer(p);
    const values = { wrap:p.vxVscWrap === true, timeBasis:b.time, mileBasis:b.miles,
      years:coverage.months === null ? '' : String(Number((coverage.months / 12).toFixed(6))),
      miles:p.v45TermMiles == null ? '' : String(p.v45TermMiles) };
    for (const input of box.querySelectorAll('[data-vx-vsc-quick]')) {
      const key = input.dataset.vxVscQuick;
      if (key === 'wrap') input.checked = values.wrap;
      else if (doc.activeElement !== input || !same) input.value = values[key];
      if (key === 'miles') input.disabled = coverage.unlimited;
      input.setAttribute('aria-invalid', String(record.invalid === key));
    }
    for (const [key,title] of [['years',b.time === 'TODAY' ? 'Additional years' : b.time === 'ORIGINAL' ? 'Contract years' : 'VSC years'],
      ['miles',b.miles === 'ADDITIONAL' ? 'Additional miles' : b.miles === 'TOTAL' ? 'Total odometer limit' : 'VSC miles']]) {
      box.querySelector('[data-vx-vsc-quick-label="' + key + '"]').textContent = title;
      box.querySelector('[data-vx-vsc-quick="' + key + '"]').setAttribute('aria-label',title);
    }
    const output = box.querySelector('output'); output.textContent = record.error || summary(p);
    output.classList.toggle('vx-vsc-quick-error',!!record.error);
  }
  function decorateMenu() {
    const area = document.getElementById('v34IncludedList'); if (!area) return;
    for (const item of area.querySelectorAll('.v38-item[data-v38-product]')) {
      const p = typeof v38Find === 'function' ? v38Find(item.dataset.v38Product) : null;
      const label = item.querySelector('.v38-item-name'); if (!label) continue;
      let badge = label.querySelector('[data-vx-vsc-wrap-label]');
      if (!p || p.vxVscWrap !== true || !globalThis.VXCoverageTerms?.isVSC?.(p) || globalThis.VXCoverageTerms?.isLimited?.(p)) { badge?.remove(); continue; }
      if (!badge) {
        badge = document.createElement('span'); badge.dataset.vxVscWrapLabel = '1';
        badge.style.cssText = 'display:block;font-size:11px;line-height:1.4;font-weight:650;color:#165d68';
        label.append(badge);
      }
      badge.textContent = 'Wrap coverage';
    }
  }

  if (typeof v45PushTermsToDeck === 'function') {
    const previous = v45PushTermsToDeck;
    v45PushTermsToDeck = function(...args) { const result = previous.apply(this,args); syncTermBlanks(); return result; };
  }
  if (typeof v38RenderManager === 'function') {
    const previous = v38RenderManager;
    v38RenderManager = function(...args) {
      const doc = managerDoc(), p = current(), identity = scope(), f = form(), active = doc?.activeElement;
      const view = doc && views.get(doc), same = view?.scope === identity && view?.product === p && view?.form === f;
      const focus = same && active?.dataset?.vxVscQuick ? { key:active.dataset.vxVscQuick, value:active.value, start:active.selectionStart, end:active.selectionEnd } : null;
      const result = previous.apply(this,args); decorate(doc);
      if (focus && p === current() && identity === scope() && f === form()) {
        const input = doc?.querySelector('.vx-vsc-quick [data-vx-vsc-quick="' + focus.key + '"]');
        if (input && input !== active) {
          if (['years','miles'].includes(focus.key)) input.value = focus.value;
          input.focus({preventScroll:true});
          if (Number.isInteger(focus.start)) try { input.setSelectionRange(focus.start,focus.end); } catch (_) {}
        }
      }
      return result;
    };
  }
  if (typeof v38RenderBoard === 'function') {
    const previous = v38RenderBoard;
    v38RenderBoard = function(...args) { const result = previous.apply(this,args); decorateMenu(); return result; };
  }
  if (typeof v32OverviewMarkup === 'function') {
    const previous = v32OverviewMarkup;
    v32OverviewMarkup = function(meta,f,c,...args) {
      const markup = previous.call(this,meta,f,c,...args), p = current();
      if (p?.vxVscWrap !== true || meta?.view !== 'package' || !c?.vsc || Number(meta.slot ?? -1) < 0 || typeof markup !== 'string') return markup;
      return markup.replace('</svg>','<text data-vx-vsc-wrap-label="1" x="868" y="425" text-anchor="end" font-family="Arial,Helvetica,sans-serif" font-size="13" font-weight="700" fill="#165d68">WRAP COVERAGE</text></svg>');
    };
  }
  if (typeof v59Reconcile === 'function') {
    const previous = v59Reconcile;
    v59Reconcile = function(prior,facts,fields,products,...args) {
      const result = previous.call(this,prior,facts,fields,products,...args);
      // Only the existing reconciler's confirmed same-deal one-to-one mapping
      // can carry this manually selected designation into a rescanned offer.
      if (result?.same && result.remap instanceof Map) for (const old of prior?.products || []) {
        const id = result.remap.get(String(old.id));
        if (id === undefined || typeof old.vxVscWrap !== 'boolean') continue;
        const matches = products.filter(item => String(item.id) === String(id));
        if (matches.length === 1) matches[0].vxVscWrap = old.vxVscWrap;
      }
      return result;
    };
  }
  globalThis.VXVSCQuick = Object.freeze({ version:'1.0', current, basis, parseYears, parseMiles, summary, edit, decorate, decorateMenu });
  decorate(managerDoc());
  decorateMenu();
})();
