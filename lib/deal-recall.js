/* VINORYX R5.10.5 — account-scoped saved deals and an explicit recall path. */
(function vinoryxDealRecall() {
'use strict';
if (globalThis.VXDealRecall || typeof v49ReadStore !== 'function' || typeof v49Recall !== 'function') return;
const copy = value => value == null ? value : JSON.parse(JSON.stringify(value));
const object = value => !!value && typeof value === 'object' && !Array.isArray(value);
const own = (value, key) => Object.prototype.hasOwnProperty.call(value, key);
const memberBuild = typeof vxMemberAccount !== 'undefined';
const account = typeof vxMemberAccount === 'string' ? vxMemberAccount : '';
const hosted = /^[a-f0-9]{64}$/.test(account);
const storageName = typeof V50_STORE_KEY === 'string' ? V50_STORE_KEY : 'VINORYX_VFI_SAVED_DEALS_V50_1';
const key = hosted ? 'vinoryx.member.' + account + '.' + storageName : '';
const originalRead = v49ReadStore;
let transient = {}, writeContext = null, recalling = false, importing = false, refreshing = false;
let lastMessage = '', initializationError = '';
function managerDoc() {try {return v38Manager && !v38Manager.closed ? v38Manager.document : null;} catch (_) {return null;}}
function emit(type, detail) {
  if (typeof CustomEvent === 'function') document.dispatchEvent(new CustomEvent(type, {detail}));
}
function show(message, error = false) {v49ShowStatus(message, error);}
function productCount(count) {return count + (count === 1 ? ' product' : ' products');}
function readPersistent() {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return {version:50, records:{}};
    const parsed = JSON.parse(raw);
    if (!object(parsed) || !object(parsed.records)) throw Error('Saved deal data is unreadable.');
    return parsed;
  } catch (error) {
    return {version:50, records:{}, storageError:'Saved deals could not be read. Existing data was kept. ' + String(error.message || error)};
  }
}
if (hosted) {
  // The member build previously kept all deal records in a Map. Retain those
  // still-open session records; an explicit Save is what makes one durable.
  const current = originalRead();
  if (!current.storageError && object(current.records)) transient = copy(current.records);
  else if (current.storageError) initializationError = current.storageError;
  v49ReadStore = function() {
    if (initializationError) return {version:50, records:copy(transient), storageError:initializationError};
    const durable = readPersistent();
    if (durable.storageError) return {...durable, records:copy(transient)};
    const records = Object.assign(Object.create(null), durable.records);
    for (const [id, record] of Object.entries(transient)) {
      if (!records[id] || Number(record.savedAt || 0) > Number(records[id].savedAt || 0)) records[id] = record;
    }
    return {...durable, records:copy(records)};
  };
  v49WriteStore = function(data) {
    if (initializationError) {show(initializationError, true);return false;}
    if (!object(data) || !object(data.records)) {show('Saved deal data is invalid. Nothing was replaced.', true);return false;}
    const prior = readPersistent();
    if (prior.storageError) {show(prior.storageError, true);return false;}
    const durable = Object.create(null), session = Object.create(null);
    for (const [id, record] of Object.entries(data.records)) {
      const explicitlySaved = writeContext?.kind === 'save' &&
        String(record?.dealNumber || '') === writeContext.dealNumber &&
        String(record?.identity || '') === writeContext.identity &&
        String(record?.storeId || '') === writeContext.storeId;
      if (own(prior.records, id) || explicitlySaved || writeContext?.kind === 'import') durable[id] = record;
      else session[id] = record;
    }
    try {
      // A failed quota/security write must never be reported as a saved deal.
      const value = JSON.stringify({...data, version:50, records:durable});
      if (JSON.stringify(prior.records) !== JSON.stringify(durable)) window.localStorage.setItem(key, value);
      transient = copy(session);
      return true;
    } catch (error) {
      show('Could not save this deal on the browser. Your open deal and earlier saved deals are unchanged. Export a private backup. ' + String(error.name || ''), true);
      return false;
    }
  };
} else if (memberBuild) {
  v49ReadStore = function() {return {version:50,records:{},storageError:'Sign in again before saving or recalling account deals.'};};
  v49WriteStore = function() {show('Sign in again before saving account deals.', true);return false;};
}
const previousStatus = v49ShowStatus;
v49ShowStatus = function(message, error = false) {
  lastMessage = String(message || '');
  const result = previousStatus.apply(this, arguments);
  for (const doc of [document, managerDoc()].filter(Boolean)) {
    const node = doc.getElementById(doc === document ? 'v49QuickStatus' : 'v49DealStatus');
    if (node) {node.hidden = !lastMessage;node.setAttribute('role', error ? 'alert' : 'status');node.setAttribute('aria-live', error ? 'assertive' : 'polite');}
  }
  return result;
};
const previousStore = v49StoreSnapshot;
v49StoreSnapshot = function(raw, auto = false) {
  const before = writeContext;
  writeContext = auto ? {kind:'autosave'} : {kind:'save', dealNumber:v49DealId(raw), identity:v49DealIdentity(), storeId:v50GetStore()};
  try {
    const result = previousStore.apply(this, arguments);
    if (result) {
      if (!auto) show('Saved #' + v49DealId(raw) + ' on this browser · ' + productCount(v34Deal.products?.length || 0) + '. Edits auto-save.');
      emit('vinoryx:deal-history', {action:auto ? 'autosave' : 'save'});
    }
    return result;
  } finally {writeContext = before;}
};
// A bare deal number must not silently choose a different rooftop merely
// because that was the most recently opened store. Exact picker keys are safe.
function selectedRecord(id, record) {
  if (!object(record)) return {error:'This saved deal is incomplete. Export a backup for recovery.'};
  const clean = value => String(value || '').trim().toUpperCase();
  const keyed = String(id).includes('::') ? clean(String(id).split('::')[0]) : '';
  const keyStore = keyed === 'UNASSIGNED' ? '' : keyed;
  const recorded = [keyStore,clean(record.storeId),clean(record.form?.darwinStoreId)].filter(Boolean);
  if (new Set(recorded).size > 1) return {error:'The store identifiers in this saved deal disagree. Current deal and history were kept. Import a verified backup or correct the saved record before presenting.'};
  const storeId = recorded[0] || clean(record.deal?.facts?.darwinStoreId);
  const snap = copy(record);
  if (storeId) {
    snap.storeId = storeId;
    if (object(snap.form)) snap.form.darwinStoreId = storeId;
    if (object(snap.deal)) {if (!object(snap.deal.facts)) snap.deal.facts = {};snap.deal.facts.darwinStoreId = storeId;}
  }
  return {key:id,snap};
}
v50FindRecall = function(raw) {
  const store = v49ReadStore();
  if (store.storageError) return {error:store.storageError};
  if (own(store.records, String(raw))) return selectedRecord(String(raw), store.records[String(raw)]);
  const id = v49DealId(raw);
  if (!id) return {error:'Enter a saved deal number or choose a recent deal.'};
  const matches = Object.entries(store.records).filter(([, record]) => record?.dealNumber === id);
  if (!matches.length) return {error:'No saved deal #' + id + ' on this browser. Import a private backup if it was saved elsewhere.'};
  if (matches.length !== 1) return {error:'Deal #' + id + ' matches ' + matches.length + ' saved deals. Choose the correct store and customer in Recent saved deals.'};
  return selectedRecord(matches[0][0], matches[0][1]);
};
function validSnapshot(snap) {
  if (!object(snap) || !object(snap.form) || !object(snap.deal) || !object(snap.tier)) return false;
  if (!Array.isArray(snap.deal.products) || snap.deal.products.some(product => !object(product) || product.id == null)) return false;
  const ids = snap.deal.products.map(product => String(product.id));
  if (new Set(ids).size !== ids.length) return false;
  if (snap.tier.packages != null && !object(snap.tier.packages)) return false;
  if (snap.tier.packages && Object.values(snap.tier.packages).some(value => !Array.isArray(value))) return false;
  if (snap.tax?.flags != null && (!Array.isArray(snap.tax.flags) || snap.tax.flags.some(row => !Array.isArray(row) || row.length !== 2))) return false;
  return true;
}
const previousRecall = v49Recall;
v49Recall = async function(raw) {
  if (recalling || v49Restoring) {show('A saved deal is already loading. Wait for it to finish.', true);return false;}
  if (importing) {show('Finish importing the deal backup before recalling a deal.', true);return false;}
  const found = v50FindRecall(raw);
  if (found.error) {show(found.error, true);refresh();return false;}
  if (!validSnapshot(found.snap)) {show('This saved deal is incomplete or damaged. Your current deal and saved history are unchanged. Export a backup for recovery.', true);return false;}
  if (typeof v59QC !== 'undefined' && v59QC.importBusy || typeof v20Busy !== 'undefined' && v20Busy || typeof v21CatalogBusy !== 'undefined' && v21CatalogBusy) {
    show('Finish the current screenshot import before recalling a saved deal.', true);return false;
  }
  recalling = true;
  const before = globalThis.VXDealSession?.snapshot?.();
  const beforeDisplay = {viewerHidden:document.getElementById('liveViewer')?.hidden,menuHidden:document.getElementById('v34Menu')?.hidden,
    live:document.body.classList.contains('live-active'),menuOpen:typeof v34MenuOpen !== 'undefined' ? v34MenuOpen : false};
  const expectedProducts = found.snap.deal.products.map(product => String(product.id));
  const savedStore = String(found.snap.storeId || found.snap.deal.facts?.darwinStoreId || found.snap.form.darwinStoreId || '');
  try {
    // Keep the native archive, epoch guards and rollback. Passing the full key
    // makes the selection independent of any previous/current store dropdown.
    const result = await previousRecall.call(this, found.key);
    if (!result) return false;
    const restored = new Set((v34Deal.products || []).map(product => String(product.id)));
    if (expectedProducts.some(id => !restored.has(id))) throw Error('Some saved products could not be restored.');
    // These caches belonged to the last imported screenshot, not the recalled
    // record, and otherwise contaminate subsequent header/import decisions.
    if (typeof v50LatestHeader !== 'undefined') v50LatestHeader = {dealNumber:found.snap.dealNumber, storeId:savedStore};
    if (typeof v20LastFields !== 'undefined') v20LastFields = null;
    if (typeof v59QC !== 'undefined') v59QC.last = null;
    if (typeof v22ShowUnique !== 'undefined' && typeof found.snap.options?.v22ShowUnique === 'boolean') v22ShowUnique = found.snap.options.v22ShowUnique;
    v34OpenMenu();
    const viewer = document.getElementById('liveViewer'), menu = document.getElementById('v34Menu');
    if (!viewer || !menu || viewer.hidden || menu.hidden) throw Error('The customer menu could not open.');
    v38RenderManager();refresh();
    const temporary = hosted && !own(readPersistent().records, found.key);
    show('Recalled ' + (savedStore ? savedStore + ' · ' : '') + '#' + found.snap.dealNumber + ' · ' + productCount(v34Deal.products.length) + '. Customer menu is open.' + (temporary ? ' Session draft: select Save deal to keep it after reload.' : ''));
    try {window.focus();} catch (_) {}
    emit('vinoryx:deal-recalled', {dealNumber:found.snap.dealNumber, storeId:savedStore, productCount:v34Deal.products.length});
    return true;
  } catch (error) {
    if (before && globalThis.VXDealSession?.restore) {
      try {VXDealSession.restore(before);} catch (_) {}
    }
    const viewer = document.getElementById('liveViewer'), menu = document.getElementById('v34Menu');
    if (viewer) viewer.hidden = beforeDisplay.viewerHidden;
    if (menu) menu.hidden = beforeDisplay.menuHidden;
    document.body.classList.toggle('live-active', beforeDisplay.live);
    if (typeof v34MenuOpen !== 'undefined') v34MenuOpen = beforeDisplay.menuOpen;
    show('Could not reopen this menu. Your previous deal and saved history were kept. ' + String(error.message || error), true);
    return false;
  } finally {recalling = false;}
};
if (typeof v49Import === 'function') {
  const previousImport = v49Import;
  v49Import = async function(file) {
    if (!file) return;
    if (importing || recalling || v49Restoring) {show('Finish the current deal operation before importing another backup.', true);return false;}
    const before = writeContext;writeContext = {kind:'import'};importing = true;
    try {return await previousImport.apply(this, arguments);}
    finally {writeContext = before;importing = false;refresh();emit('vinoryx:deal-history', {action:'import'});}
  };
}
if (typeof v49RemoveSaved === 'function') {
  const previousRemove = v49RemoveSaved;
  v49RemoveSaved = function() {
    const before = writeContext;writeContext = {kind:'delete'};
    try {const result = previousRemove.apply(this, arguments);refresh();emit('vinoryx:deal-history', {action:'delete'});return result;}
    finally {writeContext = before;}
  };
}
function description(record) {
  const f = record.form || {}, facts = record.deal?.facts || {};
  const name = String(f.customer || facts.customer || 'Saved deal');
  const dealer = String(f.dealershipName || facts.dealershipName || '');
  return '#' + record.dealNumber + ' · ' + (record.storeId ? record.storeId + ' · ' : '') + (dealer ? dealer + ' · ' : '') + name;
}
function updatePicker(doc, host, id, records, durable, error) {
  let picker = doc.getElementById(id);
  if (!picker) {
    picker = doc.createElement('select');picker.id = id;picker.setAttribute('aria-label', 'Recent saved deals');
    picker.addEventListener('change', () => {if (picker.value) void v49Recall(picker.value);});
    host.appendChild(picker);
  }
  const chosen = picker.value;picker.replaceChildren();
  const first = doc.createElement('option');first.value = '';first.textContent = records.length ? 'Recent saved deals (' + records.length + ')' : 'No saved deals yet';picker.appendChild(first);
  for (const [key, record] of records.slice(0,35)) {const option = doc.createElement('option');option.value = key;option.textContent = description(record) + (hosted && !own(durable,key) ? ' · Session draft' : '');picker.appendChild(option);}
  if (records.some(([key]) => key === chosen)) picker.value = chosen;
  picker.disabled = !records.length || !!error;
  return picker;
}
function refresh() {
  if (refreshing) return;refreshing = true;
  try {
    if (!v49ActiveDeal && /^(?:Saved |Recalled )/.test(lastMessage)) v49ShowStatus('');
    const store = v49ReadStore(), durable = hosted ? readPersistent().records : store.records;
    const records = Object.entries(store.records).filter(([, record]) => record?.dealNumber).sort((a,b) => Number(b[1].savedAt || 0) - Number(a[1].savedAt || 0));
    const bar = document.querySelector('.v49-recall-quick');
    if (bar) {
      const label = bar.querySelector('label[for="v49QuickNumber"]');if (label) label.textContent = 'Saved deals';
      updatePicker(document,bar,'vxRecallChoices',records,durable,store.storageError);
      let note = document.getElementById('vxSavedDealNote');
      if (!note) {note = document.createElement('small');note.id = 'vxSavedDealNote';bar.appendChild(note);}
      note.textContent = 'Saved deals remain on this browser' + (hosted ? ' for your account. Session drafts clear on reload' : '') + '. Export a private backup.';
      const status = document.getElementById('v49QuickStatus');
      if (status && !lastMessage) {status.textContent = '';status.hidden = true;}
    }
    const doc = managerDoc();
    if (doc) {
      const save = doc.getElementById('v49SaveDeal');if (save) save.textContent = 'Save deal';
      const recall = doc.getElementById('v49RecallDeal');if (recall) recall.textContent = 'Recall deal';
      const group = doc.querySelector('.v49-dealbar');
      if (group) for (const note of group.querySelectorAll('small')) {
        if (/Session saves clear|workspace is open|before reloading|Older deals are retained/i.test(note.textContent)) note.textContent = 'Saved deals remain on this browser' + (hosted ? ' for your account. Session drafts clear on reload' : '') + '. Export a private backup.';
      }
      if (group) {
        let row = doc.getElementById('vxManagerRecallRow');
        if (!row) {
          row = doc.createElement('div');row.id = 'vxManagerRecallRow';
          row.style.cssText = 'display:grid;grid-template-columns:minmax(0,1fr);gap:6px;flex:1 0 100%;width:100%;min-width:0;margin-top:6px';
          const label = doc.createElement('label');label.setAttribute('for','vxManagerRecallChoices');label.textContent = 'Recent saved deals';row.appendChild(label);group.appendChild(row);
        }
        const picker = updatePicker(doc,row,'vxManagerRecallChoices',records,durable,store.storageError);
        picker.style.cssText = 'width:100%;max-width:100%;min-width:0;min-height:38px;font:inherit;text-overflow:ellipsis';
      }
      if (hosted) {
        for (const button of doc.querySelectorAll('[data-v50-recall-key]')) {
          const existing = button.querySelector('[data-vx-recall-persistence]');
          if (own(durable,button.dataset.v50RecallKey)) {existing?.remove();continue;}
          if (!existing) {const label = doc.createElement('small');label.dataset.vxRecallPersistence = '';label.textContent = 'Session draft · Save deal to keep';button.appendChild(label);}
        }
      }
    }
  } finally {refreshing = false;}
}
const previousChoices = v49RefreshChoices;
v49RefreshChoices = function() {const result = previousChoices.apply(this, arguments);refresh();return result;};
for (const name of ['v38OpenManager','v38RenderManager']) {
  const previous = globalThis[name];if (typeof previous !== 'function') continue;
  globalThis[name] = function() {const result = previous.apply(this, arguments);refresh();return result;};
}
if (hosted) window.addEventListener('storage', event => {if (event.key === key) {v49RefreshChoices();emit('vinoryx:deal-history', {action:'storage'});}});
globalThis.VXDealRecall = Object.freeze({version:'5.10.5', refresh, get persistent(){return hosted || !memberBuild;}});
refresh();
})();
