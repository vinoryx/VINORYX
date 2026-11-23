import assert from 'node:assert/strict';
import test from 'node:test';
import {createGlobalVehicleImageService, normalizeGlobalVehicleImageInput} from '../lib/global-vehicle-images.mjs';

const vehicle = {year:'2024',make:'Ford',model:'F-150'};
const env = {IMAGIN_CUSTOMER_KEY:'licensed-customer-fixture'};
const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), {status, headers:{'content-type':'application/json',...headers}});
const paint = (name, code, extra = {}) => ({mapped:{[code]:{paintDescription:name,orderable:true,available:true,...extra}},paintSwatch:{primary:{lowLight:'#abcdef'}}});
const payload = (overrides = {}) => ({paintData:{target:'car',make:'ford',modelFamily:'f-150',modelYear:'2024',
  paintCombinations:{white:paint('oxford-white','yz'),blue:paint('atlas-blue','b3')},...overrides}});
const head = (headers = {}, status = 200) => new Response(null, {status, headers:{
  'content-type':'image/jpeg','x-imaginstudio-request-found':'true','x-imaginstudio-request-resolved':'true',...headers,
}});

test('no license or a sample/secret-like key never contacts the provider', async () => {
  let calls = 0;
  const resolve = createGlobalVehicleImageService({fetcher:async () => {calls++;throw Error('unexpected');}});
  assert.deepEqual(await resolve(vehicle), {record:null,catalogStatus:'not-configured',catalogProvider:'IMAGIN.studio'});
  for (const key of ['img-test','demo','yourcustomerkey','Bearer synthetic-secret','header.payload.signature']) {
    const result = await resolve(vehicle, {IMAGIN_CUSTOMER_KEY:key});
    assert.equal(result.catalogStatus,'unavailable');
    assert.ok(!JSON.stringify(result).includes(key));
  }
  assert.equal((await resolve(vehicle,{...env,IMAGIN_IMAGE_FILE_TYPE:'https://example.com/image'})).catalogStatus,'unavailable');
  assert.equal(calls,0);
});

test('exact licensed model and per-paint HEADs yield untouched renders, with no VIN request or image download', async () => {
  const calls = [];
  const resolve = createGlobalVehicleImageService({fetcher:async (url, options) => {
    const parsed = new URL(url); calls.push({parsed,options});
    assert.equal(parsed.origin,'https://cdn.imagin.studio');
    assert.equal(options.redirect,'error'); assert.equal(options.cache,'no-store');
    assert.equal(parsed.searchParams.get('modelYear'),'2024');
    assert.equal(parsed.searchParams.get('modelFamily'),'f-150');
    assert.equal(parsed.searchParams.get('customer'),env.IMAGIN_CUSTOMER_KEY);
    assert.ok(!url.includes('1FTFW1ED1RFA00001')); assert.ok(!url.includes('Private Name'));
    assert.equal(options.headers.Authorization,undefined);
    if (parsed.pathname === '/getPaints') {
      assert.equal(options.method,'GET'); assert.equal(parsed.searchParams.get('target'),'car');
      return json(payload());
    }
    assert.equal(parsed.pathname,'/getImage'); assert.equal(options.method,'HEAD');
    assert.equal(parsed.searchParams.get('fileType'),'jpeg');
    return head({'x-imaginstudio-performed-matches':'{}'});
  }});
  const result = await resolve({...vehicle,vin:'1FTFW1ED1RFA00001',customerName:'Private Name'},env);
  assert.equal(result.catalogStatus,'ready'); assert.equal(calls.length,4);
  assert.equal(result.record.imageKind,'render'); assert.equal(result.record.untouched,true);
  assert.equal(result.record.colors.length,2); assert.equal(result.record.colors[0].colorSwatch,'#ABCDEF');
  assert.ok(!JSON.stringify(result).includes('1FTFW1ED1RFA00001'));
  assert.ok(!JSON.stringify(result).includes('Private Name'));
  for (const color of result.record.colors) {
    assert.equal(color.imageKind,'render'); assert.equal(color.untouched,true);
    assert.equal(color.match,'provider-color'); assert.equal(color.matchPaint,false);
    const url = new URL(color.url);
    assert.equal(url.searchParams.get('paintId'),color.code);
    assert.ok(url.searchParams.get('paintDescription'));
  }
});

test('model year and meaningful suffixes must match the paint payload exactly before HEADs run', async () => {
  for (const overrides of [{modelYear:'2023'},{modelYear:''},{make:'Lincoln'},{modelFamily:'F-150 L'},{modelFamily:'F-150 Hybrid'},{target:'make'}]) {
    let calls = 0;
    const resolve = createGlobalVehicleImageService({fetcher:async (_, options) => {
      calls++; assert.equal(options.method,'GET'); return json(payload(overrides));
    }});
    assert.equal((await resolve(vehicle,env)).catalogStatus,'not-found'); assert.equal(calls,1);
  }
});

test('only documented make aliases and Unicode-safe exact model identity are normalized', async () => {
  for (const [input, echoedMake, echoedModel, queryMake] of [
    [{...vehicle,make:'VW',model:'ID.4'},'Volkswagen','ID4','volkswagen'],
    [{...vehicle,make:'Chevy',model:'Silverado 1500'},'Chevrolet','Silverado 1500','chevrolet'],
    [{...vehicle,make:'Mercedes',model:'E-Class'},'Mercedes-Benz','E Class','mercedes-benz'],
    [{...vehicle,make:'Škoda',model:'Kodiaq'},'skoda','Kodiaq','skoda'],
    [{...vehicle,make:'Citroën',model:'C5 X'},'citroen','C5 X','citroen'],
    [{...vehicle,make:'比亚迪',model:'海豹'},'比亚迪','海豹','比亚迪'],
  ]) {
    assert.deepEqual(normalizeGlobalVehicleImageInput(input),input);
    const resolve = createGlobalVehicleImageService({fetcher:async (url, options) => {
      assert.equal(new URL(url).searchParams.get('make'),queryMake);
      return options.method === 'HEAD' ? head() : json(payload({make:echoedMake,modelFamily:echoedModel,paintCombinations:{}}));
    }});
    assert.equal((await resolve(input,env)).catalogStatus,'ready');
  }
  assert.equal(normalizeGlobalVehicleImageInput({...vehicle,model:'!!!'}),null);
  assert.equal(normalizeGlobalVehicleImageInput({...vehicle,year:'2024.0'}),null);
});

test('missing, false, malformed or substituted match headers never verify a render', async () => {
  for (const [headers, expected] of [
    [{'x-imaginstudio-request-found':'false'},'not-found'],
    [{'x-imaginstudio-request-resolved':'false'},'not-found'],
    [{'x-imaginstudio-request-found':''},'unavailable'],
    [{'x-imaginstudio-request-resolved':''},'unavailable'],
    [{'x-imaginstudio-performed-matches':'{"modelYear":"2023"}'},'not-found'],
    [{'x-imaginstudio-performed-matches':'{"paintId":"grey"}'},'not-found'],
    [{'x-imaginstudio-performed-matches':'not-json'},'unavailable'],
    [{'x-imaginstudio-performed-matches':'[]'},'unavailable'],
    [{'content-type':'text/html'},'unavailable'],
  ]) {
    const resolve = createGlobalVehicleImageService({fetcher:async (_, options) => options.method === 'HEAD' ? head(headers) : json(payload())});
    const result = await resolve(vehicle,env);
    assert.equal(result.catalogStatus,expected); assert.equal(result.record,null);
  }
});

test('each color requires its own HEAD; substitutions are omitted without breaking a valid model image', async () => {
  const body = payload();
  body.paintData.paintCombinations.unavailable = paint('not-rendered','xx',{available:false});
  body.paintData.paintCombinations.notOrderable = paint('custom-pink','pp',{orderable:false});
  body.paintData.paintCombinations.white.mapped['other-white-code'] = {paintDescription:'same-white',orderable:true,available:true};
  body.paintData.paintCombinations.blue.paintSwatch.primary.lowLight='url(javascript:alert(1))';
  const heads = [];
  const resolve = createGlobalVehicleImageService({fetcher:async (url, options) => {
    if (options.method !== 'HEAD') return json(body);
    const code = new URL(url).searchParams.get('paintId'); heads.push(code);
    return code === 'yz' ? head({'x-imaginstudio-performed-matches':'{"paintId":"grey"}'}) : head();
  }});
  const result = await resolve(vehicle,env);
  assert.equal(result.catalogStatus,'ready'); assert.deepEqual(heads,[null,'yz','b3']);
  assert.equal(result.record.colors.length,1); assert.equal(result.record.colors[0].code,'b3');
  assert.equal(result.record.colors[0].colorSwatch,undefined);
});

test('successful palettes are not cached or coalesced across server requests/users', async () => {
  let gets = 0, release;
  const gate = new Promise(done => {release=done;});
  const resolve = createGlobalVehicleImageService({fetcher:async (_, options) => {
    if (options.method === 'HEAD') return head();
    gets++; await gate; return json(payload());
  }});
  const one = resolve({...vehicle,vin:'1FTFW1ED1RFA00001'},env);
  const two = resolve({...vehicle,vin:'1FTFW1ED1RFA00002'},env);
  assert.equal(gets,2); release();
  const result = await Promise.all([one,two]); assert.ok(result.every(item => item.catalogStatus==='ready'));
  await resolve(vehicle,env); assert.equal(gets,3);
});

test('negative backoff is bounded in time and isolated by provider configuration and vehicle identity', async () => {
  let clock = 100, gets = 0;
  const resolve = createGlobalVehicleImageService({now:()=>clock,fetcher:async () => {gets++;return json({},404);}});
  assert.equal((await resolve(vehicle,env)).catalogStatus,'not-found');
  await resolve({...vehicle,vin:'1FTFW1ED1RFA00002'},env); assert.equal(gets,1);
  await resolve(vehicle,{IMAGIN_CUSTOMER_KEY:'another-licensed-fixture'}); assert.equal(gets,2);
  await resolve({...vehicle,year:'2025'},env); assert.equal(gets,3);
  clock += 30001; await resolve(vehicle,env); assert.equal(gets,4);
});

test('image format is explicitly allowlisted and metadata/HEAD fanout is bounded', async () => {
  const combinations = Object.fromEntries(Array.from({length:40},(_,index)=>['paint'+index,paint('paint-'+index,'p'+index)]));
  let heads = 0, simultaneous = 0, maximum = 0;
  const resolve = createGlobalVehicleImageService({fetcher:async (url, options) => {
    if (options.method !== 'HEAD') return json(payload({paintCombinations:combinations}));
    heads++; simultaneous++; maximum = Math.max(maximum,simultaneous);
    assert.equal(new URL(url).searchParams.get('fileType'),'webp');
    await Promise.resolve(); simultaneous--; return head({'content-type':'image/webp'});
  }});
  const result = await resolve(vehicle,{...env,IMAGIN_IMAGE_FILE_TYPE:'webp'});
  assert.equal(result.catalogStatus,'ready'); assert.equal(result.record.colors.length,12);
  assert.equal(heads,13); assert.ok(maximum<=4);
});

test('oversized, malformed, slow or failed metadata never exposes provider details or starts image downloads', async () => {
  for (const fetcher of [
    async()=>json(payload(),200,{'content-length':String(256*1024+1)}),
    async()=>new Response('x'.repeat(256*1024+1)),
    async()=>new Response('not-json'),
    async()=>json({},401),
    async()=>{throw Error('https://cdn.imagin.studio/?customer=private-provider-error');},
  ]) {
    const result = await createGlobalVehicleImageService({fetcher})(vehicle,env);
    assert.equal(result.catalogStatus,'unavailable'); assert.equal(result.record,null);
    assert.ok(!JSON.stringify(result).includes('private-provider-error'));
  }
  let aborted = false;
  const resolve = createGlobalVehicleImageService({timeoutMs:10,fetcher:async (_,options) => {
    options.signal.addEventListener('abort',()=>{aborted=true;});
    return new Promise(()=>{});
  }});
  const result = await resolve(vehicle,env);
  assert.equal(result.catalogStatus,'unavailable'); assert.equal(aborted,true);
});
