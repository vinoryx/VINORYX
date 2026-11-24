/* VINORYX R5.10.5 — VIN-first vehicle identity. Inject after the private program. */
(function vinoryxVinIdentity() {
'use strict';
if (globalThis.VXVinIdentity || typeof state === 'undefined') return;
const RECORD = '_vxVinIdentity';
const KEYS = ['year', 'make', 'model', 'trim'];
const CACHE_TTL = 30 * 60 * 1000;
const cache = new Map(), pending = new Map(), failures = new Map();
const captureEvidence = new WeakMap(), decodedRequests = new WeakMap();
let active = null, activeVIN = '', activeEpoch, generation = 0;
let timer = null, running = null, enforcing = false, refreshing = false;
let importing = 0, pendingCapture = null, editorScope = '', editorDraft = null, vinDraft = null;
let inputRevision = 0, importRevision = 0;
let activeMaster = null;
const text = value => String(value ?? '').trim().replace(/\s+/g, ' ');
const vinText = value => text(value).replace(/\s/g, '').toUpperCase();
const validVIN = value => /^[A-HJ-NPR-Z0-9]{17}$/.test(value);
const epoch = () => globalThis.VXDealSession?.epoch;
const form = () => state.form || (state.form = {});
const facts = () => typeof v34Deal !== 'undefined' ? (v34Deal.facts || (v34Deal.facts = {})) : {};
const currentVIN = () => vinText(form().vin || facts().vin);
const copy = value => value == null ? value : JSON.parse(JSON.stringify(value));
const key = value => text(value).replace(/[^a-z0-9]/gi, '').toUpperCase();
const model = (value, make) => typeof canonicalModel === 'function' ? canonicalModel(value, make) : text(value);
const cleanMake = value => typeof v18CanonicalMake === 'function' && v18CanonicalMake(value) ||
  (typeof canonicalMakeDisplay === 'function' ? canonicalMakeDisplay(value) : text(value));
function identity(value = {}) {
  return {year: /^\d{4}$/.test(text(value.year)) ? text(value.year) : '',
    make: text(value.make) ? cleanMake(value.make) : '',
    model: model(value.model, value.make), trim: text(value.trim)};
}
function sameIdentity(a, b) { return KEYS.every(k => key(a?.[k]) === key(b?.[k])); }
function stale() { return Object.assign(new Error('Vehicle changed. Earlier VIN result ignored.'), {vxStale: true}); }
function safeCall(name, ...args) {
  try { const fn = globalThis[name]; if (typeof fn === 'function') return fn(...args); } catch (_) {}
}
function savedRecord() {
  const value = form()[RECORD];
  return value && value.version === 1 && value.vin === currentVIN() ? value : null;
}
function remember(record) { active = record; form()[RECORD] = record; return record; }
function newRecord(vin, captured, source = 'existing') {
  return {version: 1, vin, source, captured: identity(captured), decoded: null, manual: null,
    status: validVIN(vin) ? 'pending' : vin ? 'invalid' : 'missing', warning: '', reason: ''};
}
function manualFromExisting(record) {
  const f = form(), value = globalThis.VXModelRepair?.manualValue(f, record.vin);
  if (value && value !== record.manual?.model) {
    // The existing manager editor saves only the model. It must not silently
    // turn an OCR year or make into a full manual override.
    record.manual = {model: value};
    record.manualFields = ['model'];
    record.status = 'manual';
  }
}
function observe() {
  const vin = currentVIN(), nowEpoch = epoch();
  if (vin !== activeVIN || nowEpoch !== activeEpoch) {
    const old = active, sameForm = form()[RECORD] === old;
    generation++; clearTimeout(timer); timer = null; running = null;
    active = null; activeVIN = vin; activeEpoch = nowEpoch;
    editorDraft = null; vinDraft = null; editorScope = '';
    // A VIN edited or cleared in place cannot carry the previous decoded identity.
    if (sameForm && old && old.vin !== vin) {
      for (const k of KEYS) {
        if (key(form()[k]) === key(old.manual?.[k] || old.decoded?.[k])) form()[k] = '';
        if (key(facts()[k]) === key(old.manual?.[k] || old.decoded?.[k])) facts()[k] = '';
      }
      delete form()[RECORD];
      delete form()._vxManualModel;
      for (const k of KEYS) if (form()._vxManualFields) delete form()._vxManualFields[k];
      state.vinDecoded = null; state.vinSpecs = null;
    }
  }
  let record = savedRecord();
  if (!record && active?.vin === vin) record = remember(active);
  if (!record && vin) {
    record = remember(newRecord(vin, form()));
    const known = state.vinDecoded;
    if (known?.vin === vin && known.year && known.make && model(known.model, known.make)) {
      // Older decodes are rechecked once: they did not retain vPIC error codes.
      record.captured = identity(known);
    }
  }
  if (record) { active = record; manualFromExisting(record); }
  return record;
}
function chosen(record) {
  if (record?.manual) return {...(record.decoded || record.captured), ...record.manual};
  if (record?.decoded) return record.decoded;
  if (record) return {...record.captured, model: '', trim: ''};
  return null;
}
function enforce() {
  if (enforcing || importing) return active;
  enforcing = true;
  try {
    const record = observe(), selected = chosen(record);
    if (selected) {
      const f = form(), a = facts();
      for (const k of KEYS) { f[k] = text(selected[k]); a[k] = f[k]; }
      if (record.decoded && !record.manual) {
        const d = record.decoded;
        state.vinDecoded = {vin: record.vin, year: Number(d.year), make: d.make, model: d.model, trim: d.trim};
        state.vinSpecs = copy(d.specs || {});
      } else if (record.manual || !record.decoded) { state.vinDecoded = null; state.vinSpecs = null; }
    }
    if (record && validVIN(record.vin) && !record.decoded && !running && !timer && !failures.has(record.vin)) schedule();
    return record;
  } finally { enforcing = false; }
}
function storeCache(vin, decoded) {
  cache.delete(vin); cache.set(vin, {at: Date.now(), value: copy(decoded)});
  while (cache.size > 40) cache.delete(cache.keys().next().value);
}
function cached(vin) {
  const hit = cache.get(vin);
  if (!hit || Date.now() - hit.at > CACHE_TTL) { cache.delete(vin); return null; }
  return copy(hit.value);
}
async function fetchVIN(vin) {
  // Reuse the program's existing public vPIC transport, timeout and CORS policy.
  let rows;
  try { rows = await vpicFetch('DecodeVinValuesExtended/' + encodeURIComponent(vin) + '?format=json'); }
  catch (error) {
    try { rows = await vpicFetch('DecodeVinValues/' + encodeURIComponent(vin) + '?format=json'); }
    catch (_) { throw error; }
  }
  let info = rows?.[0];
  if (!info) throw new Error('unavailable');
  if (!info.ModelYear || !info.Make || !model(info.Model, info.Make)) {
    try {
      const alternative = await vpicFetch('DecodeVinValues/' + encodeURIComponent(vin) + '?format=json');
      const row = alternative?.[0];
      if (row) {
        info = {...info};
        for (const [k, value] of Object.entries(row)) if (!text(info[k]) || k === 'Model' && !model(info[k], info.Make)) info[k] = value;
      }
    } catch (_) {}
  }
  const year = text(info.ModelYear), make = cleanMake(info.Make), name = model(info.Model, make);
  const codes = text(info.ErrorCode).split(/[,;\s]+/).filter(c => c && c !== '0');
  if (!/^\d{4}$/.test(year) || Number(year) < 1981 || !text(info.Make) || !name)
    throw Object.assign(new Error('incomplete'), {vxIncomplete: true});
  // Invalid VIN / check-digit / uncorrectable errors must not become a claimed match.
  const invalidCodes = codes.filter(code => !['6', '8'].includes(code));
  if (invalidCodes.length) throw Object.assign(new Error('VIN needs review'), {vxInvalidDecode: true});
  const trim = typeof canonicalTrim === 'function' ? canonicalTrim(info.Trim || '') : text(info.Trim);
  return {vin, year, make, model: name, trim,
    warning: codes.length ? 'NHTSA returned a partial or unavailable-field warning. Confirm the VIN details.' : '',
    codes, specs: {body: info.BodyClass || '', drive: info.DriveType || '', fuel: info.FuelTypePrimary || '',
      secondaryFuel: info.FuelTypeSecondary || '', destinationMarket: info.DestinationMarket || '',
      engine: info.EngineModel || '', liters: info.DisplacementL || '', cylinders: info.EngineCylinders || '',
      transmission: info.TransmissionStyle || ''}};
}
function lookup(vin, force = false) {
  if (!validVIN(vin)) return Promise.reject(Object.assign(new Error('invalid'), {vxInvalidDecode: true}));
  const hit = !force && cached(vin);
  if (hit) return Promise.resolve(hit);
  if (pending.has(vin)) return pending.get(vin);
  const failedAt = failures.get(vin);
  if (!force && failedAt && Date.now() - failedAt < 30000) return Promise.reject(new Error('unavailable'));
  failures.delete(vin);
  const request = fetchVIN(vin).then(decoded => {storeCache(vin, decoded); return decoded;})
    .catch(error => {failures.set(vin, Date.now()); throw error;})
    .finally(() => pending.delete(vin));
  pending.set(vin, request); return request;
}
function stillCurrent(token) {
  return token.generation === generation && token.epoch === epoch() && token.vin === currentVIN() &&
    (form()[RECORD] === token.record || active === token.record);
}
function syncInputs() {
  const f = form();
  for (const k of ['vin', 'year', 'make', 'trim']) {
    const node = document.getElementById('fld_' + k);
    if (node && node !== document.activeElement) node.value = f[k] || '';
  }
  const make = document.getElementById('manufacturerTop');
  if (make) make.value = f.make || '';
  const dropdown = document.getElementById('fld_model'), manual = document.getElementById('fld_modelManual');
  if (dropdown && dropdown !== document.activeElement && manual !== document.activeElement) {
    const option = Array.from(dropdown.options || []).find(o => key(o.value) === key(f.model) && o.value !== '__MANUAL__');
    dropdown.value = option ? option.value : f.model ? '__MANUAL__' : '';
    if (manual) {manual.value = option ? '' : f.model || ''; manual.classList.toggle('active', !!f.model && !option);}
  }
}
function restoreMasterDeal(context) {
  if (!context || context.restored || form() === context.form || !stillCurrent(context.token)) return;
  const loaded = form(), before = context.before;
  // A manufacturer master includes demonstration buyer/mileage fields. Keep
  // its layouts and coverage setup, but never treat those values as deal data.
  Object.assign(loaded, before);
  const personal = new Set(['customer', 'coBuyer', 'phone', 'mobile', 'email', 'stock', 'odometer', 'annualmiles',
    'inservice', 'transaction', 'cposale', 'cpoodometer', 'cpoend', 'cpomiles', 'cpopowerend', 'cpopowermiles',
    'cposource', 'darwinDealNumber', 'darwinStoreId', 'amountFinanced', 'cashDown', 'tradeAllowance', 'tradePayoff',
    'basePayment', 'payment', 'apr', 'term', 'leaseTerm']);
  for (const k of Object.keys(loaded)) {
    if ((personal.has(k) || /^(?:customer|coBuyer|price|phone|mobile|email)/i.test(k)) && !Object.hasOwn(before, k))
      loaded[k] = k === 'priceConfirmed' ? 'NO' : '';
  }
  for (const k of personal) if (!Object.hasOwn(before, k)) loaded[k] = '';
  loaded.make = context.make; loaded.vehiclecondition = context.vehicleType;
  loaded[RECORD] = context.token.record;
  context.restored = true;
}
function refresh(save = false) {
  if (refreshing) return;
  refreshing = true;
  try {
    enforce(); syncInputs();
    safeCall('paintVehicleName'); safeCall('v38RenderMenu'); safeCall('v38RenderManager');
    safeCall('v46ScheduleVisibleSlides');
    if (save) safeCall('v49ScheduleSave');
    mount();
  } finally { refreshing = false; }
}
async function resolveCurrent(force = false) {
  clearTimeout(timer); timer = null;
  const record = observe();
  if (!record || !validVIN(record.vin)) {mount(); return false;}
  if (running?.record === record) return running.promise;
  const token = {generation, epoch: epoch(), vin: record.vin, record};
  record.status = record.manual ? 'manual' : 'pending'; record.reason = '';
  const task = (async () => {
    try {
      const decoded = await lookup(token.vin, force);
      if (!stillCurrent(token)) return false;
      const selected = {...decoded, ...(record.manual || {})};
      const vehicleType = typeof v19VinType === 'function' ? v19VinType(selected) : form().vehiclecondition;
      const reloadMaster = typeof openBundledDeck === 'function' &&
        (!state.zip || form().make !== selected.make || form().vehiclecondition !== vehicleType);
      record.decoded = copy(decoded); record.warning = decoded.warning;
      record.status = record.manual ? 'manual' : decoded.warning ? 'review' : 'decoded';
      if (reloadMaster) {
        const makeInput = document.getElementById('manufacturerTop'), typeInput = document.getElementById('vehicleTypeTop');
        if (makeInput) makeInput.value = selected.make;
        if (typeInput && vehicleType) typeInput.value = vehicleType;
        // Retain the current deal's fields, using the original guarded master
        // loader; this keeps the OEM basis aligned with decoded make/year.
        if (makeInput?.value) {
          const master = {token, make: selected.make, vehicleType, before: {...form()}, form: form(), restored: false};
          activeMaster = master;
          try {
            await openBundledDeck(true, () => {
              if (!stillCurrent(token)) throw stale();
              // Capture the latest edits immediately before the async master
              // commits, including quick VSC edits made during the lookup.
              master.before = {...form()}; master.form = form(); master.restored = false;
            });
            restoreMasterDeal(master);
          } finally {if (activeMaster === master) activeMaster = null;}
        }
        if (!stillCurrent(token)) return false;
        remember(record);
      }
      enforce();
      safeCall('invalidateCPO'); safeCall('applyOEM'); safeCall('updateOEMPreview');
      const verified = document.getElementById('verifiedInput'); if (verified) verified.checked = false;
      refresh(true); return true;
    } catch (error) {
      if (!stillCurrent(token)) return false;
      record.status = record.manual ? 'manual' : error.vxInvalidDecode ? 'review' : 'unavailable';
      record.reason = error.vxInvalidDecode ? 'NHTSA could not confirm this VIN. Check all 17 characters.' :
        error.vxIncomplete ? 'NHTSA did not identify a complete year, make and model.' : 'VIN lookup is unavailable. Retry or enter the vehicle manually.';
      refresh(); return false;
    } finally { if (running?.token === token) {running = null; mount();} }
  })();
  running = {token, record, promise: task}; mount(); return task;
}
function schedule() {
  clearTimeout(timer);
  timer = setTimeout(() => {timer = null; void resolveCurrent();}, 250);
}
function comparison(record) {
  if (!record?.decoded) return '';
  const differences = ['year', 'make', 'model'].filter(k => text(record.captured?.[k]) && key(record.captured[k]) !== key(record.decoded[k]));
  if (!differences.length) return record.source === 'capture' ? 'Captured vehicle details match the VIN result.' : '';
  const label = record.source === 'capture' ? 'Screenshot' : 'Previous details';
  return label + ' mismatch: ' + differences.map(k => k + ' “' + record.captured[k] + '” → VIN “' + record.decoded[k] + '”').join('; ') + '.';
}
function status(record) {
  if (!record) return {title: 'Vehicle model from VIN', detail: 'Enter a 17-character VIN to identify the vehicle. Manual entry remains available.'};
  const decodedLabel = record.decoded ? ['year', 'make', 'model'].map(k => record.decoded[k]).filter(Boolean).join(' ') : '';
  if (record.manual) return {title: 'Manual vehicle correction saved', detail: (record.manualFields?.length === 1 ? 'Your model correction is used with the VIN year and make when available. ' : 'Your correction is used in the presentation. ') + (decodedLabel ? 'VIN result: ' + decodedLabel + '. Choose Use VIN details to restore it.' : 'VIN lookup remains available.')};
  if (record.status === 'decoded') return {title: 'Vehicle identified by VIN', detail: decodedLabel + '. Presentation uses the VIN year, make and model.'};
  if (record.status === 'review') return {title: 'VIN details need review', detail: record.reason || record.warning};
  if (record.status === 'pending') return {title: 'Checking vehicle by VIN…', detail: 'The screenshot model is held for comparison while NHTSA identifies the vehicle.'};
  if (record.status === 'invalid') return {title: 'Check the VIN', detail: 'Use 17 characters without I, O or Q. Manual vehicle entry is available.'};
  return {title: 'Vehicle model not confirmed', detail: record.reason || 'Enter the vehicle manually or retry VIN lookup. You can still present.'};
}
function managerDocument() {
  try { return typeof v38Manager !== 'undefined' && v38Manager && !v38Manager.closed ? v38Manager.document : null; }
  catch (_) { return null; }
}
function scope() { return String(epoch()) + '|' + currentVIN() + '|' + generation; }
function mount() {
  const doc = managerDocument(), host = doc?.getElementById('vxVehicleVerify');
  if (!host) return;
  let panel = doc.getElementById('vxVinIdentityPanel');
  if (!panel) {
    const style = doc.createElement('style'); style.id = 'vxVinIdentityStyle';
    style.textContent = '#vxVinIdentityPanel{margin:0 10px 10px;padding:10px;border:1px solid #52677c;border-radius:7px;background:#203247}#vxVinIdentityPanel p{margin:5px 0;font-size:12px;line-height:1.45}#vxVinIdentityPanel strong{font-size:12px}#vxVinIdentityPanel [data-vx-vin-comparison]{color:#f1cf88}#vxVinIdentityPanel .vx-vin-actions{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}#vxVinIdentityPanel details>summary{padding:8px 0!important;font-size:12px}#vxVinIdentityPanel form{display:grid;grid-template-columns:1fr 1fr;gap:7px}#vxVinIdentityPanel [data-vx-identity-message],#vxVinIdentityPanel form button{grid-column:1/-1}';
    if (!doc.getElementById(style.id)) doc.head.appendChild(style);
    panel = doc.createElement('div'); panel.id = 'vxVinIdentityPanel';
    panel.innerHTML = '<strong data-vx-vin-state role="status" aria-live="polite"></strong><p data-vx-vin-summary></p><label>VIN for vehicle lookup<input data-vx-identity-vin maxlength="17" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="17-character VIN"></label><p data-vx-vin-comparison></p><div class="vx-vin-actions"><button type="button" data-vx-vin-retry>Identify by VIN</button><button type="button" data-vx-vin-use>Use VIN details</button></div><small role="status" data-vx-vin-message></small><details data-vx-identity-editor><summary>Quick vehicle correction</summary><form data-vx-identity-form><label>Year<input data-vx-identity-field="year" name="year" inputmode="numeric" maxlength="4" autocomplete="off"></label><label>Make<input data-vx-identity-field="make" name="make" maxlength="60" autocomplete="off"></label><label>Model<input data-vx-identity-field="model" name="model" maxlength="80" autocomplete="off"></label><label>Trim (optional)<input data-vx-identity-field="trim" name="trim" maxlength="80" autocomplete="off"></label><button type="submit">Save vehicle correction</button><small role="status" data-vx-identity-message></small></form></details>';
    host.appendChild(panel);
    const vinInput = panel.querySelector('[data-vx-identity-vin]');
    vinInput.addEventListener('input', () => {vinDraft = vinText(vinInput.value); vinInput.value = vinDraft; panel.querySelector('[data-vx-vin-retry]').disabled = false;});
    const identify = async () => {
      const note = panel.querySelector('[data-vx-vin-message]');
      try {note.textContent = ''; await setVIN(vinInput.value);}
      catch (error) {note.textContent = error.message;}
    };
    vinInput.addEventListener('keydown', event => {if (event.key === 'Enter') {event.preventDefault(); void identify();}});
    panel.querySelector('[data-vx-vin-retry]').addEventListener('click', () => {void identify();});
    panel.querySelector('[data-vx-vin-use]').addEventListener('click', useVIN);
    const editor = panel.querySelector('[data-vx-identity-form]');
    editor.addEventListener('input', event => {
      const k = event.target.dataset.vxIdentityField;
      if (KEYS.includes(k)) {editorScope = scope(); editorDraft = editorDraft || identity(form()); editorDraft[k] = event.target.value;}
    });
    editor.addEventListener('submit', event => {
      event.preventDefault(); const message = panel.querySelector('[data-vx-identity-message]');
      const values = Object.fromEntries(KEYS.map(k => [k, editor.elements.namedItem(k).value]));
      try {saveManual(values); message.textContent = 'Saved. The presentation uses your correction.';}
      catch (error) {message.textContent = error.message;}
    });
  }
  const record = active || savedRecord(), message = status(record);
  panel.querySelector('[data-vx-vin-state]').textContent = message.title;
  panel.querySelector('[data-vx-vin-summary]').textContent = message.detail;
  panel.querySelector('[data-vx-vin-comparison]').textContent = comparison(record);
  const vinInput = panel.querySelector('[data-vx-identity-vin]');
  if (vinInput !== doc.activeElement) vinInput.value = vinDraft ?? currentVIN();
  panel.querySelector('[data-vx-vin-retry]').disabled = !!running && vinText(vinInput.value) === currentVIN();
  panel.querySelector('[data-vx-vin-use]').hidden = !record?.manual || !record.decoded;
  if (editorScope !== scope()) {editorScope = scope(); editorDraft = null;}
  const draft = editorDraft || identity(form());
  for (const k of KEYS) {
    const input = panel.querySelector('[data-vx-identity-field="' + k + '"]');
    if (input !== doc.activeElement) input.value = draft[k] || '';
  }
}
function saveManual(values) {
  if (typeof v59QC !== 'undefined' && v59QC.importBusy || typeof v49Restoring !== 'undefined' && v49Restoring)
    throw new Error('Finish importing or recalling the current deal, then save the correction.');
  const chosen = identity(values);
  if (!chosen.year || Number(chosen.year) < 1981) throw new Error('Enter a valid four-digit vehicle year.');
  if (!chosen.make || !chosen.model) throw new Error('Enter the vehicle make and model.');
  let record = observe();
  if (!record) record = remember(newRecord(currentVIN(), form()));
  record.manual = chosen; record.manualFields = KEYS.slice(); record.status = 'manual';
  for (const k of KEYS) {form()[k] = chosen[k]; facts()[k] = chosen[k]; globalThis.VXDealSession?.mark(k, chosen[k]);}
  globalThis.VXModelRepair?.rememberValue(form(), chosen.model);
  state.vinDecoded = null; state.vinSpecs = null; editorDraft = null;
  safeCall('invalidateCPO'); safeCall('applyOEM'); safeCall('updateOEMPreview');
  const verified = document.getElementById('verifiedInput'); if (verified) verified.checked = false;
  if (typeof v34Dirty !== 'undefined') v34Dirty = true;
  refresh(true); return copy(chosen);
}
function useVIN() {
  const record = observe(); if (!record?.decoded) return false;
  record.manual = null; record.manualFields = []; record.status = record.decoded.warning ? 'review' : 'decoded';
  delete form()._vxManualModel;
  for (const k of KEYS) if (form()._vxManualFields) delete form()._vxManualFields[k];
  editorDraft = null; enforce(); safeCall('invalidateCPO'); safeCall('applyOEM'); safeCall('updateOEMPreview');
  refresh(true); return true;
}
async function setVIN(rawVIN) {
  if (typeof v59QC !== 'undefined' && v59QC.importBusy || typeof v49Restoring !== 'undefined' && v49Restoring)
    throw new Error('Finish importing or recalling the current deal, then update its VIN.');
  const vin = vinText(rawVIN);
  if (!validVIN(vin)) throw new Error('Enter all 17 VIN characters without I, O or Q.');
  if (vin !== currentVIN()) {
    const before = observe(), captured = copy(before?.captured || identity(form()));
    inputRevision++; form().vin = vin; facts().vin = vin;
    globalThis.VXDealSession?.mark('vin', vin);
    observe(); remember(newRecord(vin, captured, before?.source || 'existing'));
    const quick = document.getElementById('vinQuickTop'); if (quick) quick.value = vin;
    const field = document.getElementById('fld_vin'); if (field) field.value = vin;
    const verified = document.getElementById('verifiedInput'); if (verified) verified.checked = false;
    vinDraft = null; refresh(true);
  }
  return resolveCurrent(failures.has(vin));
}

// Capture only the identity evidence before the existing same-deal/manual merge.
if (globalThis.VXDealSession?.prepare) {
  const previous = VXDealSession.prepare;
  VXDealSession.prepare = async function(token, rawFacts, fields, ...args) {
    const evidence = {...identity({...rawFacts, ...fields}), vin: vinText(fields?.vin || rawFacts?.vin)};
    captureEvidence.set(token, evidence);
    const result = await previous.call(this, token, rawFacts, fields, ...args);
    pendingCapture = {token, evidence}; return result;
  };
  const finish = VXDealSession.finish;
  VXDealSession.finish = function(token) {
    if (pendingCapture?.token === token) pendingCapture = null;
    const result = finish.apply(this, arguments); enforce(); mount(); return result;
  };
}
if (typeof v20ApplyDeal === 'function') {
  const previous = v20ApplyDeal;
  v20ApplyDeal = async function(rawFields) {
    importRevision++;
    const incoming = {...rawFields}, vin = vinText(incoming.vin || (globalThis.VXDealSession?.captureChoice === 'same' ? currentVIN() : ''));
    const evidence = pendingCapture?.evidence?.vin === vin ? pendingCapture.evidence : {...identity(rawFields), vin};
    let record = validVIN(vin) && vin === currentVIN() ? observe() : null;
    const beforeEpoch = epoch(), beforeGeneration = generation;
    record = record || newRecord(vin, evidence, 'capture');
    record.source = 'capture'; record.captured = identity(evidence);
    const hit = validVIN(vin) && cached(vin);
    if (hit) {record.decoded = hit; record.status = record.manual ? 'manual' : hit.warning ? 'review' : 'decoded'; record.warning = hit.warning;}
    // Missing make is the one import path that requires VIN data before the
    // existing manufacturer master can load. Ordinary imports remain immediate.
    if (!incoming.make && validVIN(vin) && !record.decoded) {
      try {record.decoded = await lookup(vin);} catch (_) {}
      if (beforeEpoch !== epoch() || beforeGeneration !== generation) throw stale();
    }
    const selected = chosen(record);
    if (selected) Object.assign(incoming, identity(selected));
    if (vin) incoming.vin = vin;
    importing++;
    try {
      const result = await previous.call(this, incoming);
      if (beforeEpoch !== epoch() || vin && vin !== currentVIN()) throw stale();
      observe(); remember(record); manualFromExisting(record);
      return result;
    } finally {
      importing--; if (!importing) {enforce(); syncInputs(); mount();}
    }
  };
}
// Both original VIN buttons share this function; retain their existing loading,
// manufacturer-master, condition and warranty workflow while adding stale guards.
if (typeof v18GetVIN === 'function') {
  v18GetVIN = async function(rawVIN) {
    const vin = vinText(rawVIN), requestEpoch = epoch(), initialVIN = currentVIN();
    const initialInput = inputRevision, initialImport = importRevision;
    const startInput = document.getElementById('vinQuickTop'), fieldInput = document.getElementById('fld_vin');
    const watched = [startInput, fieldInput].filter(el => el && vinText(el.value) === vin);
    const isCurrent = () => requestEpoch === epoch() && initialInput === inputRevision && initialImport === importRevision && watched.every(el => !el.isConnected || vinText(el.value) === vin) &&
      (!currentVIN() || currentVIN() === initialVIN || currentVIN() === vin);
    const decoded = copy(await lookup(vin));
    if (!isCurrent()) throw stale();
    decodedRequests.set(decoded, isCurrent); return decoded;
  };
}
if (typeof v18SetDecodedFields === 'function') {
  const previous = v18SetDecodedFields;
  v18SetDecodedFields = function(decoded) {
    if (decodedRequests.has(decoded) && !decodedRequests.get(decoded)()) throw stale();
    const old = currentVIN() === decoded.vin ? observe() : null;
    const record = old || newRecord(decoded.vin, form());
    record.decoded = copy(decoded); record.warning = decoded.warning || '';
    record.status = record.manual ? 'manual' : record.warning ? 'review' : 'decoded';
    const result = previous.apply(this, arguments);
    observe(); remember(record); enforce(); refresh(true); return result;
  };
}
if (typeof invalidateVINMatch === 'function') {
  const previous = invalidateVINMatch;
  invalidateVINMatch = function() {
    const result = previous.apply(this, arguments); const record = observe();
    if (record) manualFromExisting(record);
    mount(); return result;
  };
}
// Reapply identity before any customer-facing renderer or saved form collection.
for (const name of ['v38RenderMenu', 'v38RenderManager', 'v34SyncCoreDealData', 'paintVehicleName', 'v59MenuIdentity']) {
  const previous = globalThis[name];
  if (typeof previous !== 'function') continue;
  globalThis[name] = function() {enforce(); const result = previous.apply(this, arguments); if (name === 'v38RenderManager') mount(); return result;};
}
if (typeof collectForm === 'function') {
  const previous = collectForm;
  collectForm = function() {enforce(); syncInputs(); const result = previous.apply(this, arguments); enforce(); return result;};
}
if (typeof uiForm === 'function') {
  const previous = uiForm;
  uiForm = function() {restoreMasterDeal(activeMaster); enforce(); const result = previous.apply(this, arguments); enforce(); syncInputs(); return result;};
}
document.addEventListener('input', event => {
  if (event.target.id === 'fld_vin' || event.target.id === 'vinQuickTop') inputRevision++;
  if (event.target.id === 'fld_vin') {
    form().vin = vinText(event.target.value); facts().vin = form().vin; enforce(); mount();
  }
});
globalThis.VXVinIdentity = Object.freeze({version: '5.10.4', refresh: () => refresh(), retry: () => resolveCurrent(true),
  setVIN, saveManual, useVIN, snapshot: () => copy(enforce()), comparison: () => comparison(enforce())});
enforce(); mount();
})();
