/* VINORYX R5.10.20 — an actual vehicle photo belongs to its VIN.
 * Native manufacturer/model illustrations remain a clearly labelled fallback.
 * Images are reduced locally, with no inventory claim or external lookup.
 */
(function vinoryxVehiclePhoto() {
  'use strict';
  if (globalThis.VXVehiclePhoto || typeof state === 'undefined') return;
  const native = globalThis.VXModelPhotos;
  const prefix = 'vinoryx.vehicle-photo.v1.';
  const text = value => String(value ?? '').trim();
  const vinOf = value => {
    const vin = text(value).toUpperCase().replace(/[\s‐‑–—-]/g, '');
    return /^[A-HJ-NPR-Z0-9]{17}$/.test(vin) ? vin : '';
  };
  const form = () => state.form || {};
  const epoch = () => globalThis.VXDealSession?.epoch;
  const validData = value => typeof value === 'string' && value.length < 1100000 && /^data:image\/(?:webp|png);base64,[A-Za-z0-9+/]+=*$/.test(value);
  const cache = new Map();
  let revision = 0;

  function remember(vin, data) {
    cache.delete(vin); cache.set(vin, data);
    if (cache.size > 4) cache.delete(cache.keys().next().value);
    return data;
  }
  function read(vin) {
    if (!vin) return '';
    if (cache.has(vin)) return cache.get(vin);
    try {
      const record = JSON.parse(localStorage.getItem(prefix + vin) || 'null');
      return remember(vin, record?.version === 1 && record.vin === vin && validData(record.data) ? record.data : '');
    } catch (_) { return ''; }
  }
  function capture() { return {vin: vinOf(form().vin), epoch: epoch(), form: form()}; }
  function current(scope) {
    return !!scope?.vin && scope.vin === vinOf(form().vin) && scope.epoch === epoch() && scope.form === form();
  }
  function deckCurrent(vehicle) {
    if (typeof liveState !== 'undefined' && liveState.vxDealEpoch !== undefined && epoch() !== undefined && liveState.vxDealEpoch !== epoch()) return false;
    const shown = vinOf(vehicle?.vin), now = vinOf(form().vin);
    return shown === now;
  }
  function show(frame, step, vehicle) {
    if (!frame) return;
    const existing = frame.querySelector('.vx-model-photo');
    if (!deckCurrent(vehicle)) { existing?.remove(); return; }
    const vin = vinOf(vehicle?.vin), data = step?.label === 'Welcome' ? read(vin) : '';
    if (!data) {
      if (typeof native?.show === 'function') return native.show(frame, step, vehicle);
      existing?.remove(); return;
    }
    // Repeated Manager refreshes reuse the image rather than decoding it again.
    if (existing?._vxVinPhoto === vin && (existing.querySelector('img')?.getAttribute('data-vx-photo-original-src') || existing.querySelector('img')?.getAttribute('src')) === data) return;
    existing?.remove();
    const doc = frame.ownerDocument || document;
    const figure = doc.createElement('figure'); figure.className = 'vx-model-photo'; figure._vxVinPhoto = vin;
    figure.setAttribute('data-vx-vehicle-photo', '');
    const image = doc.createElement('img'); image.draggable = false;
    image.alt = [vehicle?.year, vehicle?.make, vehicle?.model].map(text).filter(Boolean).join(' ') + ' vehicle photo';
    const caption = doc.createElement('figcaption'); caption.textContent = 'Vehicle photo';
    image.onerror = () => {
      if (!figure.isConnected) return;
      figure.remove();
      if (deckCurrent(vehicle)) native?.show?.(frame, step, vehicle);
    };
    image.setAttribute('src', data); figure.append(image, caption); frame.appendChild(figure);
  }
  function repaint() {
    if (typeof liveState === 'undefined') return;
    const frame = document.getElementById('liveSlideFrame');
    if (frame) (globalThis.VXModelPhotos?.show || show)(frame, liveState.steps?.[liveState.index], liveState.f);
  }

  async function saveFile(file, scope = capture()) {
    const request = ++revision;
    const assertCurrent = () => { if (request !== revision || !current(scope)) throw new Error('Vehicle changed. Choose the photo again.'); };
    assertCurrent();
    if (!file || file.size > 8 * 1024 * 1024 || !['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) throw new Error('Choose a PNG, JPEG or WebP up to 8 MB.');
    let url;
    try {
      url = URL.createObjectURL(file);
      const image = new Image();
      await new Promise((resolve, reject) => { image.onload = resolve; image.onerror = () => reject(new Error('This photo could not be opened.')); image.src = url; });
      assertCurrent();
      if (!image.naturalWidth || !image.naturalHeight) throw new Error('This photo could not be opened.');
      const scale = Math.min(1, 1100 / image.naturalWidth, 700 / image.naturalHeight);
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext('2d');
      if (!context) throw new Error('This photo could not be opened.');
      // Preserve a supplied cutout's alpha instead of flattening it onto white.
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      // Re-encoding strips filenames and image metadata from the saved image.
      const data = canvas.toDataURL('image/webp', .88);
      if (!validData(data)) throw new Error('Choose a smaller photo.');
      assertCurrent();
      localStorage.setItem(prefix + scope.vin, JSON.stringify({version: 1, vin: scope.vin, data}));
      remember(scope.vin, data); repaint(); mount(); return true;
    } finally { if (url) URL.revokeObjectURL(url); }
  }
  function remove(scope = capture()) {
    revision++;
    if (!current(scope)) return false;
    localStorage.removeItem(prefix + scope.vin); remember(scope.vin, ''); repaint(); mount(); return true;
  }
  function managerDocument() {
    try { return typeof v38Manager !== 'undefined' && v38Manager && !v38Manager.closed ? v38Manager.document : null; }
    catch (_) { return null; }
  }
  function mount() {
    const doc = managerDocument(), vehicle = doc?.getElementById('vxUnifiedVehicle');
    if (!vehicle) return;
    let box = doc.getElementById('vxVinPhoto');
    if (!box) {
      box = doc.createElement('details'); box.id = 'vxVinPhoto';
      box.innerHTML = '<summary>Vehicle photo</summary><p data-vx-photo-info></p><div class="vx-photo-actions"><button type="button" data-vx-photo-choose>Choose vehicle photo</button><button type="button" data-vx-photo-remove>Remove</button></div><input type="file" accept="image/png,image/jpeg,image/webp" hidden><p data-vx-photo-status role="status" aria-live="polite"></p>';
      vehicle.appendChild(box);
      const picker = box.querySelector('input'), status = box.querySelector('[data-vx-photo-status]');
      let pending = null;
      box.querySelector('[data-vx-photo-choose]').onclick = () => { revision++; pending = capture(); if (pending.vin) picker.click(); };
      picker.onchange = async () => {
        const file = picker.files?.[0], scope = pending;
        picker.value = ''; pending = null;
        if (!file || !scope) return;
        status.textContent = 'Saving photo…';
        try {
          await saveFile(file, scope);
          if (current(scope)) status.textContent = 'Photo saved for this VIN.';
        } catch (error) {
          if (current(scope)) status.textContent = error.message || 'Could not save this photo. Check device storage and try again.';
        }
      };
      box.querySelector('[data-vx-photo-remove]').onclick = () => {
        try { if (remove()) status.textContent = 'Vehicle photo removed. Available model illustration restored.'; }
        catch (_) { status.textContent = 'Could not remove this photo. Check device storage.'; }
      };
    }
    if (!doc.getElementById('vxVinPhotoStyles')) {
      const style = doc.createElement('style'); style.id = 'vxVinPhotoStyles';
      style.textContent = '#vxUnifiedVehicle #vxVinPhoto{margin-top:10px;border-top:1px solid #40576b;padding-top:9px}#vxVinPhoto summary{font-size:13px;font-weight:600;cursor:pointer}#vxVinPhoto p{font-size:12px;line-height:1.4;color:#c4d4e4;margin:7px 0}#vxVinPhoto p:empty{display:none}#vxVinPhoto .vx-photo-actions{display:flex;gap:6px;flex-wrap:wrap}#vxVinPhoto button{min-height:30px;padding:5px 8px;font-size:12px}#vxVinPhoto input[hidden]{display:none!important}';
      doc.head.appendChild(style);
    }
    const scope = capture(), hasPhoto = !!read(scope.vin), stamp = String(scope.epoch) + '|' + scope.vin;
    if (box._vxScopeForm !== scope.form || box.dataset.scope !== stamp) {
      box._vxScopeForm = scope.form; box.dataset.scope = stamp;
      box.querySelector('[data-vx-photo-status]').textContent = '';
    }
    box.querySelector('[data-vx-photo-info]').textContent = !scope.vin ? 'Enter the vehicle VIN to attach its photo.' :
      hasPhoto ? 'This vehicle’s photo is ready for the opening slide.' : 'Use a photo of this vehicle. It is saved to this VIN only; available model illustrations remain separate.';
    box.querySelector('[data-vx-photo-choose]').disabled = !scope.vin;
    box.querySelector('[data-vx-photo-remove]').disabled = !scope.vin || !hasPhoto;
  }
  if (native) globalThis.VXModelPhotos = Object.freeze({...native, show});
  for (const name of ['v38RenderManager', 'v38OpenManager']) {
    const previous = globalThis[name];
    if (typeof previous === 'function') globalThis[name] = function(...args) { const result = previous.apply(this, args); mount(); return result; };
  }
  globalThis.addEventListener?.('storage', event => {
    const key = text(event.key), match = key.match(/vinoryx\.vehicle-photo\.v1\.([A-HJ-NPR-Z0-9]{17})$/);
    if (match) { cache.delete(match[1]); mount(); repaint(); }
  });
  globalThis.VXVehiclePhoto = Object.freeze({version: 'R5.10.20', capture, saveFile, remove, show, mount, hasUpload: vin => !!read(vinOf(vin))});
  mount();
})();
