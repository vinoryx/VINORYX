/* Reusable, account-scoped model pictures. A saved picture is a display choice,
 * never evidence of a particular VIN's paint or equipment. Images stay in the
 * current browser; the hosted account-storage wrapper isolates each account.
 */
(function vinoryxVehiclePhotoLibrary() {
  'use strict';
  if (globalThis.VXVehiclePhotoLibrary || typeof state === 'undefined') return;
  const prefix = 'vinoryx.model-photo-library.v1.';
  const MAX_IMAGES = 8, MAX_DATA = 300000, MAX_RECORD = 2500000;
  const text = value => String(value ?? '').trim();
  const canonical = value => text(value).normalize('NFKC').toUpperCase().replace(/\s+/gu, ' ');
  const plain = (value, limit) => typeof value === 'string' && !!text(value) && text(value).length <= limit && !/[<>\u0000-\u001f\u007f]/u.test(value);
  const dataURL = value => typeof value === 'string' && value.length < MAX_DATA && /^data:image\/(?:webp|png);base64,[A-Za-z0-9+/]+=*$/.test(value);
  const form = () => state.form || {};
  const epoch = () => globalThis.VXDealSession?.epoch;
  const importing = () => typeof v59QC !== 'undefined' && v59QC.importBusy || typeof v20Busy !== 'undefined' && v20Busy || typeof v49Restoring !== 'undefined' && v49Restoring;
  const cache = new Map();
  let revision = 0, sequence = 0;

  function identity(value) {
    if (!value) return null;
    const year = text(value.year), make = text(value.make), model = text(value.model);
    const unusable = /^(?:UNKNOWN|OTHER|NOTLISTED|NOTAVAILABLE|NOTCONFIRMED|NA|NONE|EMPTY|PENDING|SELECT|YEAR|MAKE|MODEL)$/;
    if (!/^(?:19|20)\d{2}$/.test(year) || !plain(value.make, 60) || !plain(value.model, 80) ||
        !/[\p{L}\p{N}]/u.test(make) || !/[\p{L}\p{N}]/u.test(model) ||
        unusable.test(canonical(make).replace(/[^\p{L}\p{N}]/gu, '')) || unusable.test(canonical(model).replace(/[^\p{L}\p{N}]/gu, ''))) return null;
    return {year, make, model, key: JSON.stringify([year, canonical(make), canonical(model)])};
  }
  function capture() {
    const vehicle = identity(form());
    return vehicle ? {vehicle, form: form(), epoch: epoch()} : null;
  }
  function current(scope) {
    return !!scope && !importing() && scope.form === form() && scope.epoch === epoch() && scope.vehicle?.key === identity(form())?.key;
  }
  function storageKey(vehicle) { return prefix + encodeURIComponent(vehicle.key); }
  function remember(key, raw, images) {
    cache.delete(key); cache.set(key, {raw, images});
    while (cache.size > 4) cache.delete(cache.keys().next().value);
    return images;
  }
  function read(vehicle, strict = false) {
    if (!vehicle) return [];
    const key = storageKey(vehicle);
    let raw;
    try { raw = localStorage.getItem(key) || ''; }
    catch (_) { if (strict) throw Error('Browser storage is unavailable. Your saved photos were not changed.'); return []; }
    const previous = cache.get(key);
    if (previous?.raw === raw) return previous.images;
    if (!raw || raw.length > MAX_RECORD) return remember(key, raw, []);
    try {
      const record = JSON.parse(raw), saved = identity(record?.vehicle);
      if (record?.version !== 1 || saved?.key !== vehicle.key || !Array.isArray(record.images) || record.images.length > MAX_IMAGES) return remember(key, raw, []);
      const ids = new Set(), names = new Set();
      const images = record.images.flatMap(item => {
        if (!item || !/^[a-z0-9-]{8,80}$/i.test(item.id) || !plain(item.name, 80) || !dataURL(item.data)) return [];
        const name = text(item.name), named = canonical(name);
        if (ids.has(item.id) || names.has(named)) return [];
        ids.add(item.id); names.add(named);
        return [{id: item.id, name, data: item.data}];
      });
      return remember(key, raw, images);
    } catch (_) { return remember(key, raw, []); }
  }
  function list(value) {
    return read(identity(value)).map(item => ({id: 'library:' + item.id, name: item.name, code: '', url: item.data,
      sourceName: 'Your photo library', imageKind: 'model', matchPaint: false}));
  }
  function write(vehicle, images) {
    const key = storageKey(vehicle), raw = JSON.stringify({version: 1, vehicle: {year: vehicle.year, make: vehicle.make, model: vehicle.model}, images});
    if (images.length > MAX_IMAGES || raw.length > MAX_RECORD) throw Error('This model can hold up to eight saved pictures. Remove one before adding another.');
    try {
      if (images.length) localStorage.setItem(key, raw);
      else localStorage.removeItem(key);
    } catch (_) { throw Error('Browser storage is full or unavailable. Your saved photos were not changed.'); }
    remember(key, images.length ? raw : '', images);
  }
  function notify(id) {
    mount();
    globalThis.VXVehicleMedia?.mount?.();
    if (id) globalThis.VXVehicleMedia?.setColor?.(id);
  }
  function newID() {
    return globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + '-' + (++sequence).toString(36) + '-' + Math.random().toString(36).slice(2, 12);
  }

  async function saveFile(file, name, scope = capture()) {
    const request = ++revision;
    const assertCurrent = () => { if (request !== revision || !current(scope)) throw Error('Vehicle changed. Choose the model photo again.'); };
    assertCurrent();
    if (!plain(name, 80)) throw Error('Enter a picture color or label of up to 80 characters.');
    name = text(name);
    if (!file || !Number.isFinite(file.size) || file.size <= 0 || file.size > 8 * 1024 * 1024 || !['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) throw Error('Choose a PNG, JPEG or WebP up to 8 MB.');
    const initial = read(scope.vehicle, true);
    if (initial.length >= MAX_IMAGES && !initial.some(item => canonical(item.name) === canonical(name))) throw Error('This model can hold up to eight saved pictures. Remove one before adding another.');
    let url;
    try {
      url = URL.createObjectURL(file);
      const image = new Image();
      await new Promise((resolve, reject) => {
        const timer = setTimeout(() => { image.onload = image.onerror = null; reject(Error('This photo could not be opened. Try a smaller image.')); }, 15000);
        image.onload = () => { clearTimeout(timer); image.onload = image.onerror = null; resolve(); };
        image.onerror = () => { clearTimeout(timer); image.onload = image.onerror = null; reject(Error('This photo could not be opened.')); };
        image.src = url;
      });
      assertCurrent();
      if (!image.naturalWidth || !image.naturalHeight || image.naturalWidth > 20000 || image.naturalHeight > 20000 || image.naturalWidth * image.naturalHeight > 80000000) throw Error('This photo is too large to process. Choose a smaller image.');
      const canvas = document.createElement('canvas'), context = canvas.getContext('2d');
      if (!context) throw Error('This photo could not be opened.');
      let scale = Math.min(1, 1000 / image.naturalWidth, 640 / image.naturalHeight), data = '';
      for (let size = 0; size < 3 && !data; size++, scale *= .75) {
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        // Preserve the alpha of supplied cutouts; re-encoding drops metadata.
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        for (const quality of [.86, .72, .58]) {
          const encoded = canvas.toDataURL('image/webp', quality);
          if (dataURL(encoded)) { data = encoded; break; }
        }
      }
      if (!data) throw Error('Choose a smaller photo so it can be saved in this browser.');
      assertCurrent();
      const images = read(scope.vehicle, true).map(item => ({...item}));
      const existing = images.findIndex(item => canonical(item.name) === canonical(name));
      const item = {id: existing < 0 ? newID() : images[existing].id, name, data};
      if (existing < 0) images.push(item); else images[existing] = item;
      write(scope.vehicle, images);
      const id = 'library:' + item.id; notify(id); return id;
    } finally { if (url) URL.revokeObjectURL(url); }
  }
  function remove(id, scope = capture()) {
    revision++;
    if (!current(scope) || typeof id !== 'string' || !/^library:[a-z0-9-]{8,80}$/i.test(id)) return false;
    const images = read(scope.vehicle, true), next = images.filter(item => 'library:' + item.id !== id);
    if (next.length === images.length) return false;
    write(scope.vehicle, next); notify(); return true;
  }

  function managerDocument() {
    try { return typeof v38Manager !== 'undefined' && v38Manager && !v38Manager.closed ? v38Manager.document : null; }
    catch (_) { return null; }
  }
  function mount() {
    const doc = managerDocument(), host = doc?.getElementById('vxVinPhoto');
    if (!host) return;
    let box = doc.getElementById('vxModelPhotoLibrary');
    if (!box) {
      box = doc.createElement('details'); box.id = 'vxModelPhotoLibrary';
      box.innerHTML = '<summary>Reusable model photos</summary><p data-vx-library-info></p><div class="vx-library-add"><label>Picture color / label<input type="text" maxlength="80" placeholder="e.g. Pearl White" data-vx-library-name></label><button type="button" data-vx-library-add>Add photo</button></div><input type="file" accept="image/png,image/jpeg,image/webp" data-vx-library-file hidden><div data-vx-library-items></div><p data-vx-library-status role="status" aria-live="polite"></p>';
      host.appendChild(box);
      const name = box.querySelector('[data-vx-library-name]'), picker = box.querySelector('[data-vx-library-file]'), status = box.querySelector('[data-vx-library-status]');
      let pending = null;
      box.querySelector('[data-vx-library-add]').onclick = () => {
        revision++;
        const scope = capture();
        if (!current(scope)) return;
        if (!plain(name.value, 80)) { status.textContent = 'Enter a picture color or label first.'; name.focus(); return; }
        pending = {scope, name: text(name.value)};
        picker.click();
      };
      picker.onchange = async () => {
        const file = picker.files?.[0], request = pending;
        picker.value = ''; pending = null;
        if (!file || !request || !current(request.scope)) return;
        status.textContent = 'Saving model photo…';
        try {
          await saveFile(file, request.name, request.scope);
          if (current(request.scope)) { name.value = ''; status.textContent = 'Saved for this year, make and model. Choose it under Picture color.'; }
        } catch (error) { if (current(request.scope)) status.textContent = error.message || 'Could not save this photo.'; }
      };
    }
    if (!doc.getElementById('vxModelPhotoLibraryStyle')) {
      const style = doc.createElement('style'); style.id = 'vxModelPhotoLibraryStyle';
      style.textContent = '#vxModelPhotoLibrary{margin-top:9px;border-top:1px solid #40576b;padding-top:8px}#vxModelPhotoLibrary .vx-library-add{display:flex;align-items:end;gap:7px;flex-wrap:wrap}#vxModelPhotoLibrary .vx-library-add label{display:grid;gap:4px;font-size:12px;flex:1;min-width:150px}#vxModelPhotoLibrary [data-vx-library-name]{width:100%;min-height:30px;font-size:12px;box-sizing:border-box}#vxModelPhotoLibrary [data-vx-library-items]{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:5px;margin-top:7px}#vxModelPhotoLibrary .vx-library-item{display:flex;align-items:center;gap:6px;border:1px solid #40576b;border-radius:7px;padding:4px;min-width:0}#vxModelPhotoLibrary .vx-library-item img{width:48px;height:32px;object-fit:contain;border-radius:3px;background:#edf2f7;flex:none}#vxModelPhotoLibrary .vx-library-item span{font-size:11px;overflow-wrap:anywhere;flex:1}#vxModelPhotoLibrary .vx-library-item button{font-size:11px;padding:3px 5px;min-height:28px}#vxModelPhotoLibrary input[hidden]{display:none!important}';
      doc.head.appendChild(style);
    }
    const scope = capture(), stamp = String(scope?.epoch) + '|' + scope?.vehicle.key;
    if (box._vxForm !== scope?.form || box._vxStamp !== stamp) {
      box._vxForm = scope?.form; box._vxStamp = stamp;
      box.querySelector('[data-vx-library-name]').value = '';
      box.querySelector('[data-vx-library-status]').textContent = '';
    }
    box.querySelector('[data-vx-library-info]').textContent = !scope ? 'Enter year, make and model to save pictures for any brand. A VIN is optional.' :
      [scope.vehicle.year, scope.vehicle.make, scope.vehicle.model].join(' ') + ' · Saved on this browser for this account. Use photos you have permission to present. Reuse a label to replace its photo.';
    const disabled = !current(scope);
    box.querySelector('[data-vx-library-add]').disabled = disabled;
    box.querySelector('[data-vx-library-name]').disabled = disabled;
    const images = scope ? read(scope.vehicle) : [];
    const listHost = box.querySelector('[data-vx-library-items]');
    const listStamp = stamp + (disabled ? '|disabled' : '');
    if (box._vxListStamp !== listStamp || box._vxListForm !== scope?.form || box._vxImages !== images) {
      box._vxListStamp = listStamp; box._vxListForm = scope?.form; box._vxImages = images; listHost.replaceChildren();
      for (const item of images) {
        const row = doc.createElement('div'); row.className = 'vx-library-item';
        const image = doc.createElement('img'); image.setAttribute('src', item.data); image.alt = ''; image.draggable = false;
        const label = doc.createElement('span'); label.textContent = item.name;
        const button = doc.createElement('button'); button.type = 'button'; button.textContent = 'Remove'; button.disabled = disabled;
        button.setAttribute('aria-label', 'Remove ' + item.name + ' model photo');
        button.onclick = () => {
          try { if (remove('library:' + item.id, scope)) box.querySelector('[data-vx-library-status]').textContent = 'Model photo removed.'; }
          catch (error) { if (current(scope)) box.querySelector('[data-vx-library-status]').textContent = error.message || 'Could not remove this photo.'; }
        };
        row.append(image, label, button); listHost.appendChild(row);
      }
    }
  }
  function open() {
    mount();
    const box = managerDocument()?.getElementById('vxModelPhotoLibrary');
    if (!box) return false;
    for (let node = box; node; node = node.parentElement) if (node.tagName === 'DETAILS') node.open = true;
    box.querySelector('[data-vx-library-name]')?.focus();
    return true;
  }
  globalThis.addEventListener?.('storage', event => {
    if (typeof event.key === 'string' && event.key.includes(prefix)) { cache.clear(); notify(); }
  });
  globalThis.VXVehiclePhotoLibrary = Object.freeze({version: '1', list, mount, open, capture, saveFile, remove});
  mount();
})();
