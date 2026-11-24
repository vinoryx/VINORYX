import oemImages from './oem-vehicle-images.json' with {type: 'json'};
import referencePhotos from './reference-vehicle-photos.json' with {type: 'json'};
import nativeCatalog from './native-vehicle-catalog.json' with {type: 'json'};
import {createGlobalVehicleImageService} from './global-vehicle-images.mjs';

// Public model images are separate from VIN-specific build information. Only
// manufacturer and attributed model catalogs are cached here; no customer or
// VIN data is stored. A stock photo is never labeled manufacturer-original.
const MAZDA_CATALOG = 'https://www.mazdausa.com/api/incentives/v3/76544?blockid=824742';
const BUILD_SOURCE = 'https://docs.auto.dev/v2/reference/getOemBuildData';
const ACURA_ORIGIN = 'https://www.acuracertified.com';
const ACURA_MODELS = new Set(['TLX','ILX','MDX','RDX','RLX','INTEGRA','ADX','NSX','ZDX']);
const MODEL_TTL = 60 * 60 * 1000;
const MAX_CATALOG = 160;
const MAX_PROVIDER_BYTES = 2 * 1024 * 1024;
const text = value => typeof value === 'string' || typeof value === 'number' ? String(value).trim().replace(/\s+/g, ' ') : '';
const key = value => text(value).toUpperCase().replace(/[^A-Z0-9]/g, '');
const vehicleKey = value => text(value).normalize('NFKD').replace(/\p{M}/gu,'').toUpperCase().replace(/[^\p{L}\p{N}]/gu,'');
const paintNameKey = value => key(text(value).replace(/(?:\s*(?:exterior\s+paint|clear[\s-]*coat|pearl[\s-]*coat))+\s*$/i,''));
const makeKey = value => ({CHEVY:'CHEVROLET',VW:'VOLKSWAGEN',MERCEDES:'MERCEDESBENZ'}[vehicleKey(value)] || vehicleKey(value));
const modelKey = (value, make) => {
  const brand = makeKey(make);
  // Screenshot providers may append a package to the model field. Match an
  // explicit model token, never a different model year or a partial badge.
  const acura = brand === 'ACURA' && text(value).replace(/^ACURA\s+/i,'').match(/^(TLX|ILX|MDX|RDX|RLX|INTEGRA|ADX|NSX|ZDX)(?:$|[\s(])/i);
  if (acura) return key(acura[1]);
  const result = vehicleKey(value);
  return result.startsWith(brand) && result.length > brand.length ? result.slice(brand.length) : result;
};
const sameVehicle = (a, b) => String(a.year) === String(b.year) && makeKey(a.make) === makeKey(b.make) && modelKey(a.model,a.make) === modelKey(b.model,b.make);
function safeUrl(value, mazdaOnly = false) {
  if (typeof value !== 'string' || value.length > 1800) return '';
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return '';
    if (mazdaOnly && (!['www.mazdausa.com','mazdausa.com'].includes(url.hostname) || !url.pathname.startsWith('/siteassets/vehicles/'))) return '';
    return url.href;
  } catch { return ''; }
}
function imageUrl(value) {
  // Only this deployed asset directory can use a same-origin URL. Evidence
  // links still require HTTPS; protocol-relative URLs and traversal are denied.
  return typeof value === 'string' && /^\/vehicle-images\/[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+\.(?:png|webp|jpe?g)$/.test(value) ? value : safeUrl(value);
}

export function normalizeVehicleMediaInput(value) {
  if (!value || typeof value !== 'object') return null;
  const vin = text(value.vin).toUpperCase().replace(/[\s‐‑–—-]/g, '');
  const year = text(value.year), make = text(value.make), model = text(value.model);
  if (vin && !/^[A-HJ-NPR-Z0-9]{17}$/.test(vin)) return null;
  if (!/^\d{4}$/.test(year) || +year < 1900 || +year > 2099) return null;
  if (!make || make.length > 60 || !model || model.length > 80 || /[<>\u0000-\u001f\u007f]/.test(make + model)) return null;
  if (!makeKey(make) || !modelKey(model,make)) return null;
  const variant = {};
  for (const name of ['trim','bodyStyle','market']) {
    const field = text(value[name]);
    if (field.length > 80 || /[<>\u0000-\u001f\u007f]/.test(field)) return null;
    if (field) variant[name] = field;
  }
  return {vin,year,make,model,...variant};
}

// Country of manufacture, VIN prefixes and paint names do not establish the sales market.
function marketKey(value) {
  const id = vehicleKey(value);
  return ({USA:'US',UNITEDSTATES:'US',UNITEDSTATESOFAMERICA:'US',CAN:'CA',CANADA:'CA',AUS:'AU',AUSTRALIA:'AU'})[id] || id;
}
function referencePhoto(vehicle) {
  const body = value => ({SALOON:'SEDAN',LIFTBACK:'HATCHBACK'})[vehicleKey(value)] || vehicleKey(value);
  const photo = referencePhotos.find(row => sameVehicle(row,vehicle) &&
    (!vehicle.market || marketKey(vehicle.market) === row.market) &&
    (!vehicle.bodyStyle || body(vehicle.bodyStyle) === body(row.bodyStyle)) &&
    (!vehicle.trim || !row.trim || vehicleKey(vehicle.trim) === vehicleKey(row.trim)));
  if (!photo) return null;
  const referenceLabel = [photo.market,photo.trim,photo.bodyStyle].filter(Boolean).join(' ');
  return {url:photo.url,sourceUrl:photo.sourceUrl,sourceName:photo.creator+' · '+photo.license,imageKind:'model',
    referenceLabel,untouched:true,colors:[],fallbacks:[]};
}
function nativeIllustration(vehicle) {
  const id = [vehicle.year,makeKey(vehicle.make),modelKey(vehicle.model,vehicle.make)].join(':');
  if ((vehicle.market && marketKey(vehicle.market) !== 'US') || !Object.hasOwn(nativeCatalog,id)) return null;
  return {source:'embedded-model-illustration',sampleTrim:nativeCatalog[id],match:'year-make-model'};
}

function sanitizeRecord(record) {
  const vehicle = normalizeVehicleMediaInput({...record,vin:''});
  const url = imageUrl(record?.url), sourceUrl = safeUrl(record?.sourceUrl);
  const sourceName = text(record?.sourceName).slice(0,100);
  const imageKind = ['model','render'].includes(record?.imageKind) ? record.imageKind : 'oem';
  if (!vehicle || !url || !sourceUrl || !sourceName) return null;
  const colors = Array.isArray(record.colors) ? record.colors.slice(0,40).flatMap(color => {
    const image = imageUrl(color?.url), name = text(color?.name).slice(0,100), code = text(color?.code).slice(0,30);
    const evidence = safeUrl(color?.sourceUrl || sourceUrl), source = text(color?.sourceName || sourceName).slice(0,100);
    const kind = ['oem','model','render'].includes(color?.imageKind) ? color.imageKind : imageKind;
    return image && (name || code) && evidence && source ? [{name,code,url:image,sourceUrl:evidence,sourceName:source,imageKind:kind,
      matchPaint:kind !== 'render' && color?.matchPaint !== false,
      ...(kind === 'render' || color?.untouched === true ? {untouched:true} : {}),
      ...(color?.match === 'provider-color' ? {match:'provider-color'} : {}),
      ...(/^#[a-f\d]{6}$/i.test(color?.colorSwatch || '') ? {colorSwatch:color.colorSwatch.toUpperCase()} : {}),
    }] : [];
  }) : [];
  const fallbacks = Array.isArray(record.fallbacks) ? record.fallbacks.slice(0,3).flatMap(image => {
    const url = imageUrl(image?.url), sourceUrl = safeUrl(image?.sourceUrl), sourceName = text(image?.sourceName).slice(0,100);
    const imageKind = ['model','render'].includes(image?.imageKind) ? image.imageKind : 'oem';
    return url && sourceUrl && sourceName ? [{url,sourceUrl,sourceName,imageKind,match:'year-make-model',
      ...(imageKind === 'render' || image?.untouched === true ? {untouched:true} : {})}] : [];
  }) : [];
  return {...vehicle,url,sourceUrl,sourceName,imageKind,colors,fallbacks,
    ...(text(record.sampleTrim) ? {sampleTrim:text(record.sampleTrim).slice(0,80)} : {}),
    ...(imageKind === 'render' || record?.untouched === true ? {untouched:true} : {})};
}

export function mazdaModelImages(payload) {
  const vehicles = payload?.body?.vehicles;
  if (payload?.header?.status !== 'success' || !Array.isArray(vehicles)) return [];
  const result = [], seen = new Set();
  for (const group of vehicles.slice(0,50)) {
    for (const model of (Array.isArray(group?.vehicleSpecialOffers) ? group.vehicleSpecialOffers : []).slice(0,20)) {
      const year = text(model?.modelYear), name = text(model?.modelName).replace(/^MAZDA\s+/i,'');
      const offers = Array.isArray(model?.specialOffersWithVehicles) ? model.specialOffersWithVehicles : [];
      // Prefer the manufacturer's three-quarter vehicle cutout to a profile.
      const offered = offers.slice(0,30).map(offer => safeUrl(offer?.image?.url,true)).find(Boolean);
      const url = offered || safeUrl(model?.modelImage?.url,true);
      const record = sanitizeRecord({year,make:'Mazda',model:name,url,sourceUrl:MAZDA_CATALOG,sourceName:'Mazda USA'});
      if (!record) continue;
      const id = year + ':' + modelKey(name,'Mazda');
      if (seen.has(id)) continue;
      seen.add(id);result.push(record);
      if (result.length >= MAX_CATALOG) return result;
    }
  }
  return result;
}

function acuraPage(vehicle) {
  const model = modelKey(vehicle.model,vehicle.make);
  return makeKey(vehicle.make) === 'ACURA' && ACURA_MODELS.has(model) ?
    ACURA_ORIGIN + '/model-library/vehicle-models/' + model.toLowerCase() + '/' + vehicle.year : '';
}

// Acura's official model library explicitly associates a panorama with an
// exact model/year. Read that association rather than guessing asset filenames
// or accepting an arbitrary search-result image, logo or newer model.
export function acuraModelImage(html, vehicle) {
  const page = acuraPage(vehicle);
  if (!page || typeof html !== 'string' || html.length > MAX_PROVIDER_BYTES) return null;
  const attr = (tag,name) => tag.match(new RegExp('(?:^|\\s)' + name + '\\s*=\\s*(["\\\'])(.*?)\\1','i'))?.[2] || '';
  const canonical = (html.match(/<link\b[^>]*>/gi) || []).find(tag => attr(tag,'rel').toLowerCase() === 'canonical');
  const identityUrl = safeUrl(attr(canonical || '', 'href'));
  const model = modelKey(vehicle.model,vehicle.make);
  const uppercaseModelPage = page.replace('/'+model.toLowerCase()+'/', '/'+model+'/');
  if (identityUrl !== page && identityUrl !== uppercaseModelPage) return null;
  const heading = new RegExp('<h[12]\\b[^>]*>\\s*(?:Pre[-‐‑]Owned\\s+)?' + vehicle.year + '\\s+Acura\\s+' + model + '\\s*</h[12]>', 'i');
  if (!heading.test(html)) return null;
  const panorama = (html.match(/<div\b[^>]*>/gi) || []).find(tag => attr(tag,'class').split(/\s+/).includes('model-details-pano'));
  const hero = (html.match(/<picture\b[^>]*>[\s\S]*?<\/picture>/gi) || []).find(tag => attr(tag,'class').split(/\s+/).includes('ahm-vlp-hero__picture'));
  const candidates = panorama ? ['desktop','laptop','tablet','mobile'].map(size => attr(panorama,'data-'+size)) : [];
  if (hero) {
    const img = hero.match(/<img\b[^>]*>/i)?.[0] || '';
    const altIdentity = new RegExp('^'+vehicle.year+'\\s+Acura\\s+'+model+'(?:\\s|$)','i');
    if (altIdentity.test(attr(img,'alt'))) {
      for (const source of hero.match(/<source\b[^>]*>/gi) || []) candidates.push(attr(source,'srcset'));
      candidates.push(attr(img,'src'));
    }
  }
  for (const raw of candidates.filter(Boolean)) {
    let url;
    try { url = new URL(raw,ACURA_ORIGIN); } catch { continue; }
    const pathname = url.pathname.toLowerCase(), root = '/-/media/acura-certified-images/';
    const legacy = pathname.startsWith(root+'panos/'+model.toLowerCase()+'/');
    const current = pathname.startsWith(root+'mlp/'+model.toLowerCase()+'/'+vehicle.year+'/');
    // One published legacy ZDX hero lives outside the year directory. Both
    // its exact page identity and its MY/year + model filename must agree.
    const datedHero = pathname.startsWith(root+'mlp/'+model.toLowerCase()+'/hero/') &&
      new RegExp('(?:^|_)my'+String(vehicle.year).slice(-2)+'_'+model+'_hero_','i').test(pathname.split('/').at(-1));
    if (url.origin !== ACURA_ORIGIN || url.username || url.password || url.hash || url.search && url.search !== '?sc_lang=en' ||
        !/\.(?:jpe?g|png|webp)$/i.test(pathname) || !(legacy || current || datedHero)) continue;
    return sanitizeRecord({...vehicle,vin:'',url:url.href,sourceUrl:page,sourceName:'Acura Certified official model library',imageKind:'oem'});
  }
  return null;
}

export function verifiedBuildColor(payload, status, vehicle) {
  if (![200,207].includes(status) || !payload || payload.error || payload.build?.error) return null;
  const build = payload.build;
  if (!build || text(build.vin).toUpperCase() !== vehicle.vin || !sameVehicle(build,vehicle)) return null;
  if (Array.isArray(payload.missing) && payload.missing.some(item => key(typeof item === 'string' ? item : item?.field) === 'EXTERIORCOLOR')) return null;
  // The request asks for array form. Catalog colors are possible choices, not
  // this vehicle's paint, and are never read as a substitute for build data.
  if (!Array.isArray(build.exteriorColor) || build.exteriorColor.length !== 1) return null;
  const color = build.exteriorColor[0], name = text(color?.name), code = text(color?.code);
  if (!name || name.length > 100 || /^(?:unknown|not available|unavailable|none|n\/a|unspecified)$/i.test(name) || /[<>\u0000-\u001f\u007f]/.test(name + code) || code.length > 30) return null;
  return {name,code,sourceName:'Auto.dev OEM build record',sourceUrl:BUILD_SOURCE};
}

function selectedImage(record, color) {
  if (!record) return null;
  let match;
  if (color) {
    const code = key(color.code), name = paintNameKey(color.name);
    // Never use the hex colorCode as an OEM paint code or recolor a photograph.
    const candidates = record.colors.filter(item => item.matchPaint && (code && key(item.code) ? key(item.code) === code : name && paintNameKey(item.name) === name));
    const urls = [...new Set(candidates.map(item => item.url))];
    if (urls.length === 1) match = candidates[0];
  }
  const selected = match || record;
  return {url:selected.url,sourceUrl:selected.sourceUrl,sourceName:selected.sourceName,imageKind:selected.imageKind,
    match:match ? 'vin-color' : record.sharedModelYears ? 'representative-model' : 'year-make-model',...(match ? {colorName:color.name,colorCode:color.code} : {}),
    ...(selected.referenceLabel ? {referenceLabel:selected.referenceLabel} : {}),
    ...(record.sampleTrim ? {sampleTrim:record.sampleTrim} : {}),
    ...(selected.untouched === true ? {untouched:true} : {})};
}

export function createVehicleMediaService({fetcher = globalThis.fetch,manifest = oemImages,timeoutMs = 3000,now = Date.now} = {}) {
  const records = (Array.isArray(manifest) ? manifest : []).map(sanitizeRecord).filter(Boolean);
  const imageYears = new Map();
  for (const record of records) {
    if (!imageYears.has(record.url)) imageYears.set(record.url,new Set());
    imageYears.get(record.url).add(record.year);
  }
  for (const record of records) record.sharedModelYears = imageYears.get(record.url).size > 1;
  const globalImages = createGlobalVehicleImageService({fetcher,timeoutMs,now});
  let catalog = null, catalogAt = 0, inFlight = null, retryAt = 0;
  const acuraCache = new Map(), acuraFlights = new Map();
  async function getBody(url, options = {}) {
    const controller = new AbortController();
    let timer;
    const limit = new Promise((_,reject) => {timer = setTimeout(() => {controller.abort();reject(new Error('Vehicle media timeout'));},timeoutMs);});
    try {
      return await Promise.race([limit,(async () => {
        const response = await fetcher(url,{...options,signal:controller.signal,redirect:'error',cache:'no-store'});
        if (!response || ![200,207].includes(response.status)) return {status:response?.status || 503,body:null};
        const length = Number(response.headers?.get('content-length') || 0);
        if (length > MAX_PROVIDER_BYTES) {await response.body?.cancel();return {status:503,body:null};}
        const reader = response.body?.getReader();
        if (!reader) return {status:503,body:null};
        const decoder = new TextDecoder();
        let bytes = 0, raw = '';
        try {
          while (true) {
            const {done,value} = await reader.read();
            if (done) break;
            bytes += value.byteLength;
            if (bytes > MAX_PROVIDER_BYTES) {await reader.cancel();return {status:503,body:null};}
            raw += decoder.decode(value,{stream:true});
          }
          raw += decoder.decode();
        } finally {reader.releaseLock();}
        return {status:response.status,body:raw};
      })()]);
    } finally {clearTimeout(timer);}
  }
  async function getJSON(url,options) {
    const result = await getBody(url,options);
    return {...result,body:result.body == null ? null : JSON.parse(result.body)};
  }
  async function mazdaCatalog() {
    if (catalog && now() - catalogAt < MODEL_TTL) return catalog;
    if (inFlight) return inFlight;
    if (now() < retryAt) return [];
    inFlight = (async () => {
      try {
        const {status,body} = await getJSON(MAZDA_CATALOG,{headers:{Accept:'application/json'}});
        const next = status === 200 ? mazdaModelImages(body) : [];
        if (next.length) {catalog = next;catalogAt = now();return next;}
      } catch {}
      retryAt = now() + 30000;
      return [];
    })().finally(() => {inFlight = null;});
    return inFlight;
  }
  async function acuraModel(vehicle) {
    const page = acuraPage(vehicle);
    if (!page) return null;
    const cached = acuraCache.get(page);
    if (cached && cached.expiresAt > now()) return cached.record;
    if (acuraFlights.has(page)) return acuraFlights.get(page);
    const request = (async () => {
      let record = null;
      try {
        const {status,body} = await getBody(page,{headers:{Accept:'text/html'}});
        if (status === 200) record = acuraModelImage(body,vehicle);
      } catch {}
      acuraCache.delete(page);
      acuraCache.set(page,{record,expiresAt:now() + (record ? MODEL_TTL : 30000)});
      if (acuraCache.size > 40) acuraCache.delete(acuraCache.keys().next().value);
      return record;
    })().finally(() => acuraFlights.delete(page));
    acuraFlights.set(page,request);
    return request;
  }
  async function findModel(vehicle, env) {
    const known = record => ({record,catalogStatus:'ready',catalogProvider:record.sourceName});
    const useUSCatalog = !vehicle.market || marketKey(vehicle.market) === 'US';
    const supplied = useUSCatalog && records.find(record => sameVehicle(record,vehicle));
    if (supplied) return known(supplied);
    if (useUSCatalog && makeKey(vehicle.make) === 'ACURA') {
      const record = await acuraModel(vehicle);
      if (record) return known(record);
    }
    if (useUSCatalog && makeKey(vehicle.make) === 'MAZDA') {
      const record = (await mazdaCatalog()).find(record => sameVehicle(record,vehicle));
      if (record) return known(record);
    }
    const reference = referencePhoto(vehicle);
    if (reference) return known(reference);
    const result = await globalImages(vehicle,env);
    const record = result.record ? sanitizeRecord(result.record) : null;
    return {...result,record,...(result.record && !record ? {catalogStatus:'unavailable'} : {})};
  }
  async function findColor(vehicle, apiKey) {
    if (!vehicle.vin) return {color:null,colorStatus:'not-found'};
    if (typeof apiKey !== 'string' || !apiKey.trim()) return {color:null,colorStatus:'not-configured'};
    try {
      const response = await getJSON('https://api.auto.dev/build/' + encodeURIComponent(vehicle.vin) + '?array=true&ambiguity=false',
        {headers:{Accept:'application/json',Authorization:'Bearer ' + apiKey.trim()}});
      if (response.status === 404) return {color:null,colorStatus:'not-found'};
      if (![200,207].includes(response.status)) return {color:null,colorStatus:'unavailable'};
      const color = verifiedBuildColor(response.body,response.status,vehicle);
      return {color,colorStatus:color ? 'verified' : 'not-found'};
    } catch {return {color:null,colorStatus:'unavailable'};}
  }
  return async function resolveVehicleMedia(input, env = {}) {
    const vehicle = normalizeVehicleMediaInput(input);
    if (!vehicle) throw new TypeError('Invalid vehicle identity');
    const [catalog,paint] = await Promise.all([findModel(vehicle,env),findColor(vehicle,env.AUTO_DEV_API_KEY)]);
    const {record,catalogStatus,catalogProvider} = catalog;
    // Available catalog images are display choices, never proof of this
    // VIN's paint. Keep them separate from the verified build-record field.
    const colors = record ? record.colors.map(color => ({...color})) : [];
    const image = selectedImage(record,paint.color), seen = new Set([image?.url]);
    // A paint-specific image can fail independently. Keep the original model
    // image available before optional stock pictures, without duplicate URLs.
    const candidates = record ? [{url:record.url,sourceUrl:record.sourceUrl,sourceName:record.sourceName,imageKind:record.imageKind,match:'year-make-model',
      ...(record.untouched === true ? {untouched:true} : {})},...record.fallbacks] : [];
    const fallbacks = candidates.filter(candidate => {if (seen.has(candidate.url)) return false;seen.add(candidate.url);return true;}).slice(0,3);
    const native = nativeIllustration(vehicle);
    return {version:1,...vehicle,image,colors,fallbacks,...paint,catalogStatus,catalogProvider,...(native ? {nativeIllustration:native} : {})};
  };
}

const resolve = createVehicleMediaService();
export function vehicleMediaJSON(value, status = 200, headers = {}) {
  return new Response(JSON.stringify(value),{status,headers:{
    'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store, max-age=0',
    'CDN-Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff',
    'X-Robots-Tag':'noindex, nofollow','Vary':'Cookie, oai-authenticated-user-id, oai-authenticated-user-email',...headers,
  }});
}

export async function vehicleMediaResponse(request, env) {
  if (Number(request.headers.get('content-length') || 0) > 4096) return vehicleMediaJSON({error:'request-too-large'},413);
  const reader = request.body?.getReader();
  let bytes = 0, raw = '', decoder = new TextDecoder();
  if (reader) try {
    while (true) {
      const {done,value} = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 4096) {await reader.cancel();return vehicleMediaJSON({error:'request-too-large'},413);}
      raw += decoder.decode(value,{stream:true});
    }
    raw += decoder.decode();
  } finally {reader.releaseLock();}
  const params = new URLSearchParams(raw), allowed = new Set(['vin','year','make','model','trim','bodyStyle','market']);
  if ([...params.keys()].some(name => !allowed.has(name) || params.getAll(name).length !== 1)) return vehicleMediaJSON({error:'invalid-vehicle'},400);
  const vehicle = normalizeVehicleMediaInput(Object.fromEntries(params));
  if (!vehicle) return vehicleMediaJSON({error:'invalid-vehicle'},400);
  return vehicleMediaJSON(await resolve(vehicle,env));
}
