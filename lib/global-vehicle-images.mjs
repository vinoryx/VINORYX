// Optional licensed visual provider. IMAGIN's customer value is a public CDN
// billing identifier, not a bearer/API secret. It necessarily appears in the
// direct image URL. Never put a secret token in IMAGIN_CUSTOMER_KEY.
//
// Images stay on the provider CDN. This module reads bounded JSON metadata and
// HEAD matching headers only; it never downloads, caches or edits image bytes.
// https://docs.imagin.studio/api-integration/manuals/getting-started
// https://docs.imagin.studio/api-integration/manuals/paint-data-and-api-behavior
// https://docs.imagin.studio/api-integration/manuals/cdn-return-header-behavior
const ORIGIN = 'https://cdn.imagin.studio';
const SOURCE = 'https://docs.imagin.studio/overview/what-we-do-ai-driven-car-imagery-at-scale';
const PROVIDER = 'IMAGIN.studio';
const MAX_BYTES = 256 * 1024;
const MAX_COLORS = 12;
const MAX_CACHE = 64;
const MAX_FLIGHTS = 32;
const RETRY_TTL = 30 * 1000;
const clean = value => typeof value === 'string' || typeof value === 'number' ? String(value).trim().replace(/\s+/g, ' ') : '';
const identityKey = value => clean(value).normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const safeText = (value, max) => {
  const result = clean(value);
  return result && result.length <= max && !/[<>\u0000-\u001f\u007f]/.test(result) ? result : '';
};
const MAKES = Object.freeze({
  vw:'volkswagen', volkswagen:'volkswagen', chevy:'chevrolet', chevrolet:'chevrolet',
  mercedes:'mercedes-benz', mercedesbenz:'mercedes-benz', skoda:'skoda', citroen:'citroen',
});
const makeQuery = value => MAKES[identityKey(value)] || clean(value).toLowerCase();
const makeKey = value => identityKey(makeQuery(value));

export function normalizeGlobalVehicleImageInput(value) {
  const year = clean(value?.year), make = safeText(value?.make, 60), model = safeText(value?.model, 80);
  if (!/^\d{4}$/.test(year) || +year < 1900 || +year > 2099 || !makeKey(make) || !identityKey(model)) return null;
  // Do not send VIN, customer details, or trim guesses. In particular, never
  // remove meaningful model suffixes such as L, Hybrid, Sport or Cross.
  return {year, make, model};
}

function configuration(env) {
  const raw = env?.IMAGIN_CUSTOMER_KEY;
  if (typeof raw !== 'string' || !raw.trim()) return {status:'not-configured'};
  const customer = raw.trim();
  // Public sample identifiers are not a license. A bearer/JWT token is not a
  // CDN customer identifier either, and must never be exposed in image URLs.
  if (!/^[A-Za-z0-9][A-Za-z0-9_-]{1,119}$/.test(customer) ||
      /^(?:img-test|test|demo|example|yourkey|yourcustomerkey|your-customer-key)$/i.test(customer)) return {status:'unavailable'};
  const selected = clean(env.IMAGIN_IMAGE_FILE_TYPE).toLowerCase() || 'jpg';
  if (!['jpg','webp','png'].includes(selected)) return {status:'unavailable'};
  return {customer, fileType:selected === 'jpg' ? 'jpeg' : selected};
}

const outcome = (catalogStatus, record = null) => ({record, catalogStatus, catalogProvider:PROVIDER});
const unavailable = () => outcome('unavailable');

function providerUrl(endpoint, config, vehicle, extra = {}) {
  const url = new URL(endpoint, ORIGIN);
  const params = {customer:config.customer, make:makeQuery(vehicle.make), modelFamily:vehicle.model.toLowerCase(), modelYear:vehicle.year, ...extra};
  for (const [name, value] of Object.entries(params)) url.searchParams.set(name, value);
  return url.href;
}

function paintCandidates(payload, vehicle) {
  const data = payload?.paintData;
  if (!data || data.target !== 'car' || makeKey(data.make) !== makeKey(vehicle.make) ||
      identityKey(data.modelFamily) !== identityKey(vehicle.model) || clean(data.modelYear) !== vehicle.year) return null;
  // IMAGIN modelYear may resolve to an older introduction/facelift year. An
  // exact request echo is mandatory here; no cross-year fallback is allowed.
  const combinations = data.paintCombinations;
  if (!combinations || typeof combinations !== 'object' || Array.isArray(combinations)) return [];
  const result = [], seenCodes = new Set();
  for (const combination of Object.values(combinations)) {
    const mapped = combination?.mapped;
    if (!mapped || typeof mapped !== 'object' || Array.isArray(mapped)) continue;
    for (const [rawCode, details] of Object.entries(mapped)) {
      const code = safeText(rawCode, 30), description = safeText(details?.paintDescription, 100);
      if (!code || !description || details.orderable !== true || details.available !== true || seenCodes.has(identityKey(code))) continue;
      const swatch = clean(combination.paintSwatch?.primary?.lowLight || combination.paintSwatch?.primary?.highLight);
      result.push({code, description, name:description.replace(/-/g, ' '),
        ...(/^#[a-f\d]{6}$/i.test(swatch) ? {colorSwatch:swatch.toUpperCase()} : {})});
      seenCodes.add(identityKey(code));
      // Multiple OEM codes can map to the same visual paint combination.
      // Request one representative image rather than duplicating billable calls.
      break;
    }
    if (result.length >= MAX_COLORS) break;
  }
  return result;
}

function matchingStatus(response) {
  if (response?.status === 404) return 'not-found';
  if (response?.status !== 200) return 'unavailable';
  const found = clean(response.headers?.get('x-imaginstudio-request-found')).toLowerCase();
  const resolved = clean(response.headers?.get('x-imaginstudio-request-resolved')).toLowerCase();
  if (found === 'false' || resolved === 'false') return 'not-found';
  if (found !== 'true' || resolved !== 'true') return 'unavailable';
  const substitutions = response.headers?.get('x-imaginstudio-performed-matches');
  if (substitutions != null) {
    if (substitutions.length > 4096) return 'unavailable';
    let parsed;
    try { parsed = JSON.parse(substitutions); } catch { return 'unavailable'; }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return 'unavailable';
    if (Object.keys(parsed).length) return 'not-found';
  }
  const type = clean(response.headers?.get('content-type')).split(';')[0].toLowerCase();
  if (!['image/jpeg','image/png','image/webp'].includes(type)) return 'unavailable';
  return 'ready';
}

export function createGlobalVehicleImageService({fetcher = globalThis.fetch, timeoutMs = 3000, now = Date.now} = {}) {
  const failures = new Map();
  let active = 0;
  const duration = Number.isFinite(timeoutMs) ? Math.max(1, Math.min(timeoutMs, 10000)) : 3000;

  async function lookup(vehicle, config) {
    const controller = new AbortController();
    let timer;
    const deadline = new Promise(resolve => {
      timer = setTimeout(() => {controller.abort(); resolve(unavailable());}, duration);
    });
    const request = async (url, method, accept) => {
      if (controller.signal.aborted) throw new Error('Provider request unavailable');
      const response = await fetcher(url, {method, headers:{Accept:accept}, signal:controller.signal,
        redirect:'error', cache:'no-store'});
      if (controller.signal.aborted) throw new Error('Provider request unavailable');
      return response;
    };
    const work = (async () => {
      try {
        const paintsUrl = providerUrl('/getPaints', config, vehicle, {target:'car'});
        const response = await request(paintsUrl, 'GET', 'application/json');
        if (response?.status === 404) return outcome('not-found');
        if (response?.status !== 200) return unavailable();
        const length = Number(response.headers?.get('content-length') || 0);
        if (length > MAX_BYTES) {await response.body?.cancel(); return unavailable();}
        const reader = response.body?.getReader();
        if (!reader) return unavailable();
        let bytes = 0, raw = '';
        const decoder = new TextDecoder();
        try {
          while (true) {
            if (controller.signal.aborted) {await reader.cancel(); return unavailable();}
            const {done, value} = await reader.read();
            if (done) break;
            bytes += value.byteLength;
            if (bytes > MAX_BYTES) {await reader.cancel(); return unavailable();}
            raw += decoder.decode(value, {stream:true});
          }
          raw += decoder.decode();
        } finally {reader.releaseLock();}
        if (controller.signal.aborted) return unavailable();
        const candidates = paintCandidates(JSON.parse(raw), vehicle);
        if (candidates === null) return outcome('not-found');
        const images = [null, ...candidates].map(color => ({color,
          url:providerUrl('/getImage', config, vehicle, {fileType:config.fileType, width:'800', angle:'23', safeMode:'true',
            ...(color ? {paintId:color.code, paintDescription:color.description} : {})})}));
        // At most 13 HEADs per uncached model (default + 12 unique paints),
        // four at a time, under the same overall deadline. No image GET occurs.
        let next = 0;
        await Promise.all(Array.from({length:Math.min(4, images.length)}, async () => {
          while (next < images.length && !controller.signal.aborted) {
            const image = images[next++];
            try { image.status = matchingStatus(await request(image.url, 'HEAD', 'image/*')); }
            catch { image.status = 'unavailable'; }
          }
        }));
        if (controller.signal.aborted) return unavailable();
        const verified = images.filter(image => image.status === 'ready');
        if (!verified.length) return outcome(images.some(image => image.status === 'unavailable') ? 'unavailable' : 'not-found');
        const metadata = {sourceName:'IMAGIN.studio vehicle render', sourceUrl:SOURCE, imageKind:'render', untouched:true};
        const colors = verified.filter(image => image.color).map(({url, color}) => ({
          name:color.name, code:color.code, url, ...metadata, match:'provider-color', matchPaint:false,
          ...(color.colorSwatch ? {colorSwatch:color.colorSwatch} : {}),
        }));
        return outcome('ready', {...vehicle, url:verified[0].url, ...metadata, colors, fallbacks:[]});
      } catch {
        // Deliberately exclude provider URLs, billing IDs and response bodies
        // from errors, output and logs.
        return unavailable();
      }
    })();
    try { return await Promise.race([work, deadline]); }
    finally {clearTimeout(timer);}
  }

  return async function resolveGlobalVehicleImage(input, env = {}) {
    const vehicle = normalizeGlobalVehicleImageInput(input);
    if (!vehicle) return outcome('not-found');
    const config = configuration(env);
    if (config.status) return outcome(config.status);
    // The default paint-data license is scoped to the end user's session. Do
    // not cache or coalesce successful catalogs across users/server requests.
    // A bounded negative backoff stores statuses only, never paint/image data,
    // VINs, presentation/customer identity or build-record data.
    const id = JSON.stringify([config.customer, config.fileType, makeKey(vehicle.make), identityKey(vehicle.model), vehicle.year]);
    const existing = failures.get(id);
    if (existing?.expiresAt > now()) {
      failures.delete(id); failures.set(id, existing);
      return outcome(existing.status);
    }
    if (existing) failures.delete(id);
    if (active >= MAX_FLIGHTS) return unavailable();
    active++;
    try {
      const result = await lookup(vehicle, config);
      if (result.catalogStatus !== 'ready') {
        failures.set(id, {status:result.catalogStatus, expiresAt:now() + RETRY_TTL});
        if (failures.size > MAX_CACHE) failures.delete(failures.keys().next().value);
      }
      return result;
    } finally {active--;}
  };
}
