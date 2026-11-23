/* VINORYX R5.10.5 — current-deal dealership identity and matching customer headers. */
(function vinoryxDealerIdentity() {
'use strict';
if (globalThis.VXDealerIdentity || typeof state === 'undefined') return;
const META = '_vxDealerIdentity';
const clean = value => String(value ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().replace(/\s+/g, ' ');
const idOf = value => {const s = clean(value).toUpperCase(); return /^[A-Z0-9_-]{1,65}$/.test(s) ? s : '';};
const form = () => state.form || (state.form = {});
const facts = () => typeof v34Deal !== 'undefined' ? (v34Deal.facts || (v34Deal.facts = {})) : {};
const epoch = () => globalThis.VXDealSession?.epoch;
const copy = value => value == null ? value : JSON.parse(JSON.stringify(value));
const captures = new WeakMap();
let syncing = false, rendering = false, workspaceSelection = '', recalling = false;
let draft = null, draftScope = '', mountScope = '';

// The hosted member build deliberately removes the employee/contact hub. Store
// identity has its own staff-free index so it never depends on that hub being
// present, a screenshot being imported, or a tax directory being configured.
// The old embedded index is a compatibility fallback for earlier owner files.
function bundledDirectory() {
  if (Array.isArray(globalThis.VXStoreDirectory?.rows)) {
    const stores = [], regions = {};
    for (const row of VXStoreDirectory.rows) {
      const id = idOf(row?.id), name = clean(row?.displayName || row?.name);
      if (!id || !name) continue;
      stores.push({id, name});
      regions[id] = {conflict: !!row.regionConflict,
        value: row.regionConflict ? '' : clean(row.region)};
    }
    return {stores, regions};
  }
  const source = document.getElementById('vxCompactManagerModule')?.textContent || '';
  const match = source.match(/const sourceRegions\s*=\s*(\{[\s\S]*?\})\s*,\s*sourceStores\s*=\s*(\[[\s\S]*?\]);/);
  if (!match) return {stores: [], regions: {}};
  try {
    const regions = JSON.parse(match[1]), stores = JSON.parse(match[2]);
    return {stores: Array.isArray(stores) ? stores : [], regions: regions && typeof regions === 'object' ? regions : {}};
  } catch (_) {return {stores: [], regions: {}};}
}
const bundled = bundledDirectory();
const bundledByID = new Map();
for (const row of bundled.stores) {
  const id = idOf(row?.id); if (!id) continue;
  if (!bundledByID.has(id)) bundledByID.set(id, []);
  bundledByID.get(id).push(row);
}
function exactDirectory(storeId, importedByID) {
  const id = idOf(storeId);
  if (!id) return {name: '', region: '', source: '', conflict: false, regionConflict: false};
  const imported = importedByID ? (importedByID.get(id) || []) :
    typeof v57Directory !== 'undefined' && Array.isArray(v57Directory) ? v57Directory.filter(r => idOf(r?.id) === id) : [];
  const embedded = bundledByID.get(id) || [];
  const candidates = imported.length ? imported : embedded;
  const names = [...new Set(candidates.map(r => clean(r.name)).filter(Boolean))];
  const namedRegions = [...new Set(imported.map(r => clean(r.region)).filter(Boolean))];
  const regionEntry = bundled.regions[id];
  const regionConflict = namedRegions.length > 1 || !namedRegions.length && !!regionEntry?.conflict;
  const region = namedRegions.length === 1 ? namedRegions[0] : !regionConflict ? clean(regionEntry?.value) : '';
  return {name: names.length === 1 ? names[0] : '', region, conflict: names.length > 1,
    regionConflict, source: imported.length ? 'imported directory' : embedded.length ? 'bundled VFI directory' : ''};
}
function searchDirectory(query) {
  const terms = clean(query).toLocaleLowerCase().split(' ').filter(Boolean);
  if (!terms.length) return [];
  const imported = typeof v57Directory !== 'undefined' && Array.isArray(v57Directory) ? v57Directory : [];
  const importedByID = new Map();
  for (const row of imported) {
    const id = idOf(row?.id); if (!id) continue;
    if (!importedByID.has(id)) importedByID.set(id, []);
    importedByID.get(id).push(row);
  }
  const ids = [...new Set([...importedByID.keys(), ...bundledByID.keys()])];
  const result = [];
  for (const storeId of ids) {
    const mapped = exactDirectory(storeId, importedByID);
    const exactImports = importedByID.get(storeId) || [];
    const candidates = exactImports.length ? exactImports : bundledByID.get(storeId) || [];
    const names = [...new Set(candidates.map(row => clean(row.name)).filter(Boolean))];
    const searchable = [storeId, ...names, mapped.region].join(' ').toLocaleLowerCase();
    if (terms.every(term => searchable.includes(term))) result.push({storeId, ...mapped});
  }
  const exact = idOf(query);
  return result.sort((a, b) => Number(b.storeId === exact) - Number(a.storeId === exact) ||
    a.storeId.localeCompare(b.storeId, undefined, {numeric: true}));
}
function stored() {
  for (const item of [form()[META], facts()[META]])
    if (item?.version === 1 && idOf(item.storeId)) return item;
  return null;
}
function resolve() {
  const saved = stored(), current = idOf(facts().darwinStoreId) || idOf(form().darwinStoreId);
  const id = current || idOf(saved?.storeId);
  if (!id) return {version: 1, storeId: '', name: '', region: '', source: '', manual: false, conflict: false, regionConflict: false};
  // A current capture/recall with a different store always replaces prior
  // dealership identity. Device-wide last-store and region caches are ignored.
  if (saved?.manual && saved.storeId === id) return {...saved, name: clean(saved.name), region: clean(saved.region)};
  const mapped = exactDirectory(id);
  return {version: 1, storeId: id, name: mapped.name, region: mapped.region, source: mapped.source,
    manual: false, conflict: mapped.conflict, regionConflict: mapped.regionConflict};
}
function write(record) {
  const f = form(), a = facts();
  for (const target of [f, a]) {
    target.darwinStoreId = record.storeId;
    target.dealershipName = record.name;
    target.dealershipRegion = record.region;
    target[META] = copy(record);
  }
  if (typeof v50StoreFallback !== 'undefined') v50StoreFallback = record.storeId;
  return record;
}
function syncIdentity() {
  if (syncing) return resolve();
  syncing = true;
  try {return write(resolve());} finally {syncing = false;}
}
function selectStore(raw, source = 'selected store') {
  const id = idOf(raw);
  if (!id) throw new Error('Enter the exact Store ID using letters, numbers, a dash or an underscore.');
  const existing = stored();
  if (existing?.storeId && existing.storeId !== id)
    for (const key of ['darwinStoreId', 'dealershipName', 'dealershipRegion']) if (form()._vxManualFields) delete form()._vxManualFields[key];
  const record = existing?.storeId === id && existing.manual ? {...existing} :
    {version: 1, storeId: id, ...exactDirectory(id), manual: false};
  record.selectedBy = source;
  write(record); draft = null; draftScope = '';
  return record;
}
function saveManual(values) {
  if (typeof v59QC !== 'undefined' && v59QC.importBusy || typeof v49Restoring !== 'undefined' && v49Restoring)
    throw new Error('Finish the current import or recall, then save dealership details.');
  const id = idOf(values.storeId), name = clean(values.name), region = clean(values.region);
  if (!id) throw new Error('Enter the exact Store ID.');
  if (!name || name.length > 120) throw new Error('Enter the confirmed dealership name, up to 120 characters.');
  if (region.length > 80) throw new Error('Keep the region name within 80 characters.');
  const record = {version: 1, storeId: id, name, region, source: 'confirmed for this deal', manual: true,
    conflict: false, regionConflict: !region};
  write(record); draft = null; draftScope = '';
  // Store and identity belong to the saved deal; a later screenshot for a
  // different store is still resolved before any previous manual values.
  globalThis.VXDealSession?.mark('darwinStoreId', id);
  globalThis.VXDealSession?.mark('dealershipName', name);
  globalThis.VXDealSession?.mark('dealershipRegion', region);
  if (typeof v34Dirty !== 'undefined') v34Dirty = true;
  refresh(true); return copy(record);
}
function useDirectory() {
  const id = resolve().storeId;
  if (!id) return false;
  write({version: 1, storeId: id, ...exactDirectory(id), manual: false});
  for (const key of ['darwinStoreId', 'dealershipName', 'dealershipRegion'])
    if (form()._vxManualFields) delete form()._vxManualFields[key];
  draft = null; draftScope = ''; refresh(true); return true;
}
function managerDoc() {try {return typeof v38Manager !== 'undefined' && v38Manager && !v38Manager.closed ? v38Manager.document : null;} catch (_) {return null;}}
function call(name, ...args) {try {if (typeof globalThis[name] === 'function') return globalThis[name](...args);} catch (_) {}}
function currentScope() {return [epoch(), clean(form().vin || facts().vin), clean(facts().darwinDealNumber || form().darwinDealNumber), resolve().storeId].join('|');}
function chooseSearchStore(storeId, expectedScope) {
  if (expectedScope !== undefined && expectedScope !== currentScope()) return false;
  const id = idOf(storeId), found = searchDirectory(id).find(row => row.storeId === id);
  if (!found) return false;
  selectStore(id, 'workspace store search');
  globalThis.VXDealSession?.mark('darwinStoreId', id);
  // Reuse the native exact-store tax profile hook only when such a profile is
  // actually loaded; a region name never supplies tax jurisdiction or rates.
  call('v50SetStore', id);
  call('v57ApplyStore', id, {render: false});
  refresh(true);
  const input = document.getElementById('vxWorkspaceStoreQuery');
  const results = document.getElementById('vxWorkspaceStoreResults');
  if (input) input.value = id + (found.name ? ' · ' + found.name : '');
  if (results) results.hidden = true;
  return true;
}
function renderSearchResults(input, results, query, changedDeal = false) {
  const d = input.ownerDocument || document;
  results.replaceChildren(); results.hidden = !clean(query);
  if (results.hidden) return;
  const matches = searchDirectory(query).slice(0, 12), expectedScope = currentScope();
  if (changedDeal) {
    const note = d.createElement('p');note.textContent = 'Deal changed. Select a store for the current deal.';results.appendChild(note);
  }
  if (!matches.length) {
    const note = d.createElement('p');
    note.textContent = 'No matching stores. Try a Store ID, dealership name or region. You can confirm an unlisted store in Manager Controls.';
    results.appendChild(note); return;
  }
  for (const row of matches) {
    const button = d.createElement('button'); button.type = 'button'; button.dataset.vxStoreId = row.storeId;
    button.className = 'vx-store-result';
    const label = row.name || (row.conflict ? 'Dealership needs confirmation' : 'Name needs confirmation');
    const region = row.region || 'Region needs confirmation';
    button.setAttribute('aria-label', 'Store ' + row.storeId + ' · ' + label + ' · ' + region);
    for (const [className, value] of [['vx-store-number', row.storeId], ['vx-store-name', label], ['vx-store-region', region]]) {
      const span = d.createElement('span');span.className = className;span.textContent = value;button.appendChild(span);
    }
    button.addEventListener('click', event => {
      event.preventDefault(); event.stopPropagation();
      if (!chooseSearchStore(row.storeId, expectedScope)) renderSearchResults(input, results, input.value, true);
      else {input.value = row.storeId + ' · ' + row.name; results.hidden = true;}
    });
    results.appendChild(button);
  }
}
function workspaceSearch(query, changedDeal = false) {
  const input = document.getElementById('vxWorkspaceStoreQuery');
  if (!input) return;
  let results = document.getElementById('vxWorkspaceStoreResults');
  if (!results) {
    const host = document.getElementById('vxWorkspaceStoreSearch') || input.parentElement;
    if (!host) return;
    results = document.createElement('div'); results.id = 'vxWorkspaceStoreResults';
    results.setAttribute('aria-live', 'polite'); host.appendChild(results);
  }
  renderSearchResults(input, results, query, changedDeal);
}
function status(record) {
  if (!record.storeId) return 'Dealership not confirmed for this deal. Enter its Store ID.';
  if (record.conflict) return 'Directory entries disagree for Store ' + record.storeId + '. Confirm its dealership name and region.';
  if (!record.name) return 'Store ' + record.storeId + ' has no exact dealership match. Enter its confirmed name and region.';
  if (record.regionConflict) return 'Store ' + record.storeId + ' · ' + record.name + '. Region needs confirmation.';
  return 'Store ' + record.storeId + ' · ' + record.name + (record.region ? ' · ' + record.region : '') +
    (record.manual ? ' · confirmed for this deal.' : ' · exact ' + record.source + ' match.');
}
function mountManager() {
  const d = managerDoc(); if (!d?.body) return;
  const record = resolve(), store = d.getElementById('v50StoreId'), region = d.getElementById('vxManagerRegion');
  const storeToggle = d.getElementById('v57StoreToggle');
  if (storeToggle) storeToggle.title = 'Find a store by number, dealership name, or region';
  for (const [input, value] of [[store, record.storeId], [region, record.region]]) {
    if (!input) continue;
    input.value = value; input.readOnly = true; input.disabled = false;
    input.placeholder = 'Not confirmed'; input.title = 'Current deal only. Edit in the Dealership section.';
  }
  if (store) delete store.dataset.manual;
  const oldNotice = d.getElementById('vxRegionConflictNotice');
  if (oldNotice) {oldNotice.textContent = record.regionConflict ? 'Region needs confirmation' : ''; oldNotice.hidden = !record.regionConflict;}
  const rail = d.getElementById('vxManagerDetailsColumn'); if (!rail) return;
  let panel = d.getElementById('vxDealerIdentityPanel');
  if (!panel) {
    if (!d.getElementById('vxDealerIdentityManagerStyle')) {
      const style = d.createElement('style'); style.id = 'vxDealerIdentityManagerStyle';
      style.textContent = '#vxDealerIdentityPanel{margin:0 0 8px;border:1px solid #40576b;border-radius:9px;background:#1b2939;color:#eaf2fb}#vxDealerIdentityPanel>summary{padding:10px;font-weight:700;cursor:pointer}#vxDealerIdentityPanel form{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:0 10px 10px}#vxDealerIdentityPanel label{font-size:11px;color:#c4d4e4;min-width:0}#vxDealerIdentityPanel input{box-sizing:border-box;width:100%;min-width:0;margin-top:4px;padding:7px;background:#26394e;border:1px solid #52677c;border-radius:5px;color:#edf4fc}#vxDealerIdentityPanel .vx-dealer-wide,#vxDealerIdentityPanel [role=status],#vxDealerIdentityPanel .vx-dealer-actions{grid-column:1/-1}#vxDealerIdentityPanel .vx-dealer-actions{display:flex;gap:6px;flex-wrap:wrap}#vxDealerIdentityPanel [role=status]{font-size:11px;line-height:1.4;margin:0;color:#c4d4e4}#vxDealerIdentityPanel [data-vx-dealer-results]{grid-column:1/-1;max-height:240px;overflow:auto}#vxDealerIdentityPanel .vx-store-result{display:block;width:100%;padding:10px;text-align:left;margin:0 0 4px;font:inherit}#vxDealerIdentityPanel .vx-store-number{font-weight:700}#vxDealerIdentityPanel .vx-store-region{color:#a5eadd}';
      d.head.appendChild(style);
    }
    panel = d.createElement('details'); panel.id = 'vxDealerIdentityPanel'; panel.open = true;
    panel.innerHTML = '<summary>Dealership</summary><form data-vx-dealer-form><p role="status" data-vx-dealer-status></p><label class="vx-dealer-wide">Find a store<input type="search" data-vx-dealer-search aria-label="Find a store for the current deal" placeholder="Store number, dealer name or region" autocomplete="off"></label><div data-vx-dealer-results aria-live="polite" hidden></div><label>Store ID<input name="storeId" data-vx-dealer-field="storeId" maxlength="65" autocomplete="off" list="vxDealerSuggestions"></label><label>Region<input name="region" data-vx-dealer-field="region" maxlength="80" autocomplete="off"></label><label class="vx-dealer-wide">Dealership name<input name="name" data-vx-dealer-field="name" maxlength="120" autocomplete="off"></label><div class="vx-dealer-actions"><button type="submit">Save dealership for this deal</button><button type="button" data-vx-dealer-directory>Use directory details</button></div><small role="status" data-vx-dealer-message></small><datalist id="vxDealerSuggestions"></datalist></form>';
    rail.prepend(panel);
    const editor = panel.querySelector('form');
    editor.addEventListener('input', event => {
      const key = event.target.dataset.vxDealerField; if (!['storeId', 'name', 'region'].includes(key)) return;
      if (!draft || draftScope !== currentScope()) {draft = {...resolve()}; draftScope = currentScope();}
      draft[key] = event.target.value;
      if (key === 'storeId') {
        const mapped = exactDirectory(event.target.value);
        draft.name = mapped.name; draft.region = mapped.region;
        editor.elements.namedItem('name').value = mapped.name;
        editor.elements.namedItem('region').value = mapped.region;
        panel.querySelector('[data-vx-dealer-message]').textContent = mapped.conflict ? 'Conflicting names. Enter the confirmed dealership.' :
          mapped.regionConflict ? 'Region sources disagree. Enter the confirmed region.' : mapped.name ? 'Exact directory match. Save to use it for this deal.' : 'No exact match. Enter the dealership name and region.';
      }
    });
    editor.addEventListener('submit', event => {
      event.preventDefault(); const note = panel.querySelector('[data-vx-dealer-message]');
      if (draftScope && draftScope !== currentScope()) {note.textContent = 'The deal changed. Review these dealership fields again.'; draft = null; mountManager(); return;}
      try {saveManual(Object.fromEntries(['storeId', 'name', 'region'].map(k => [k, editor.elements.namedItem(k).value])));note.textContent = 'Saved for this deal. Menu and presentation use the same dealership.';}
      catch (error) {note.textContent = error.message;}
    });
    panel.querySelector('[data-vx-dealer-directory]').addEventListener('click', useDirectory);
    const search = panel.querySelector('[data-vx-dealer-search]'), results = panel.querySelector('[data-vx-dealer-results]');
    search.addEventListener('input', () => renderSearchResults(search, results, search.value));
    search.addEventListener('focus', () => renderSearchResults(search, results, search.value));
    search.addEventListener('keydown', event => {
      if (event.key === 'Escape') {event.preventDefault();event.stopPropagation();results.hidden = true;}
      else if (event.key === 'ArrowDown') {event.preventDefault();renderSearchResults(search, results, search.value);results.querySelector('button')?.focus();}
      else if (event.key === 'Enter') {
        event.preventDefault();event.stopPropagation();
        const matches = searchDirectory(search.value), exact = matches.find(row => row.storeId === idOf(search.value));
        if (exact || matches.length === 1) chooseSearchStore((exact || matches[0]).storeId, currentScope());
        else renderSearchResults(search, results, search.value);
      }
    });
    const suggestions = panel.querySelector('datalist'), seen = new Set();
    for (const row of [...(typeof v57Directory !== 'undefined' && Array.isArray(v57Directory) ? v57Directory : []), ...bundled.stores]) {
      const id = idOf(row.id); if (!id || seen.has(id)) continue; seen.add(id);
      const option = d.createElement('option'); option.value = id; const mapped = exactDirectory(id);
      option.label = clean(row.name) + (mapped.region ? ' · ' + mapped.region : ' · Region needs confirmation'); suggestions.appendChild(option);
    }
    for (const input of [store, region]) if (input) input.addEventListener('click', () => {panel.open = true; panel.scrollIntoView({block: 'nearest'});editor.elements.namedItem('storeId').focus();});
  }
  if (draftScope !== currentScope()) {draft = null; draftScope = currentScope();}
  const values = draft || record;
  for (const k of ['storeId', 'name', 'region']) {
    const input = panel.querySelector('[data-vx-dealer-field="' + k + '"]');
    if (input !== d.activeElement) input.value = values[k] || '';
  }
  panel.querySelector('[data-vx-dealer-status]').textContent = status(record);
  panel.querySelector('[data-vx-dealer-directory]').hidden = !record.manual;
  const scope = currentScope();
  if (mountScope !== scope) {mountScope = scope; panel.querySelector('[data-vx-dealer-message]').textContent = '';}
  // The header lookup uses the same index as the waiting workspace. The older
  // Stores button opened a tax-directory selector, which can legitimately be
  // empty and therefore must not be the application's dealership lookup.
  if (!d.body.dataset.vxDealerSearchBound && typeof d.addEventListener === 'function') {
    d.body.dataset.vxDealerSearchBound = '1';
    d.addEventListener('click', event => {
      if (!event.target?.closest?.('#v57StoreToggle')) return;
      event.preventDefault();event.stopImmediatePropagation();
      const current = d.getElementById('vxDealerIdentityPanel');
      if (current) {current.open = true;current.scrollIntoView({block:'nearest'});current.querySelector('[data-vx-dealer-search]')?.focus();}
    }, true);
  }
}
function styleHeaders() {
  if (document.getElementById('vxDealerCustomerHeaderStyle')) return;
  const style = document.createElement('style'); style.id = 'vxDealerCustomerHeaderStyle';
  style.textContent = `
#liveSlideFrame>#vxOemClean>[data-vx-dealer-name]{position:absolute;left:50%;top:calc(100% + 6px);transform:translateX(-50%);display:block;width:190%;max-width:32vw;text-align:center;color:#172b43;font:500 clamp(10px,1vw,18px)/1.2 Arial,sans-serif;letter-spacing:0;white-space:normal;overflow-wrap:normal;pointer-events:none}
#liveSlideFrame>#vxOemClean>[data-vx-dealer-name][hidden]{display:none!important}
#vxOemHeader>[data-vx-dealer-name]{display:block;font-size:11px;color:inherit}
#v34Menu .v34-menu-head{display:grid!important;grid-template-columns:minmax(0,1fr) minmax(130px,25%) minmax(0,1fr)!important;grid-auto-rows:auto;align-items:center!important;gap:12px 20px!important;min-height:104px;box-sizing:border-box;padding:18px 30px!important;background:#fff!important;color:#172b43!important;border-bottom:1px solid #d4dde7!important}
#v34Menu .v59-menu-identity{display:contents!important}
#v34Menu .v34-menu-mark{grid-column:1;grid-row:1;display:flex!important;align-items:center;min-width:0;color:#607387!important}
#v34Menu .v59-menu-brand{display:flex!important;align-items:center;gap:7px!important;font-size:15px;color:#607387!important;white-space:normal}
#v34Menu .v59-menu-brand .vx-group1-logo{width:clamp(110px,11vw,190px)!important;height:auto;max-height:46px!important;padding:0!important;background:transparent!important;border-radius:0}
#v34Menu .v34-menu-kicker{display:inline!important;color:#607387!important;font-size:10px!important;line-height:1.35;letter-spacing:1.7px!important}
#vxDealerMenuBrand{grid-column:2;grid-row:1;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:7px;min-width:0;text-align:center}
#v34Menu #vxOemMenu{display:flex!important;justify-content:center;align-items:center;margin:0!important;padding:0!important;background:transparent!important;border:0!important;max-width:100%!important;min-width:0;width:100%;height:50px}
#v34Menu #vxOemMenu[hidden]{display:none!important}
#v34Menu #vxOemMenu img{width:100%!important;height:50px!important;max-height:50px!important;max-width:180px!important;object-fit:contain;background:transparent!important;border:0!important;padding:0!important}
#vxDealerMenuName{max-width:100%;font:500 13px/1.25 Arial,sans-serif;color:#172b43;white-space:normal;overflow-wrap:anywhere}
#vxDealerMenuName[hidden]{display:none!important}
#v34Menu .vx-menu-personal{grid-column:3;grid-row:1;display:flex!important;flex-direction:column;align-items:flex-end;justify-content:center;gap:5px;min-width:0;overflow:visible;text-align:right}
#v34Menu #v34MenuTitle{font-size:16px!important;font-weight:650!important;letter-spacing:0!important;line-height:1.25!important;max-width:100%!important;color:#172b43!important;white-space:normal!important;overflow:visible!important}
#v34Menu #v34MenuVehicle{font-size:13px!important;font-weight:400!important;max-width:100%!important;color:#607387!important;line-height:1.3!important;white-space:normal!important;overflow:visible!important}
#v34Menu #v34MenuTitle[hidden],#v34Menu #v34MenuVehicle[hidden]{display:none!important}
#v34Menu .v34-menu-head-actions{grid-row:2;grid-column:1/-1;justify-self:end}
@media(max-width:700px){#v34Menu .v34-menu-head{grid-template-columns:minmax(0,1fr) minmax(100px,38%)!important;gap:10px!important;padding:14px 16px!important}#v34Menu .vx-menu-personal{grid-row:2;grid-column:1/-1;flex-direction:row;flex-wrap:wrap;align-items:baseline;gap:4px 10px}#v34Menu .v34-menu-head-actions{grid-row:3}#v34Menu .v34-menu-kicker{font-size:8px!important;letter-spacing:1px!important}#vxDealerMenuName{font-size:11px}}
`;
  document.head.appendChild(style);
}
function labelDealer(host, id, name) {
  if (!host) return null;
  let label = host.querySelector('[data-vx-dealer-name]');
  if (!label) {label = document.createElement('small');label.dataset.vxDealerName = '';if (id) label.id = id;host.appendChild(label);}
  label.textContent = name; label.hidden = !name; return label;
}
function paintHeaders() {
  styleHeaders(); const record = resolve();
  labelDealer(document.getElementById('vxOemClean'), '', record.name);
  labelDealer(document.getElementById('vxOemHeader'), '', record.name);
  const head = document.querySelector('#v34Menu .v34-menu-head'), oem = document.getElementById('vxOemMenu');
  if (head) {
    let center = document.getElementById('vxDealerMenuBrand');
    if (!center) {center = document.createElement('div');center.id = 'vxDealerMenuBrand';head.appendChild(center);}
    if (oem && oem.parentNode !== center) center.prepend(oem);
    labelDealer(center, 'vxDealerMenuName', record.name);
    if (typeof v59MenuIdentity === 'function') {
      const identity = v59MenuIdentity();
      for (const [id, value] of [['v34MenuTitle', identity.names], ['v34MenuVehicle', identity.vehicle]]) {
        const node = document.getElementById(id); if (node) {node.textContent = value || ''; node.hidden = !value;}
      }
    }
  }
}
function refresh(save = false) {
  if (rendering) return;
  rendering = true;
  try {syncIdentity(); paintHeaders(); mountManager(); call('v38RenderMenu'); call('v38RenderManager'); if (save) call('v49ScheduleSave');}
  finally {rendering = false;}
}

if (typeof v50GetStore === 'function') v50GetStore = function() {return resolve().storeId;};
if (typeof v50SetStore === 'function') {
  v50SetStore = function(raw, options = {}) {
    const id = idOf(raw), current = resolve().storeId;
    if (id && id === workspaceSelection) {selectStore(id, 'manager store selection');refresh(true);return;}
    // Native recall and header refresh call this setter with device/saved
    // defaults. Deal facts, explicit manager saves and the recall wrapper own
    // selection; the setter merely reflects that selection in the old header.
    const field = managerDoc()?.getElementById('v50StoreId'); if (field) field.value = current;
    if (typeof v50StoreFallback !== 'undefined') v50StoreFallback = current;
  };
}
if (typeof v57ApplyStore === 'function') {
  const previous = v57ApplyStore;
  v57ApplyStore = function(raw) {
    if (idOf(raw) !== resolve().storeId) return null;
    const result = previous.apply(this, arguments);syncIdentity();return result;
  };
}
if (globalThis.VXDealSession?.prepare) {
  const previous = VXDealSession.prepare;
  VXDealSession.prepare = async function(token, incomingFacts, fields, ...args) {
    captures.set(token, idOf(incomingFacts?.darwinStoreId || fields?.darwinStoreId));
    return previous.call(this, token, incomingFacts, fields, ...args);
  };
  const committed = VXDealSession.committed;
  VXDealSession.committed = function(token) {
    if (token?.epoch !== undefined && token.epoch !== epoch()) return committed.apply(this, arguments);
    const captured = captures.get(token);
    const priorManualStore = idOf(token?.snapshot?.manual?.darwinStoreId);
    if (captured) selectStore(captured, 'Darwin capture');
    else syncIdentity();
    const result = committed.apply(this, arguments);
    if (captured && priorManualStore && captured !== priorManualStore)
      for (const key of ['darwinStoreId', 'dealershipName', 'dealershipRegion']) if (form()._vxManualFields) delete form()._vxManualFields[key];
    paintHeaders();mountManager();return result;
  };
}
if (typeof v49Recall === 'function') {
  const previous = v49Recall;
  v49Recall = async function(raw) {
    const found = typeof v50FindRecall === 'function' ? v50FindRecall(raw) : null;
    recalling = true;
    try {
      const result = await previous.apply(this, arguments);
      if (result && found?.snap) {
        const id = idOf(found.snap.deal?.facts?.darwinStoreId || found.snap.form?.darwinStoreId || found.snap.storeId);
        if (id) selectStore(id, 'saved deal');
        else {write({version: 1,storeId:'',name:'',region:'',source:'',manual:false,conflict:false,regionConflict:false});}
        refresh();
      }
      return result;
    } finally {recalling = false;}
  };
}
for (const name of ['v38RenderManager', 'v38OpenManager', 'v38RenderMenu', 'liveSetStep', 'v41AfterImport']) {
  const previous = globalThis[name]; if (typeof previous !== 'function') continue;
  globalThis[name] = function() {
    syncIdentity(); const result = previous.apply(this, arguments);syncIdentity();paintHeaders();
    if (name === 'v38RenderManager' || name === 'v38OpenManager' || name === 'v41AfterImport') mountManager();
    return result;
  };
}
document.addEventListener('click', event => {
  const button = event.target?.closest?.('#vxWorkspaceStoreResults button');
  if (!button) return;
  workspaceSelection = idOf(button.dataset.vxStoreId || clean(button.textContent).split(' · ')[0]);
  queueMicrotask(() => {workspaceSelection = '';});
}, true);
// Capture before the old input handler. The independent staff-free directory
// works before any VIN lookup, screenshot import or master load, including the
// hosted member template whose original staff directory has been removed.
document.addEventListener('input', event => {
  if (event.target?.id !== 'vxWorkspaceStoreQuery') return;
  event.stopImmediatePropagation(); workspaceSearch(event.target.value);
}, true);
document.addEventListener('focusin', event => {
  if (event.target?.id !== 'vxWorkspaceStoreQuery') return;
  event.stopImmediatePropagation(); workspaceSearch(event.target.value);
}, true);
document.addEventListener('keydown', event => {
  if (event.target?.id !== 'vxWorkspaceStoreQuery') return;
  const results = document.getElementById('vxWorkspaceStoreResults');
  if (event.key === 'Escape') {event.preventDefault();event.stopImmediatePropagation();if (results) results.hidden = true;return;}
  if (event.key === 'ArrowDown') {event.preventDefault();event.stopImmediatePropagation();workspaceSearch(event.target.value);document.getElementById('vxWorkspaceStoreResults')?.querySelector('button')?.focus();return;}
  if (event.key === 'Enter') {
    event.preventDefault();event.stopImmediatePropagation();
    const matches = searchDirectory(event.target.value), exact = matches.find(row => row.storeId === idOf(event.target.value));
    if (exact || matches.length === 1) chooseSearchStore((exact || matches[0]).storeId, currentScope());
    else workspaceSearch(event.target.value);
  }
}, true);
globalThis.VXDealerIdentity = Object.freeze({version:'5.10.5', snapshot:()=>copy(resolve()), directory:id=>copy(exactDirectory(id)),
  save:saveManual, useDirectory, search:query=>copy(searchDirectory(query)), selectStore:chooseSearchStore,
  refresh:()=>refresh(), status:()=>status(resolve())});
syncIdentity();paintHeaders();mountManager();
})();
