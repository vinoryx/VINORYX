/* VINORYX R5.10.28 — nonblocking vehicle photos for the canonical purchased vehicle.
 * The server resolves licensed/VIN paint evidence; catalog paint is never VIN
 * evidence. No customer information or service credentials enter this module.
 */
(function vinoryxVehicleMedia() {
  'use strict';
  if (globalThis.VXVehicleMedia || typeof state === 'undefined') return;
  const native = globalThis.VXModelPhotos;
  if (typeof native?.show !== 'function') return;
  const text = value => String(value ?? '').trim();
  const norm = value => text(value).toUpperCase().replace(/[^A-Z0-9]/g, '');
  const vehicleKey = value => text(value).normalize('NFKD').replace(/\p{M}/gu, '').toUpperCase().replace(/[^\p{L}\p{N}]/gu, '');
  const imageKind = value => ['model', 'render'].includes(value) ? value : 'oem';
  const form = () => state.form || {};
  const epoch = () => globalThis.VXDealSession?.epoch;
  const importing = () => typeof v59QC !== 'undefined' && v59QC.importBusy || typeof v20Busy !== 'undefined' && v20Busy || typeof v49Restoring !== 'undefined' && v49Restoring;
  const cache = new Map(), boundDocuments = new WeakSet(), choices = new WeakMap();
  const choicePrefix = 'vinoryx.vehicle-media-color.v1.';
  const MAX_ENTRIES = 24, RETRY_MS = 60000, COLOR_SETUP_MS = 300000, CACHE_MS = 600000;
  let active = null, scheduled = null, flight = null, sequence = 0, settleTimer = null;

  function identity(value) {
    if (!value) return null;
    const vin = text(value.vin).toUpperCase().replace(/[\s‐‑–—-]/g, '');
    const year = text(value.year), make = text(value.make), model = text(value.model);
    const unusable = /^(?:UNKNOWN|OTHER|NOTLISTED|NOTAVAILABLE|NOTCONFIRMED|NA|NONE|EMPTY|PENDING|SELECT|YEAR|MAKE|MODEL)$/;
    if (vin && !/^[A-HJ-NPR-Z0-9]{17}$/.test(vin) || !/^(?:19|20)\d{2}$/.test(year) ||
        !vehicleKey(make) || !vehicleKey(model) || unusable.test(vehicleKey(make)) || unusable.test(vehicleKey(model)) || make.length > 60 || model.length > 80 || /[<>\u0000-\u001f\u007f]/.test(make + model)) return null;
    return {vin, year, make, model, key: [vin, year, vehicleKey(make), vehicleKey(model)].join('|')};
  }
  function capture() {
    const value = identity(form());
    const modelScope = value && JSON.stringify([value.year,...[value.make,value.model].map(part => part.normalize('NFKC').toUpperCase().replace(/\s+/gu,' '))]);
    if (!value) return null;
    const currentForm = form(), variant = {};
    const fields = {trim:currentForm.trim,bodyStyle:currentForm.bodyStyle || currentForm.bodystyle,market:currentForm.vehicleMarket || currentForm.market};
    for (const [name,field] of Object.entries(fields)) {
      const part = text(field);
      if (part && part.length <= 80 && !/[<>\u0000-\u001f\u007f]/.test(part)) variant[name] = part;
    }
    return {value,modelScope,variant,cacheKey:JSON.stringify([value.key,modelScope,variant]),form:currentForm,epoch:epoch()};
  }
  function sameScope(a, b) { return !!a && !!b && a.form === b.form && a.epoch === b.epoch && a.cacheKey === b.cacheKey; }
  function current(scope) { return sameScope(scope, capture()); }
  function cancel() {
    if (scheduled) { clearTimeout(scheduled.timer); scheduled = null; }
    if (flight) { clearTimeout(flight.timer); flight.cancelled = true; flight.controller?.abort(); flight = null; }
  }
  function observe() {
    const next = capture();
    if (!sameScope(active, next)) { cancel(); active = next; }
    if (importing()) cancel();
    return active;
  }
  function remember(key, entry) {
    cache.delete(key); cache.set(key, entry);
    if (cache.size > MAX_ENTRIES) cache.delete(cache.keys().next().value);
    return entry;
  }
  function https(value) {
    const raw = text(value);
    if (!raw || raw.length > 4096) return '';
    try { const url = new URL(raw); return url.protocol === 'https:' && !url.username && !url.password ? url.href : ''; }
    catch (_) { return ''; }
  }
  function imageUrl(value) {
    const raw = text(value);
    return /^\/vehicle-images\/[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+\.(?:png|webp|jpe?g)$/.test(raw) ? raw : https(raw);
  }
  function verifiedColorMatches(image, color) {
    if (!color) return false;
    const code = norm(color.code), imageCode = norm(image.colorCode);
    const name = norm(color.name), imageName = norm(image.colorName);
    if (code) return !!imageCode && code === imageCode && (!name || !imageName || name === imageName);
    return !!name && name === imageName;
  }
  function validate(payload, scope) {
    const returned = identity(payload);
    if (payload?.version !== 1 || !returned || returned.key !== scope.value.key ||
        !['verified', 'not-found', 'not-configured', 'unavailable'].includes(payload.colorStatus)) throw Error('Vehicle identity did not match.');
    if (Object.keys(scope.variant).some(name => (payload[name] !== undefined || payload.image?.referenceLabel) && text(payload[name]) !== scope.variant[name])) throw Error('Vehicle variant did not match.');
    let color = null, colorStatus = payload.colorStatus;
    if (colorStatus === 'verified' && scope.value.vin && payload.color &&
        (text(payload.color.name) || text(payload.color.code)) && text(payload.color.name).length <= 120 && text(payload.color.code).length <= 40 &&
        text(payload.color.sourceName) && text(payload.color.sourceName).length <= 120 && https(payload.color.sourceUrl)) {
      color = {name: text(payload.color.name), code: text(payload.color.code), sourceName: text(payload.color.sourceName), sourceUrl: https(payload.color.sourceUrl)};
    } else if (colorStatus === 'verified') colorStatus = 'not-found';
    let image = null;
    if (payload.image != null) {
      const candidate = payload.image;
      if (!imageUrl(candidate.url) || !https(candidate.sourceUrl) || !text(candidate.sourceName) || text(candidate.sourceName).length > 120 ||
          !['year-make-model', 'vin-color', 'provider-color', 'representative-model'].includes(candidate.match)) throw Error('Vehicle photo could not be verified.');
      const kind = imageKind(candidate.imageKind);
      const matchedColor = kind !== 'render' && candidate.match === 'vin-color' && colorStatus === 'verified' && verifiedColorMatches(candidate, color);
      const requestedColor = kind === 'render' && candidate.match === 'provider-color' && text(candidate.colorName).length <= 120 ? text(candidate.colorName) : '';
      image = {url: imageUrl(candidate.url), sourceUrl: https(candidate.sourceUrl), sourceName: text(candidate.sourceName),
        imageKind: kind, untouched: candidate.untouched === true, sampleTrim:text(candidate.sampleTrim).slice(0,80),
        referenceLabel: kind === 'model' && /^\/vehicle-images\/[a-z0-9-]+\/[a-z0-9-]+\/reference\.webp$/.test(candidate.url) && typeof candidate.referenceLabel === 'string' && candidate.referenceLabel.length <= 80 ? text(candidate.referenceLabel) : '',
        match: matchedColor ? 'vin-color' : requestedColor ? 'provider-color' : candidate.match === 'representative-model' ? 'representative-model' : 'year-make-model', colorName: matchedColor ? color.name || color.code : requestedColor};
    }
    const seen = new Set();
    const colors = (Array.isArray(payload.colors) ? payload.colors.slice(0,40) : []).flatMap(candidate => {
      const url = imageUrl(candidate?.url), name = text(candidate?.name), code = text(candidate?.code);
      const sourceUrl = https(candidate?.sourceUrl), sourceName = text(candidate?.sourceName);
      const id = norm(code) || vehicleKey(name);
      if (!url || !sourceUrl || !sourceName || sourceName.length > 120 || !id || !name || name.length > 120 || code.length > 40 || seen.has(id)) return [];
      const kind = imageKind(candidate.imageKind), colorSwatch = /^#[A-Fa-f0-9]{6}$/.test(candidate.colorSwatch || '') ? candidate.colorSwatch : '';
      seen.add(id); return [{id,url,name,code,sourceUrl,sourceName,imageKind:kind,untouched:candidate.untouched === true,
        match: kind === 'render' ? 'provider-color' : 'year-make-model', colorSwatch}];
    });
    const fallbacks = (Array.isArray(payload.fallbacks) ? payload.fallbacks.slice(0,3) : []).flatMap(candidate => {
      const url = imageUrl(candidate?.url), sourceUrl = https(candidate?.sourceUrl), sourceName = text(candidate?.sourceName);
      return url && sourceUrl && sourceName && sourceName.length <= 120 && candidate.match === 'year-make-model' ? [{url,sourceUrl,sourceName,imageKind:imageKind(candidate.imageKind),untouched:candidate.untouched === true,match:'year-make-model'}] : [];
    });
    const catalogStatus = ['not-configured', 'ready', 'not-found', 'unavailable'].includes(payload.catalogStatus) ? payload.catalogStatus : '';
    const catalogProvider = text(payload.catalogProvider).slice(0,100);
    const embedded = payload.nativeIllustration;
    const nativeIllustration = embedded?.source === 'embedded-model-illustration' && embedded.match === 'year-make-model' &&
      typeof embedded.sampleTrim === 'string' && embedded.sampleTrim.length <= 80 ? {sampleTrim:embedded.sampleTrim} : null;
    return {version: 1, ...scope.value, image, colors, fallbacks, color, colorStatus, catalogStatus, catalogProvider,nativeIllustration};
  }
  function bundledModel(scope) {
    if (!scope || scope.variant.market && !['US','USA','UNITEDSTATES','UNITEDSTATESOFAMERICA'].includes(vehicleKey(scope.variant.market))) return null;
    const record = globalThis.VXVehicleMediaCatalog?.find(item => String(item.year) === scope.value.year &&
      vehicleKey(item.make) === vehicleKey(scope.value.make) && vehicleKey(item.model) === vehicleKey(scope.value.model));
    if (!record) return null;
    const source = {sourceUrl:record.sourceUrl, sourceName:record.sourceName, imageKind:record.imageKind, sampleTrim:record.sampleTrim};
    return validate({version:1, ...scope.value, ...scope.variant,
      image:{...source,url:record.url,match:'year-make-model'},
      colors:record.colors.map(color=>({...source,...color})),
      color:null,colorStatus:scope.value.vin?'not-configured':'not-found',catalogStatus:'ready',catalogProvider:record.sourceName,
    },scope);
  }
  function libraryColors(scope) {
    if (!scope) return [];
    // Only the local library API may supply data URLs. Remote response data
    // still passes the HTTPS/deployed-asset validator above.
    try {
      const items = globalThis.VXVehiclePhotoLibrary?.list?.(scope.value);
      if (!Array.isArray(items)) return [];
      const seen = new Set();
      return items.slice(0,8).flatMap(item => {
        const id = text(item?.id), name = text(item?.name), url = text(item?.url);
        if (!/^library:[A-Za-z0-9-]{8,80}$/.test(id) || seen.has(id) || !name || name.length > 80 || url.length >= 300000 ||
            !/^data:image\/(?:webp|png);base64,[A-Za-z0-9+/]+=*$/.test(url)) return [];
        seen.add(id);
        return [{id,name,code:'',url,sourceName:'Your photo library',imageKind:'model',matchPaint:false,library:true}];
      });
    } catch (_) { return []; }
  }
  function availableColors(scope, entry = cache.get(scope?.cacheKey)) {
    return [...(entry?.data?.colors || []), ...libraryColors(scope)];
  }
  function storedChoice(scope) {
    if (!scope) return '';
    const local = choices.get(scope.form);
    if (local?.key === scope.value.key && local.epoch === scope.epoch) return local.id;
    let id = '';
    if (scope.value.vin) try {
      const saved = JSON.parse(localStorage.getItem(choicePrefix + scope.value.key) || 'null');
      if (saved?.version === 1 && typeof saved.id === 'string' && saved.id.length <= 120) id = saved.id;
    } catch (_) {}
    choices.set(scope.form,{key:scope.value.key,epoch:scope.epoch,id});
    return id;
  }
  function selected(scope, entry = cache.get(scope?.cacheKey)) {
    const manual = availableColors(scope,entry).find(color => color.id === storedChoice(scope));
    if (manual && !entry?.failedUrls?.has(manual.url)) return {...manual,colorName:manual.name,match:manual.imageKind === 'render' ? 'provider-color' : 'manual-color'};
    const primary = entry?.data?.image;
    if (primary && !entry?.failedUrls?.has(primary.url)) return primary;
    // Keep the explicitly sourced manufacturer/model fallback ahead of an
    // arbitrary first color. Selecting a catalog color is the manager's choice.
    const backups = entry?.data?.fallbacks?.filter(image => !entry?.failedUrls?.has(image.url)) || [];
    const backup = backups.find(image => image.imageKind === 'oem') || backups[0];
    if (backup) return backup;
    const spare = availableColors(scope,entry).find(color => !entry?.failedUrls?.has(color.url));
    return spare ? {...spare,match:'year-make-model'} : null;
  }
  function setColor(id, scope = capture()) {
    if (!current(scope) || importing() || hasUpload(scope) || existingModelChoice(scope.value)) return false;
    if (typeof id !== 'string' || id && !availableColors(scope).some(color => color.id === id)) return false;
    choices.set(scope.form,{key:scope.value.key,epoch:scope.epoch,id});
    if (scope.value.vin) try {
      if (id) localStorage.setItem(choicePrefix + scope.value.key,JSON.stringify({version:1,id}));
      else localStorage.removeItem(choicePrefix + scope.value.key);
    } catch (_) {}
    repaint(); updateManager(scope); return true;
  }
  function photoLabel(item) { return item?.imageKind === 'render' ? 'Vehicle render' : item?.imageKind === 'model' ? 'Model photo' : 'OEM model photo'; }
  function photoCaption(item) {
    if (item.match === 'representative-model') return 'Manufacturer model example · Shared across model years';
    if (item.referenceLabel) return 'Model example · ' + item.referenceLabel + ' · Color may vary';
    const label = photoLabel(item);
    if (item.sampleTrim && item.match !== 'vin-color') {
      return item.sampleTrim + ' model example' + (item.match === 'manual-color' ? ' · ' + item.colorName : '');
    }
    if (item.imageKind === 'render') return label + (item.match === 'provider-color' ? ' · ' + item.colorName + ' requested; equipment may vary' : ' · Color and equipment may vary');
    if (item.match === 'vin-color') return (item.imageKind === 'model' ? 'Model photo · ' : 'OEM photo · ') + item.colorName;
    return label + (item.match === 'manual-color' ? ' · ' + item.colorName + ' selected' : ' · Color may vary');
  }
  function labelPhoto(label,item,caption) {
    if (!item.referenceLabel) {if (label.textContent !== caption) label.textContent = caption; return;}
    if (label.querySelector('a') && label.getAttribute('data-vx-example') === caption) return;
    label.textContent = caption + ' · ';
    const credit = label.ownerDocument.createElement('a');
    credit.href = '/vehicle-images/reference-credits.html';
    credit.target = '_blank';
    credit.rel = 'noopener noreferrer';
    credit.style.color = 'inherit';
    credit.textContent = 'Photo credits';
    label.appendChild(credit);
    label.setAttribute('data-vx-example',caption);
  }
  function existingModelChoice(value) {
    // Keep the established year/make/model editor useful. Its explicitly chosen
    // local image takes priority over an automatic representative catalog image.
    try {
      const key = native.modelKey?.(value), saved = key && localStorage.getItem('vinoryx.model-photo.v1.' + key) || '';
      return saved.length < 1100000 && /^data:image\/(?:webp|png);base64,[A-Za-z0-9+/]+=*$/.test(saved) ? saved : '';
    } catch (_) { return ''; }
  }
  function hasUpload(scope) { return !!scope?.value.vin && !!globalThis.VXVehiclePhoto?.hasUpload?.(scope.value.vin); }
  function isOpening(step) { return step?.label === 'Welcome' && typeof liveState !== 'undefined' && liveState.index === 0; }
  function deckCurrent(scope, vehicle) {
    if (!scope || !current(scope) || identity(vehicle)?.key !== scope.value.key) return false;
    return typeof liveState !== 'undefined' && (liveState.vxDealEpoch === undefined || scope.epoch === undefined || liveState.vxDealEpoch === scope.epoch);
  }
  function fallback(frame, step, vehicle, scope, choice = existingModelChoice(scope.value)) {
    const existing = frame.querySelector('.vx-model-photo'), old = frame._vxMediaFallback;
    if (old && sameScope(old.scope, scope) && old.choice === choice && old.figure === existing) return;
    if (scope.variant.market && !['US','USA','UNITEDSTATES','UNITEDSTATESOFAMERICA'].includes(vehicleKey(scope.variant.market)) && !choice) {
      existing?.remove(); frame._vxMediaFallback = null; return;
    }
    native.show(frame, step, vehicle);
    frame._vxMediaFallback = {scope, choice, figure: frame.querySelector('.vx-model-photo')};
  }
  function show(frame, step, vehicle) {
    if (!frame) return;
    const scope = observe();
    schedule(scope);
    const existing = frame.querySelector('.vx-model-photo');
    if (!isOpening(step) || !deckCurrent(scope, vehicle) || scope.form.vxHiddenVehiclePhoto === scope.cacheKey) {
      existing?.remove(); frame._vxMediaFallback = null; return;
    }
    if (hasUpload(scope)) { frame._vxMediaFallback = null; native.show(frame, step, vehicle); updateManager(scope); return; }
    const choice = existingModelChoice(scope.value), entry = cache.get(scope.cacheKey), item = selected(scope, entry);
    if (choice || !item) { fallback(frame, step, vehicle, scope, choice); updateManager(scope); return; }
    const caption = photoCaption(item);
    const existingImage = existing?.querySelector('img');
    if (existing?.hasAttribute('data-vx-oem-photo') && existing._vxMediaKey === scope.value.key &&
        (existingImage?.getAttribute('data-vx-photo-original-src') || existingImage?.getAttribute('src')) === item.url && existingImage.hasAttribute('data-vx-photo-untouched') === !!item.untouched) {
      labelPhoto(existing.querySelector('figcaption'),item,caption);
      existingImage.alt = [scope.value.year, scope.value.make, scope.value.model].join(' ') + ' · ' + caption;
      existing._vxMediaScope = scope; updateManager(scope); return;
    }
    existing?.remove(); frame._vxMediaFallback = null;
    const doc = frame.ownerDocument || document, figure = doc.createElement('figure');
    figure.className = 'vx-model-photo'; figure.setAttribute('data-vx-oem-photo', '');
    // The shared image layer classifies actual pixels, not the file extension.
    figure._vxMediaKey = scope.value.key; figure._vxMediaScope = scope;
    const image = doc.createElement('img'); image.draggable = false; image.referrerPolicy = 'no-referrer';
    image.setAttribute('referrerpolicy', 'no-referrer');
    if (item.untouched) image.setAttribute('data-vx-photo-untouched', '');
    image.alt = [scope.value.year, scope.value.make, scope.value.model].join(' ') + ' · ' + caption;
    const label = doc.createElement('figcaption'); labelPhoto(label,item,caption);
    image.onerror = () => {
      const imageScope = figure._vxMediaScope;
      if (!figure.isConnected || !current(imageScope)) return;
      const cached = cache.get(imageScope.cacheKey) || remember(imageScope.cacheKey,{kind:'pending',data:null,expiresAt:0,failedUrls:new Set()});
      cached.failedUrls ||= new Set(); cached.failedUrls.add(item.url); cached.imageFailed = !selected(imageScope,cached);
      figure.remove(); frame._vxMediaFallback = null;
      if (deckCurrent(imageScope, vehicle)) {
        if (selected(imageScope,cached)) show(frame,step,vehicle);
        else fallback(frame, step, vehicle, imageScope);
      }
      updateManager(imageScope);
    };
    if (item.referenceLabel) figure.setAttribute('data-vx-photo-frame','scene');
    image.setAttribute('src', item.url); figure.append(image, label); frame.appendChild(figure);
    updateManager(scope);
  }
  function repaint() {
    if (typeof liveState === 'undefined') return;
    const frame = document.getElementById('liveSlideFrame');
    if (frame) show(frame, liveState.steps?.[liveState.index], liveState.f);
  }
  function schedule(scope, force = false) {
    if (!scope || importing() || typeof fetch !== 'function') return;
    let cached = cache.get(scope.cacheKey);
    if (!cached) {
      const data = bundledModel(scope);
      if (data) cached = remember(scope.cacheKey,{kind:'bundled',data,failedUrls:new Set(),expiresAt:0});
    }
    if (globalThis.location?.protocol === 'file:' || globalThis.VXDetachedPreview === true) return;
    if (!force && cached && cached.expiresAt > Date.now()) return;
    if (flight && sameScope(flight.scope, scope) || scheduled && sameScope(scheduled.scope, scope)) return;
    if (force && cached) { cached.expiresAt = 0; cached.imageFailed = false; cached.failedUrls = new Set(); }
    scheduled = {scope, timer: setTimeout(() => { scheduled = null; if (current(scope) && !importing()) void lookup(scope); }, force ? 0 : 250)};
  }
  async function lookup(scope) {
    const request = {scope, id: ++sequence, controller: typeof AbortController === 'function' ? new AbortController() : null, timer: null, cancelled: false};
    flight = request; updateManager(scope);
    const body = new URLSearchParams({vin: scope.value.vin, year: scope.value.year, make: scope.value.make, model: scope.value.model,...scope.variant});
    try {
      // An official source and the optional global source each have their own
      // bounded lookup; leave room for both before aborting the whole request.
      const timeout = new Promise((_, reject) => { request.timer = setTimeout(() => { request.controller?.abort(); reject(Error('Vehicle lookup timed out.')); }, 9000); });
      const response = await Promise.race([fetch('/app/vehicle-media', {method: 'POST', credentials: 'same-origin',
        headers: {'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8'}, body: body.toString(), signal: request.controller?.signal
      }).then(async result => { if (!result.ok) throw Error('OEM lookup unavailable.'); return result.json(); }), timeout]);
      if (request.cancelled || flight !== request || !current(scope) || importing()) return;
      const data = validate(response, scope);
      const bundled = bundledModel(scope);
      if (!data.image && bundled) data.image = bundled.image;
      if (!data.colors.length && bundled) data.colors = bundled.colors;
      remember(scope.cacheKey, {kind: 'ready', data, imageFailed: false, failedUrls: new Set(), expiresAt: Date.now() + (data.colorStatus === 'not-configured' ? COLOR_SETUP_MS : CACHE_MS)});
    } catch (_) {
      if (request.cancelled || flight !== request || !current(scope) || importing()) return;
      const previous = cache.get(scope.cacheKey);
      remember(scope.cacheKey, {kind: 'unavailable', data: previous?.data || null, imageFailed: previous?.imageFailed || false, failedUrls: previous?.failedUrls || new Set(), expiresAt: Date.now() + RETRY_MS});
    } finally {
      clearTimeout(request.timer);
      if (flight === request) {
        flight = null;
        if (current(scope)) { updateManager(scope); repaint(); }
      }
    }
  }
  function managerDocument() { try { return typeof v38Manager !== 'undefined' && v38Manager && !v38Manager.closed ? v38Manager.document : null; } catch (_) { return null; } }
  function status(scope) {
    if (!scope) return 'Enter the vehicle year, make and model to choose a picture. A VIN is optional.';
    if (scope.form.vxHiddenVehiclePhoto === scope.cacheKey) return 'Vehicle photo hidden for this deal.';
    const entry = cache.get(scope.cacheKey), data = entry?.data;
    const manual = availableColors(scope,entry).find(color => color.id === storedChoice(scope)), item = selected(scope,entry), custom = hasUpload(scope) || existingModelChoice(scope.value);
    const photo = hasUpload(scope) ? 'Your VIN photo is selected.' : existingModelChoice(scope.value) ? 'Your model illustration is selected.' :
      manual && entry?.failedUrls?.has(manual.url) ? 'Selected color image unavailable; showing the available model photo.' :
      manual ? (manual.library ? 'Your model photo: ' + manual.name + ', selected by you.' : manual.imageKind === 'render' ? 'Display color: ' + manual.name + ', requested from the catalog; equipment may vary.' : 'Display color: ' + manual.name + ', selected by you.') :
      item ? (item.library ? 'Your reusable model photo is ready.' : item.imageKind === 'render' ? 'Vehicle render ready; color and equipment may vary.' : photoLabel(item) + ' ready.') :
      entry?.imageFailed ? (data?.image?.imageKind === 'oem' ? 'OEM image unavailable' : 'Vehicle image unavailable') + '; using the available model illustration.' : data?.nativeIllustration ? 'Built-in model illustration available' + (data.nativeIllustration.sampleTrim ? ' · '+data.nativeIllustration.sampleTrim+' example.' : '.') : 'No model photo available yet.';
    if (flight && sameScope(flight.scope, scope) || scheduled && sameScope(scheduled.scope, scope)) return photo + ' Checking vehicle catalog…';
    if (entry?.kind === 'unavailable' && !item) return photo + ' Vehicle lookup temporarily unavailable. Refresh to retry.';
    if (!item && !custom && data?.catalogStatus === 'not-configured') return photo + ' Global catalog not connected; add a model photo for this vehicle.';
    if (!item && !custom && data?.catalogStatus === 'unavailable') return photo + ' Global catalog temporarily unavailable; add a model photo or refresh to retry.';
    if (!item && !custom && data?.catalogStatus === 'not-found') return photo + ' No exact model picture found in the connected catalog; add a model photo for this vehicle.';
    if (data?.colorStatus === 'not-configured') return photo + ' VIN color source not connected; color may vary.';
    if (data?.colorStatus === 'verified' && data.color) return photo + ' VIN paint: ' + (data.color.name || data.color.code) + ' · ' + data.color.sourceName + (data.image?.match === 'vin-color' ? '.' : '. Picture color may vary.');
    if (data?.colorStatus === 'unavailable') return photo + ' VIN color lookup unavailable; color may vary.';
    if (data) return photo + (scope.value.vin ? ' VIN paint not found; color may vary.' : ' Add the VIN to check its paint color.');
    return photo + ' Vehicle pictures load automatically from year, make and model.';
  }
  function quickColor(doc, scope) {
    const header = doc.querySelector('header'), bar = header?.querySelector('.bar'), audio = doc.getElementById('vxManagerAudio');
    const photoPanel = doc.body.classList.contains('vx-manager-command') && doc.getElementById('vxVinPhoto');
    const host = photoPanel || header || doc.getElementById('vxHeaderNavigation') || doc.getElementById('vxUnifiedVehicle');
    if (!host) return;
    let control = doc.getElementById('vxVehiclePhotoQuick');
    if (!control) {
      control = doc.createElement('div'); control.id = 'vxVehiclePhotoQuick'; control.setAttribute('data-vx-controller-only','');
      const name = doc.createElement('span'); name.textContent = 'Picture color';
      const select = doc.createElement('select'); select.setAttribute('aria-label','Presentation vehicle picture color'); select.setAttribute('data-vx-photo-color','');
      const swatches = doc.createElement('div'); swatches.setAttribute('data-vx-photo-choices',''); swatches.setAttribute('role','group'); swatches.setAttribute('aria-label','Quick vehicle picture colors');
      const add = doc.createElement('button'); add.type = 'button'; add.setAttribute('data-vx-photo-add',''); add.textContent = 'Add model photo';
      const summary = doc.createElement('span'); summary.setAttribute('data-vx-photo-summary',''); summary.setAttribute('role','status'); summary.setAttribute('aria-live','polite');
      control.append(name,select,swatches,add,summary);
    }
    if (photoPanel) {
      if (control.parentElement !== photoPanel) photoPanel.querySelector('summary').after(control);
    } else if (header && audio?.parentElement === header) {
      if (control.parentElement !== header || control.nextElementSibling !== audio) header.insertBefore(control,audio);
    } else if (bar?.parentElement === header) {
      if (control.parentElement !== header || control.previousElementSibling !== bar) bar.after(control);
    } else if (control.parentElement !== host) host.appendChild(control);
    if (!doc.getElementById('vxPhotoQuickStyles')) {
      const style = doc.createElement('style'); style.id = 'vxPhotoQuickStyles';
      style.textContent = '#vxHeaderNavigation{flex-wrap:wrap}#vxVehiclePhotoQuick{display:inline-flex!important;flex-wrap:wrap;align-items:center;gap:6px;margin:0;max-width:100%;font-size:12px;font-weight:600}header>#vxVehiclePhotoQuick{display:flex!important;flex:0 0 auto!important;flex-direction:row!important;align-content:flex-start!important;height:auto!important;min-height:0!important;grid-column:1/-1;width:100%;min-width:0;box-sizing:border-box;margin-top:5px}#vxVehiclePhotoQuick select{width:auto!important;min-width:132px;max-width:210px;min-height:30px!important;font:inherit}#vxVehiclePhotoQuick [data-vx-photo-choices]{display:inline-flex;gap:4px;max-width:248px;overflow-x:auto;padding:2px}#vxVehiclePhotoQuick [data-vx-photo-choice]{display:inline-flex;align-items:center;justify-content:center;width:32px;min-width:32px;height:30px;min-height:30px!important;padding:1px!important;border:1px solid #b9c7d7;border-radius:6px;background:#fff}#vxVehiclePhotoQuick [data-vx-photo-choice][aria-pressed="true"]{border:2px solid #244f7a;box-shadow:0 0 0 1px #244f7a}#vxVehiclePhotoQuick [data-vx-photo-choice] img{width:28px;height:24px;object-fit:contain;border-radius:3px}#vxVehiclePhotoQuick [data-vx-photo-swatch]{width:22px;height:22px;border-radius:50%;border:1px solid #768492}#vxVehiclePhotoQuick button:focus-visible{outline:2px solid #244f7a;outline-offset:2px}#vxVehiclePhotoQuick button:disabled{opacity:.5}#vxVehiclePhotoQuick [data-vx-photo-add]{min-height:30px!important;padding:4px 9px!important;font:inherit;white-space:nowrap}#vxVehiclePhotoQuick [data-vx-photo-summary]{font-size:11px;font-weight:400;max-width:270px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#vxUnifiedVehicle>#vxVehiclePhotoQuick{margin-top:8px}';
      doc.head.appendChild(style);
    }
    control._vxScope = scope;
    const select = control.querySelector('select'), swatches = control.querySelector('[data-vx-photo-choices]'), colors = availableColors(scope);
    const commit = event => {event?.stopImmediatePropagation?.();return setColor(select.value, scope);};
    select.oninput = commit; select.onchange = commit;
    const custom = scope && (hasUpload(scope) || existingModelChoice(scope.value));
    const pending = scope && (flight && sameScope(flight.scope,scope) || scheduled && sameScope(scheduled.scope,scope));
    const stamp = [scope?.value.key,custom ? 'custom' : '',pending ? 'pending' : ''].join('|');
    const unchanged = control._vxItems?.length === colors.length && colors.every((color,i) => ['id','name','url','colorSwatch','sourceName','imageKind','untouched'].every(field => color[field] === control._vxItems[i][field]));
    if (control._vxOptions !== stamp || !unchanged) {
      control._vxOptions = stamp; control._vxItems = colors; select.replaceChildren(); swatches.replaceChildren();
      const automatic = doc.createElement('option'); automatic.value = ''; automatic.textContent = custom ? 'Your saved photo' : colors.length ? 'Auto / model photo' : pending ? 'Loading vehicle picture…' : 'Auto / model photo'; select.append(automatic);
      for (const color of colors) {
        const option = doc.createElement('option'); option.value = color.id; option.textContent = color.name + (color.library ? ' · Your photo' : ''); select.append(option);
        const button = doc.createElement('button'); button.type = 'button'; button.value = color.id; button.setAttribute('data-vx-photo-choice',''); button.setAttribute('aria-label','Show ' + color.name + (color.library ? ' from your photo library' : ' vehicle picture')); button.title = color.name + ' · ' + color.sourceName;
        if (color.colorSwatch) {
          const chip = doc.createElement('span'); chip.setAttribute('data-vx-photo-swatch',''); chip.style.backgroundColor = color.colorSwatch; chip.setAttribute('aria-hidden','true'); button.appendChild(chip);
        } else {
          const thumbnail = doc.createElement('img'); thumbnail.alt = ''; thumbnail.loading = 'lazy'; thumbnail.draggable = false; thumbnail.setAttribute('referrerpolicy','no-referrer');
          if (color.untouched) thumbnail.setAttribute('data-vx-photo-untouched','');
          thumbnail.setAttribute('src',color.url); button.appendChild(thumbnail);
        }
        swatches.appendChild(button);
      }
    }
    const chosen = colors.find(color => color.id === storedChoice(scope));
    select.value = chosen?.id || '';
    select.disabled = !scope || !!custom || !colors.length || importing();
    swatches.hidden = !colors.length;
    for (const button of swatches.querySelectorAll('[data-vx-photo-choice]')) {
      button.disabled = select.disabled; button.setAttribute('aria-pressed',String(!custom && chosen?.id === button.value));
      button.onclick = event => {event?.stopImmediatePropagation?.();return setColor(button.value,scope);};
    }
    const add = control.querySelector('[data-vx-photo-add]');
    add.disabled = !scope || importing() || typeof globalThis.VXVehiclePhotoLibrary?.open !== 'function';
    add.onclick = event => {event?.stopImmediatePropagation?.();if (!current(scope) || importing()) return false; return globalThis.VXVehiclePhotoLibrary?.open?.();};
    const item = selected(scope), data = cache.get(scope?.cacheKey)?.data;
    const details = !scope ? 'Choose a year, make and model' : custom ? 'Your saved photo' : !item && data?.catalogStatus === 'not-configured' ? 'Global catalog not connected; add a model photo for this vehicle.' :
      colors.length + (colors.length === 1 ? ' picture choice' : ' picture choices') + ' · ' + (chosen?.name || 'Auto') + (item?.sourceName || data?.catalogProvider ? ' · ' + (item?.sourceName || data.catalogProvider) : '');
    const summary = control.querySelector('[data-vx-photo-summary]'); summary.textContent = details; summary.title = details;
    control.title = custom ? 'Your saved vehicle photo is preserved. Remove it in Vehicle photo to use catalog colors.' : 'Change the displayed model photo while presenting. A selected color does not verify the VIN paint.';
  }
  function updateManager(scope) {
    const doc = managerDocument();
    if (!doc) return;
    quickColor(doc,scope);
    const box = doc.getElementById('vxVinPhoto');
    if (!box) return;
    let preview = box.querySelector('[data-vx-manager-photo]');
    if (!preview && doc.body.classList.contains('vx-manager-command')) {
      preview = doc.createElement('img');
      preview.setAttribute('data-vx-manager-photo','');
      preview.referrerPolicy = 'no-referrer';
      preview.loading = 'lazy';
      preview.addEventListener('error',()=>{preview.hidden=true;});
      box.querySelector('summary').after(preview);
    }
    if (preview) {
      const item = scope && selected(scope);
      if (item && preview.getAttribute('src') !== item.url) {
        preview.alt = [scope.value.year,scope.value.make,scope.value.model,photoCaption(item)].join(' ');
        preview.hidden = false;
        preview.setAttribute('src',item.url);
      } else if (!item) {
        preview.hidden = true;
        preview.removeAttribute('src');
      }
    }
    let note = box.querySelector('[data-vx-oem-status]');
    if (!note) {
      note = doc.createElement('p'); note.setAttribute('data-vx-oem-status', ''); note.setAttribute('role', 'status'); note.setAttribute('aria-live', 'polite');
      box.appendChild(note);
      const action = doc.createElement('button'); action.type = 'button'; action.setAttribute('data-vx-oem-refresh', ''); action.textContent = 'Refresh vehicle photo';
      action.onclick = () => refresh();
      (box.querySelector('.vx-photo-actions') || box).appendChild(action);
    }
    let visibility = box.querySelector('[data-vx-photo-visibility]');
    if (!visibility) {
      const toggle = doc.createElement('button');
      toggle.type = 'button'; toggle.setAttribute('data-vx-photo-visibility','');
      toggle.onclick = () => {
        const currentScope = capture();
        if (!currentScope || importing()) return;
        if (currentScope.form.vxHiddenVehiclePhoto === currentScope.cacheKey) delete currentScope.form.vxHiddenVehiclePhoto;
        else currentScope.form.vxHiddenVehiclePhoto = currentScope.cacheKey;
        if (typeof v49ScheduleSave === 'function') v49ScheduleSave();
        repaint(); updateManager(currentScope);
      };
      (box.querySelector('.vx-photo-actions') || box).appendChild(toggle);
      visibility = toggle;
    }
    const hidden = !!scope && scope.form.vxHiddenVehiclePhoto === scope.cacheKey;
    visibility.textContent = hidden ? 'Show photo' : 'Hide photo';
    visibility.setAttribute('aria-pressed', String(hidden));
    visibility.disabled = !scope || importing();
    const message = status(scope); if (note.textContent !== message) note.textContent = message;
    box.querySelector('[data-vx-oem-refresh]').disabled = !scope || !!(flight && sameScope(flight.scope, scope)) || importing();
    if (!boundDocuments.has(doc)) {
      boundDocuments.add(doc);
      const inputChanged = event => { if (event.target?.hasAttribute?.('data-vx-vehicle-field')) settle(); };
      doc.addEventListener('input', inputChanged); doc.addEventListener('change', inputChanged);
    }
  }
  function mount() {
    const scope = observe();
    globalThis.VXVehiclePhoto?.mount?.(); globalThis.VXVehiclePhotoLibrary?.mount?.(); schedule(scope); updateManager(scope); repaint();
  }
  function settle() {
    if (settleTimer !== null) clearTimeout(settleTimer);
    settleTimer = setTimeout(() => { settleTimer = null; mount(); }, 0);
  }
  function refresh() {
    const scope = observe();
    if (!scope || importing()) { updateManager(scope); return false; }
    if (scheduled) { clearTimeout(scheduled.timer); scheduled = null; }
    schedule(scope, true); updateManager(scope); return true;
  }
  globalThis.VXModelPhotos = Object.freeze({...native, show});
  for (const name of ['v38RenderManager', 'v38OpenManager', 'v38RenderMenu', 'v34SyncCoreDealData', 'v46LiveSetInput']) {
    const previous = globalThis[name];
    if (typeof previous !== 'function') continue;
    globalThis[name] = function(...args) {
      const input = args[0]?.target;
      // Native Manager captures every input before target handlers and calls
      // this function even for unrelated selects. Commit our picture choice
      // before any wrapper can reconcile its value back to the stored choice.
      if (name === 'v46LiveSetInput' && (input?.hasAttribute?.('data-vx-photo-color') || input?.hasAttribute?.('data-vx-photo-choice'))) {
        setColor(input.value,input.closest?.('#vxVehiclePhotoQuick')?._vxScope);
        return true;
      }
      const result = previous.apply(this, args); mount(); if (result?.then) result.then(settle, settle); return result;
    };
  }
  const session = globalThis.VXDealSession;
  if (session && typeof session.finish === 'function') {
    const previous = session.finish; session.finish = function(...args) { const result = previous.apply(this, args); settle(); return result; };
  } else if (session && typeof session.committed === 'function') {
    const previous = session.committed; session.committed = function(...args) { const result = previous.apply(this, args); settle(); return result; };
  }
  globalThis.VXVehicleMedia = Object.freeze({version: 'R5.10.28', show, mount, refresh, setColor,
    colors: () => availableColors(capture()).map(color => ({id:color.id,name:color.name,code:color.code})),
    status: () => status(capture())});
  mount();
})();
