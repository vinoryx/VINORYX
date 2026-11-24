import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {
  createVehicleMediaService, acuraModelImage, mazdaModelImages, normalizeVehicleMediaInput,
  verifiedBuildColor, vehicleMediaJSON, vehicleMediaResponse,
} from '../lib/vehicle-media.mjs';

const VIN = '1FTFW1ED1RFA00001';
const OTHER_VIN = '1FTFW1ED1RFA00002';
const vehicle = {vin:VIN,year:'2024',make:'Ford',model:'F-150'};
const mazda = {vin:'7MMVABDM1RN100001',year:'2024',make:'Mazda',model:'CX-50'};
const modelImage = {
  year:'2024',make:'Ford',model:'F-150',url:'https://www.ford.com/model.png',
  sourceUrl:'https://www.ford.com/trucks/f150/',sourceName:'Ford',
  colors:[{name:'Oxford White',code:'YZ',url:'https://www.ford.com/white.png'}],
};
const build = (overrides = {}) => ({build:{...vehicle,year:2024,exteriorColor:[{name:'Oxford White',code:'YZ',colorCode:'#FFFFFF'}],...overrides}});
const json = (body,status = 200) => new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json'}});
const catalog = () => ({header:{status:'success'},body:{vehicles:[{vehicleSpecialOffers:[
  {modelYear:'2025',modelName:'MAZDA CX-50',modelImage:{url:'https://www.mazdausa.com/siteassets/vehicles/2025/profile.png'}},
  {modelYear:'2024',modelName:'MAZDA CX-50',modelImage:{url:'https://www.mazdausa.com/siteassets/vehicles/2024/profile.png'},
    specialOffersWithVehicles:[{image:{alt:'2023 Mazda CX-50',url:'https://www.mazdausa.com/siteassets/vehicles/2024/three-quarter.png'},price:12345}]},
  {modelYear:'2024',modelName:'MAZDA CX-5',modelImage:{url:'https://www.mazdausa.com/siteassets/vehicles/2024/cx5.png'}},
]}]}});

test('vehicle input permits YMM fallback without a VIN and rejects malformed identities',()=>{
  assert.deepEqual(normalizeVehicleMediaInput({...vehicle,vin:' 1ft-fw1ed1rfa00001 '}),vehicle);
  assert.deepEqual(normalizeVehicleMediaInput({...vehicle,vin:''}),{...vehicle,vin:''});
  for (const invalid of [
    {...vehicle,vin:'1FTFW1ED1RFA0000I'},{...vehicle,vin:'bad'},
    {...vehicle,year:'2024.0'},{...vehicle,year:'2100'},
    {...vehicle,make:'<script>'},{...vehicle,make:''},{...vehicle,model:''},
    {...vehicle,model:'x'.repeat(81)},{...vehicle,model:'\u0000'},
  ]) assert.equal(normalizeVehicleMediaInput(invalid),null);
  assert.deepEqual(normalizeVehicleMediaInput({year:'2026',make:'比亚迪',model:'海豹'}),{vin:'',year:'2026',make:'比亚迪',model:'海豹'});
});

test('global fallback reports an unconfigured license without inventing coverage or making a request',async()=>{
  let calls=0;
  const resolve=createVehicleMediaService({manifest:[],fetcher:async()=>{calls++;throw Error('unexpected');}});
  const result=await resolve({...vehicle,vin:''});
  assert.equal(result.image,null);assert.deepEqual(result.colors,[]);assert.equal(calls,0);
  assert.equal(result.catalogStatus,'not-configured');assert.equal(result.catalogProvider,'IMAGIN.studio');
});

test('known manufacturer images take precedence over an optional licensed global provider',async()=>{
  let calls=0;
  const resolve=createVehicleMediaService({manifest:[modelImage],fetcher:async()=>{calls++;throw Error('unexpected');}});
  const result=await resolve(vehicle,{IMAGIN_CUSTOMER_KEY:'licensed-customer-fixture'});
  assert.equal(calls,0);assert.equal(result.image.url,modelImage.url);
  assert.equal(result.catalogStatus,'ready');assert.equal(result.catalogProvider,'Ford');
});

test('licensed global renders retain their source, untouched flag and color choices without claiming VIN paint',async()=>{
  const calls=[];
  const resolve=createVehicleMediaService({manifest:[],fetcher:async(url,options)=>{
    calls.push({url,options});
    if(url.startsWith('https://api.auto.dev/build/'))return json(build());
    assert.equal(new URL(url).origin,'https://cdn.imagin.studio');
    if(options.method==='HEAD')return new Response(null,{headers:{'content-type':'image/jpeg',
      'x-imaginstudio-request-found':'true','x-imaginstudio-request-resolved':'true'}});
    assert.equal(new URL(url).pathname,'/getPaints');
    return json({paintData:{target:'car',make:'ford',modelFamily:'f-150',modelYear:'2024',paintCombinations:{white:{
      mapped:{YZ:{paintDescription:'Oxford White',orderable:true,available:true}},
      paintSwatch:{primary:{lowLight:'#ffffff'}},
    }}}});
  }});
  const result=await resolve(vehicle,{IMAGIN_CUSTOMER_KEY:'licensed-customer-fixture',AUTO_DEV_API_KEY:'synthetic-secret'});
  assert.equal(result.catalogStatus,'ready');assert.equal(result.catalogProvider,'IMAGIN.studio');
  assert.equal(result.image.imageKind,'render');assert.equal(result.image.untouched,true);
  assert.equal(result.colorStatus,'verified');assert.equal(result.color.name,'Oxford White');
  assert.equal(result.image.match,'year-make-model','a provider render is not a photo of this VIN');
  assert.equal(result.image.colorName,undefined);assert.equal(result.colors.length,1);
  assert.equal(result.colors[0].imageKind,'render');assert.equal(result.colors[0].untouched,true);
  assert.equal(result.colors[0].match,'provider-color');assert.equal(result.colors[0].matchPaint,false);
  assert.equal(result.colors[0].colorSwatch,'#FFFFFF');
  assert.ok(!result.image.sourceUrl.includes('customer='));
  assert.ok(calls.filter(call=>call.url.includes('/getImage')).every(call=>call.options.method==='HEAD'));
});

test('render sanitization never defaults to OEM or upgrades provider paint choices into VIN evidence',async()=>{
  const record={...modelImage,imageKind:'render',untouched:true,colors:[{...modelImage.colors[0],imageKind:'render',matchPaint:true,
    untouched:true,match:'provider-color',colorSwatch:'#abcdef'}],fallbacks:[{url:'https://example.com/render.jpg',
      sourceUrl:modelImage.sourceUrl,sourceName:'Render provider',imageKind:'render',untouched:true}]};
  const resolve=createVehicleMediaService({manifest:[record],fetcher:async()=>json(build())});
  const result=await resolve(vehicle,{AUTO_DEV_API_KEY:'synthetic-secret'});
  assert.equal(result.image.imageKind,'render');assert.equal(result.image.untouched,true);assert.equal(result.image.match,'year-make-model');
  assert.equal(result.colors[0].matchPaint,false);assert.equal(result.colors[0].colorSwatch,'#ABCDEF');
  assert.equal(result.fallbacks[0].imageKind,'render');assert.equal(result.fallbacks[0].untouched,true);
});

test('Mazda catalog uses exact structured year/model and official three-quarter images',()=>{
  const rows = mazdaModelImages(catalog());
  const current = rows.find(row=>row.year==='2024'&&row.model==='CX-50');
  assert.equal(rows.length,3);
  assert.equal(current.url,'https://www.mazdausa.com/siteassets/vehicles/2024/three-quarter.png');
  assert.deepEqual(current.colors,[]);
  assert.equal(current.sourceName,'Mazda USA');
  assert.ok(!JSON.stringify(rows).includes('12345'));
  const malformed = catalog();
  malformed.body.vehicles[0].vehicleSpecialOffers[1].specialOffersWithVehicles[0].image.url='https://evil.example/siteassets/vehicles/car.png';
  assert.match(mazdaModelImages(malformed)[1].url,/profile\.png$/);
  malformed.body.vehicles[0].vehicleSpecialOffers[1].modelImage.url='javascript:alert(1)';
  assert.equal(mazdaModelImages(malformed).length,2);
  assert.deepEqual(mazdaModelImages({header:{status:'error'},body:catalog().body}),[]);
});

test('no provider key uses model fallback without any VIN request',async()=>{
  let calls=0;
  const resolve=createVehicleMediaService({manifest:[modelImage],fetcher:async()=>{calls++;throw Error('unexpected network');}});
  const result=await resolve(vehicle);
  assert.equal(calls,0);
  assert.equal(result.colorStatus,'not-configured');
  assert.equal(result.color,null);
  assert.deepEqual(result.image,{url:modelImage.url,sourceUrl:modelImage.sourceUrl,sourceName:'Ford',imageKind:'oem',match:'year-make-model'});
  assert.deepEqual({vin:result.vin,year:result.year,make:result.make,model:result.model},vehicle);
  const missingVIN=await resolve({...vehicle,vin:''},{AUTO_DEV_API_KEY:'synthetic-secret'});
  assert.equal(calls,0);
  assert.equal(missingVIN.colorStatus,'not-found');
  assert.equal(missingVIN.image.match,'year-make-model');
});

test('the 2020 TLX loads the original manufacturer picture and retains eight display colors without a VIN provider',async()=>{
  let calls=0;
  const resolve=createVehicleMediaService({fetcher:async()=>{calls++;throw Error('No external lookup expected');}});
  const input={vin:'19UUB3F69LA999999',year:'2020',make:'Acura',model:'TLX'};
  const result=await resolve(input);
  assert.equal(calls,0);
  assert.equal(result.image.url,'/vehicle-images/acura/2020-tlx/manufacturer-model.jpg');
  assert.equal(result.image.imageKind,'oem');
  assert.equal(result.image.sourceUrl,'https://www.acuracertified.com/model-library/vehicle-models/tlx/2020');
  assert.equal(result.image.match,'year-make-model');
  assert.equal(result.colorStatus,'not-configured');
  assert.equal(result.color,null,'available paint choices are not a VIN paint record');
  assert.equal(result.colors.length,8);
  assert.equal(new Set(result.colors.map(color=>color.code)).size,8);
  const black=result.colors.find(color=>color.name==='Black');
  assert.equal(black.code,'','a generic black stock photograph does not establish an OEM paint code');
  assert.equal(black.matchPaint,false);
  assert.equal(black.url,'/vehicle-images/acura/2020-tlx/front-three-quarter-black.png');
  assert.match(black.sourceName,/Carvana stock model photo/);
  for(const image of result.colors){
    assert.equal(new URL(image.sourceUrl).hostname,image.url===black.url ? 'vexstockimages.fastly.carvana.io' : 'www.acuraofocean.com');
    const bytes=readFileSync(new URL('../public'+image.url,import.meta.url));
    assert.deepEqual([...bytes.subarray(0,8)],[137,80,78,71,13,10,26,10],'the deployed local file is a real PNG');
  }
  assert.equal(result.fallbacks[0].url,black.url);
  assert.equal(result.fallbacks[0].imageKind,'model');
  const source=JSON.parse(readFileSync(new URL('../public/vehicle-images/acura/2020-tlx/sources.json',import.meta.url),'utf8')).manufacturerFallback;
  const original=readFileSync(new URL('../public'+result.image.url,import.meta.url));
  assert.deepEqual([...original.subarray(0,3)],[255,216,255]);
  assert.equal(createHash('sha256').update(original).digest('hex'),source.sha256,'local photo preserves exact manufacturer bytes');
  for(const model of ['TLX Technology Package','Acura TLX SH-AWD (A-Spec)','TLX 3.5L']){
    const matched=await resolve({...input,vin:'',model});
    assert.equal(matched.image.url,result.image.url);
    assert.equal(matched.model,model,'the canonical purchased vehicle field is not rewritten');
  }
  assert.equal((await resolve({...input,year:'2021'})).image,null,'a redesign year cannot receive the older model');
  assert.equal((await resolve({...input,model:'TLXsomething'})).image,null);
});

test('the angled stock image keeps its original bytes and cannot claim a verified factory paint match',async()=>{
  const source=JSON.parse(readFileSync(new URL('../public/vehicle-images/acura/2020-tlx/sources.json',import.meta.url),'utf8')).angledModelPhoto;
  const bytes=readFileSync(new URL('../public'+source.url,import.meta.url));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),source.sha256);
  assert.equal(bytes.length,source.bytes);
  assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],source.dimensions);
  const input={vin:'19UUB3F69LA999999',year:'2020',make:'Acura',model:'TLX'};
  for(const color of [{name:'Majestic Black Pearl',code:'NH-893P'},{name:'Black',code:''}]){
    const resolve=createVehicleMediaService({fetcher:async()=>json({build:{...input,exteriorColor:[color]}})});
    const result=await resolve(input,{AUTO_DEV_API_KEY:'synthetic-secret'});
    assert.equal(result.colorStatus,'verified','build evidence remains separate from the display image');
    assert.equal(result.image.url,'/vehicle-images/acura/2020-tlx/manufacturer-model.jpg');
    assert.equal(result.image.match,'year-make-model','a generic stock color cannot become a verified paint image');
    assert.equal(result.image.colorName,undefined);
    assert.equal(result.image.imageKind,'oem');
  }
});

test('a matched TLX dealer color retains its own source rather than inheriting the stock default source',async()=>{
  const input={vin:'19UUB3F69LA999999',year:'2020',make:'Acura',model:'TLX'};
  const resolve=createVehicleMediaService({fetcher:async()=>json({build:{...input,exteriorColor:[{name:'Modern Steel Metallic',code:'NH-797M'}]}})});
  const result=await resolve(input,{AUTO_DEV_API_KEY:'synthetic-secret'});
  assert.equal(result.image.match,'vin-color');
  assert.equal(result.image.url,'/vehicle-images/acura/2020-tlx/modern-steel-metallic.png');
  assert.equal(result.image.sourceUrl,'https://www.acuraofocean.com/acura-models/2020-acura-tlx/');
  assert.equal(result.image.imageKind,'model');
  assert.equal(result.fallbacks[0].imageKind,'oem');
});

test('local image paths are bounded while evidence URLs still require HTTPS',async()=>{
  const good='/vehicle-images/acura/2020-tlx/modern-steel-metallic.png';
  const invalid=['/app/vehicle-media','//evil.example/car.png','/vehicle-images/acura/../car.png','/vehicle-images/acura/2020-tlx/%2e%2e.png','/vehicle-images/acura/2020-tlx/car.svg','/vehicle-images/acura/2020-tlx/car.png?url=evil'];
  for(const url of invalid){
    const resolve=createVehicleMediaService({manifest:[{...modelImage,url}]});
    assert.equal((await resolve(vehicle)).image,null,url);
  }
  const invalidEvidence=createVehicleMediaService({manifest:[{...modelImage,url:good,sourceUrl:good}]});
  assert.equal((await invalidEvidence(vehicle)).image,null);
  const valid=createVehicleMediaService({manifest:[{...modelImage,url:good,colors:[...modelImage.colors,...invalid.map(url=>({url,name:'Invalid'}))],fallbacks:[
    {url:good,sourceUrl:modelImage.sourceUrl,sourceName:'Ford'},
    {url:'/app/private',sourceUrl:modelImage.sourceUrl,sourceName:'Ford'},
  ]}]});
  const result=await valid(vehicle);
  assert.equal(result.image.url,good);assert.equal(result.colors.length,1);assert.equal(result.fallbacks.length,0,'duplicate primary URL is not retried as a fallback');
});

const acuraVehicle={vin:'',year:'2021',make:'Acura',model:'TLX'};
const acuraPage='https://www.acuracertified.com/model-library/vehicle-models/tlx/2021';
const acuraImage='https://www.acuracertified.com/-/media/acura-certified-images/panos/tlx/1900/2021-tlx.jpg';
const acuraHTML=()=>`<link rel="canonical" href="${acuraPage}"><h2 class="hl-3">Pre-Owned 2021 Acura TLX</h2><div class="model-details-pano breakpoint-image" data-desktop="${acuraImage}"></div>`;

test('live Acura lookup requires manufacturer canonical identity and the exact model panorama',()=>{
  const record=acuraModelImage(acuraHTML(),acuraVehicle);
  assert.equal(record.url,acuraImage);
  assert.equal(record.sourceUrl,acuraPage);
  assert.equal(record.imageKind,'oem');
  assert.deepEqual(record.colors,[],'a default image cannot infer paint');
  for(const html of [
    acuraHTML().replace('Pre-Owned 2021','Pre-Owned 2022'),
    acuraHTML().replace('href="'+acuraPage+'"','href="https://www.acuracertified.com/model-library/vehicle-models/tlx/2022"'),
    acuraHTML().replace(acuraImage,'https://example.com/car.jpg'),
    acuraHTML().replace('/panos/tlx/','/panos/ilx/'),
    acuraHTML().replace('model-details-pano','navigation-logo'),
    acuraHTML().replace(acuraImage,acuraImage+'?redirect=other'),
  ]) assert.equal(acuraModelImage(html,acuraVehicle),null);
  assert.equal(acuraModelImage(acuraHTML(),{...acuraVehicle,make:'Honda'}),null);
  assert.equal(acuraModelImage(acuraHTML(),{...acuraVehicle,model:'TLXsomething'}),null);
});

test('Acura manufacturer lookup coalesces and caches model-only requests without sending a VIN',async()=>{
  let release, calls=0, clock=1000;
  const resolve=createVehicleMediaService({manifest:[],now:()=>clock,fetcher:async(url,options)=>{
    calls++; assert.equal(url,acuraPage);assert.equal(options.redirect,'error');
    assert.equal(options.headers.Accept,'text/html');
    await new Promise(done=>{release=done;});
    return new Response(acuraHTML());
  }});
  const one=resolve({...acuraVehicle,vin:'19UUB3F69MA999999'});
  const two=resolve({...acuraVehicle,vin:'19UUB3F69MA999998'});
  assert.equal(calls,1); release();
  const results=await Promise.all([one,two]);
  assert.ok(results.every(result=>result.image.url===acuraImage&&result.color===null));
  assert.notEqual(results[0].vin,results[1].vin,'a public model cache does not cache a prior deal identity');
  await resolve(acuraVehicle); assert.equal(calls,1);
  clock+=60*60*1000+1;
  const next=resolve(acuraVehicle);assert.equal(calls,2);release();await next;
});

test('missing or wrong-year Acura pages back off without selecting another model year',async()=>{
  let calls=0,clock=1000;
  const resolve=createVehicleMediaService({manifest:[],now:()=>clock,fetcher:async()=>{
    calls++; return new Response(acuraHTML().replace('Pre-Owned 2021','Pre-Owned 2022'));
  }});
  assert.equal((await resolve(acuraVehicle)).image,null);
  assert.equal((await resolve(acuraVehicle)).image,null);assert.equal(calls,1);
  clock+=30001;
  assert.equal((await resolve(acuraVehicle)).image,null);assert.equal(calls,2);
});

test('2022 Grand Cherokee L preserves its red default and offers cached three-row fallbacks',async()=>{
  let calls=0;
  const resolve=createVehicleMediaService({fetcher:async()=>{calls++;throw Error('No external lookup expected');}});
  const input={vin:'',year:'2022',make:'Jeep',model:'Grand Cherokee L'};
  const result=await resolve(input);
  assert.equal(calls,0);
  const originalRed=result.colors.find(color=>color.code==='PRV');
  assert.equal(result.image.url,originalRed.url,'the approved red opening is not replaced by a white-background JPEG');
  assert.equal(new URL(result.image.url).hostname,'www.jeep.com');
  assert.equal(new URL(result.image.url).searchParams.get('bkgnd'),'transparent');
  assert.equal(result.image.match,'year-make-model');
  assert.match(result.image.sourceName,/illustration.*trim may vary/);
  assert.equal(result.color,null,'a model illustration is not evidence of the purchased vehicle paint');
  assert.equal(result.colorStatus,'not-found');
  assert.equal(result.colors.length,3);
  for(const name of ['Velvet Red Pearl-Coat','Bright White Clear-Coat']){
    const color=result.colors.find(color=>color.name===name);
    assert.ok(color,'the existing manufacturer color choice remains available');
    assert.equal(new URL(color.url).hostname,'www.jeep.com');
  }
  assert.equal(result.colors.find(color=>color.code==='PXJ').url,'/vehicle-images/jeep/2022-grand-cherokee-l/diamond-black-crystal-pearl.jpg');
  assert.deepEqual(result.fallbacks.map(image=>image.url),[
    '/vehicle-images/jeep/2022-grand-cherokee-l/diamond-black-crystal-pearl.jpg',
    '/vehicle-images/jeep/2022-grand-cherokee-l/limited-model.jpg',
  ]);
  assert.ok(result.fallbacks.every(image=>image.match==='year-make-model'));
  assert.match(result.fallbacks[0].sourceName,/trim may vary/);
  assert.match(result.fallbacks[1].sourceName,/color and options may vary/);
  const source=JSON.parse(readFileSync(new URL('../public/vehicle-images/jeep/2022-grand-cherokee-l/sources.json',import.meta.url),'utf8'));
  assert.equal(source.images.length,2);
  for(const asset of source.images){
    const bytes=readFileSync(new URL('../public'+asset.url,import.meta.url));
    assert.deepEqual([...bytes.subarray(0,3)],[255,216,255],'both cached files are original JPEGs');
    assert.equal(createHash('sha256').update(bytes).digest('hex'),asset.sha256,'bundled bytes match their recorded source');
    assert.deepEqual(asset.dimensions,[1170,400]);
    assert.equal(asset.bodyStyle,'3-row Grand Cherokee L');
    assert.equal(asset.sourcePage,result.image.sourceUrl);
  }
  assert.equal((await resolve({...input,model:'Grand Cherokee'})).image,null,'the two-row model must not receive the L illustration');
  assert.equal((await resolve({...input,year:'2021'})).image,null,'a different year must not silently receive the 2022 catalog');
  assert.equal(calls,0);
});

test('Jeep black paint matches a verified build while unsupported paint keeps the available model image',async()=>{
  const input={vin:'1C4RJKBG0N8999999',year:'2022',make:'Jeep',model:'Grand Cherokee L'};
  const forPaint=color=>createVehicleMediaService({fetcher:async()=>json({build:{...input,exteriorColor:[color]}})});
  const black=await forPaint({name:'Diamond Black Crystal Pearlcoat',code:'PXJ'})(input,{AUTO_DEV_API_KEY:'synthetic-secret'});
  assert.equal(black.colorStatus,'verified');
  assert.equal(black.image.match,'vin-color');
  assert.equal(black.image.url,'/vehicle-images/jeep/2022-grand-cherokee-l/diamond-black-crystal-pearl.jpg');
  assert.match(black.image.sourceName,/trim may vary/,'a paint match still does not establish exact equipment');
  const unmatched=await forPaint({name:'Hydro Blue Pearlcoat',code:'PBJ'})(input,{AUTO_DEV_API_KEY:'synthetic-secret'});
  assert.equal(unmatched.colorStatus,'verified');
  assert.equal(unmatched.color.name,'Hydro Blue Pearlcoat');
  assert.equal(unmatched.image.url,unmatched.colors.find(color=>color.code==='PRV').url,'unavailable paint imagery keeps the approved red model image');
  assert.equal(unmatched.fallbacks[0].url,black.image.url,'cached black remains available if the original image cannot load');
  assert.equal(unmatched.image.match,'year-make-model');
  assert.equal(unmatched.image.colorName,undefined);
});

test('verified VIN paint selects only an explicitly matching OEM image variant',async()=>{
  const requests=[];
  const resolve=createVehicleMediaService({manifest:[modelImage],fetcher:async(url,options)=>{requests.push({url,options});return json(build());}});
  const result=await resolve(vehicle,{AUTO_DEV_API_KEY:' synthetic-secret '});
  assert.equal(result.colorStatus,'verified');
  assert.equal(result.color.name,'Oxford White');
  assert.equal(result.color.code,'YZ');
  assert.equal(result.image.match,'vin-color');
  assert.equal(result.image.url,'https://www.ford.com/white.png');
  assert.equal(result.image.colorCode,'YZ');
  assert.equal(result.image.colorName,'Oxford White');
  assert.equal(requests[0].url,'https://api.auto.dev/build/'+VIN+'?array=true&ambiguity=false');
  assert.equal(requests[0].options.headers.Authorization,'Bearer synthetic-secret');
  assert.equal(requests[0].options.redirect,'error');
  assert.ok(requests[0].options.signal instanceof AbortSignal);
  assert.ok(!JSON.stringify(result).includes('synthetic-secret'));
});

test('verified paint without a matching photograph keeps honest year/make/model fallback',async()=>{
  const resolve=createVehicleMediaService({manifest:[modelImage],fetcher:async()=>json(build({exteriorColor:[{name:'Agate Black',code:'UM',colorCode:'#FFFFFF'}]}))});
  const result=await resolve(vehicle,{AUTO_DEV_API_KEY:'synthetic-secret'});
  assert.equal(result.colorStatus,'verified');
  assert.equal(result.color.code,'UM');
  assert.equal(result.image.url,modelImage.url);
  assert.equal(result.image.match,'year-make-model');
  assert.equal(result.image.colorName,undefined);
});

test('ambiguous paint images and conflicting OEM codes cannot claim a color match',async()=>{
  const conflict={...modelImage,colors:[
    {name:'Oxford White',code:'YZ',url:'https://www.ford.com/white.png'},
    {name:'Oxford White',code:'YZ',url:'https://www.ford.com/another-white.png'},
  ]};
  for(const record of [conflict,{...modelImage,colors:[{name:'Oxford White',code:'WRONG',url:'https://www.ford.com/wrong.png'}]}]){
    const resolve=createVehicleMediaService({manifest:[record],fetcher:async()=>json(build())});
    const result=await resolve(vehicle,{AUTO_DEV_API_KEY:'synthetic-secret'});
    assert.equal(result.colorStatus,'verified');
    assert.equal(result.image.match,'year-make-model');
    assert.equal(result.image.url,modelImage.url);
  }
});

test('paint name matching tolerates finish suffix spelling without dropping hue qualifiers',async()=>{
  const record={...modelImage,colors:[{name:'Oxford White',code:'',url:'https://www.ford.com/white.png'}]};
  const resolve=createVehicleMediaService({manifest:[record],fetcher:async()=>json(build({exteriorColor:[{name:'Oxford White Clear-coat Exterior Paint',code:'YZ'}]}))});
  assert.equal((await resolve(vehicle,{AUTO_DEV_API_KEY:'synthetic-secret'})).image.match,'vin-color');
  const distinct=createVehicleMediaService({manifest:[record],fetcher:async()=>json(build({exteriorColor:[{name:'Oxford White Metallic Clearcoat',code:'YZ'}]}))});
  assert.equal((await distinct(vehicle,{AUTO_DEV_API_KEY:'synthetic-secret'})).image.match,'year-make-model');
});

test('build paint requires exact VIN and matching year, make and model',()=>{
  const good=verifiedBuildColor(build(),200,vehicle);
  assert.equal(good.code,'YZ');
  assert.equal(verifiedBuildColor(build({vin:OTHER_VIN}),200,vehicle),null);
  assert.equal(verifiedBuildColor(build({vin:VIN.slice(0,-1)}),200,vehicle),null);
  for(const mismatch of [{year:2023},{make:'Chevrolet'},{model:'F-250'}])assert.equal(verifiedBuildColor(build(mismatch),200,vehicle),null);
  assert.ok(verifiedBuildColor(build({model:'Ford F 150'}),200,vehicle));
  assert.ok(verifiedBuildColor(build(),207,vehicle));
});

test('partial/error/catalog/ambiguous colors never masquerade as actual paint',()=>{
  const invalid=[
    [{...build(),missing:[{field:'exteriorColor',reason:'unavailable'}]},207],
    [{...build(),missing:['exteriorColor']},207],
    [{...build(),error:'no build'},200],
    [build({error:'not found'}),200],
    [build(),404],
    [{build:{error:'No build data available',vin:VIN}},404],
    [build({exteriorColor:[]}),200],
    [build({exteriorColor:{name:'Oxford White',code:'YZ'}}),200],
    [build({exteriorColor:[{name:'White'},{name:'Black'}]}),200],
    [build({exteriorColor:[{name:'Unknown'}]}),200],
    [{build:{...vehicle},catalog:{exteriorColors:[{name:'Oxford White',code:'YZ'}]}},200],
  ];
  for(const [payload,status] of invalid)assert.equal(verifiedBuildColor(payload,status,vehicle),null);
});

test('Mazda model fallback uses shared public catalog without inventing VIN paint',async()=>{
  const requests=[];
  const resolve=createVehicleMediaService({manifest:[],fetcher:async(url,options)=>{requests.push({url,options});return json(catalog());}});
  const result=await resolve(mazda);
  assert.equal(requests.length,1);
  assert.equal(requests[0].url,'https://www.mazdausa.com/api/incentives/v3/76544?blockid=824742');
  assert.equal(requests[0].options.headers.Authorization,undefined);
  assert.equal(result.image.match,'year-make-model');
  assert.equal(result.image.url,'https://www.mazdausa.com/siteassets/vehicles/2024/three-quarter.png');
  assert.equal(result.color,null);
  assert.equal(result.colorStatus,'not-configured');
  assert.equal((await resolve({...mazda,year:'2022'})).image,null);
  assert.equal(requests.length,1);
});

test('public catalog and VIN paint start in parallel while catalog requests are single-flight',async()=>{
  const starts=[],releases=[];
  const resolve=createVehicleMediaService({manifest:[],fetcher:(url)=>{
    starts.push(url);
    return new Promise(done=>releases.push(()=>done(json(url.includes('api.auto.dev')?build({...mazda,year:2024}):catalog()))));
  }});
  const first=resolve(mazda,{AUTO_DEV_API_KEY:'synthetic-secret'});
  const second=resolve({...mazda,vin:''});
  assert.equal(starts.length,2);
  assert.equal(starts.filter(url=>url.includes('mazdausa.com')).length,1);
  releases.forEach(release=>release());
  const [a,b]=await Promise.all([first,second]);
  assert.equal(a.colorStatus,'verified');
  assert.equal(a.image.match,'year-make-model');
  assert.equal(b.image.url,a.image.url);
});

test('only public model catalog is cached hourly; VIN build results are not cached',async()=>{
  let time=10000,modelCalls=0,buildCalls=0;
  const resolve=createVehicleMediaService({manifest:[],now:()=>time,fetcher:async url=>{
    if(url.includes('mazdausa.com')){modelCalls++;return json(catalog());}
    buildCalls++;return json(build({...mazda,year:2024}));
  }});
  for(let i=0;i<2;i++)await resolve(mazda,{AUTO_DEV_API_KEY:'synthetic-secret'});
  assert.equal(modelCalls,1);
  assert.equal(buildCalls,2);
  time+=3600001;
  await resolve({...mazda,vin:''});
  assert.equal(modelCalls,2);
  assert.equal(buildCalls,2);
});

test('failed model fetch is briefly throttled and bad provider responses degrade to fallback',async()=>{
  let time=10000,calls=0;
  const missing=createVehicleMediaService({manifest:[],now:()=>time,fetcher:async()=>{calls++;return json({},503);}});
  assert.equal((await missing(mazda)).image,null);
  assert.equal((await missing(mazda)).image,null);
  assert.equal(calls,1);
  time+=30001;
  await missing(mazda);
  assert.equal(calls,2);
  for(const status of [401,402,500]){
    const resolve=createVehicleMediaService({manifest:[modelImage],fetcher:async()=>json({},status)});
    const result=await resolve(vehicle,{AUTO_DEV_API_KEY:'synthetic-secret'});
    assert.equal(result.colorStatus,'unavailable');
    assert.equal(result.image.url,modelImage.url);
  }
  const notFound=createVehicleMediaService({manifest:[modelImage],fetcher:async()=>json(build(),404)});
  assert.equal((await notFound(vehicle,{AUTO_DEV_API_KEY:'synthetic-secret'})).colorStatus,'not-found');
});

test('timeout and malformed JSON retain model fallback and terminate the build request',async()=>{
  let signal;
  const resolve=createVehicleMediaService({manifest:[modelImage],timeoutMs:12,fetcher:async(_url,options)=>{signal=options.signal;return new Promise(()=>{});}});
  const result=await resolve(vehicle,{AUTO_DEV_API_KEY:'synthetic-secret'});
  assert.equal(signal.aborted,true);
  assert.equal(result.colorStatus,'unavailable');
  assert.equal(result.image.url,modelImage.url);
  const malformed=createVehicleMediaService({manifest:[modelImage],fetcher:async()=>new Response('{',{status:200})});
  assert.equal((await malformed(vehicle,{AUTO_DEV_API_KEY:'synthetic-secret'})).colorStatus,'unavailable');
  const excessive=createVehicleMediaService({manifest:[modelImage],fetcher:async()=>new Response('{}',{status:200,headers:{'content-length':String(3*1024*1024)}})});
  assert.equal((await excessive(vehicle,{AUTO_DEV_API_KEY:'synthetic-secret'})).colorStatus,'unavailable');
  const unadvertised=createVehicleMediaService({manifest:[modelImage],fetcher:async()=>new Response(' '.repeat(2*1024*1024+1))});
  assert.equal((await unadvertised(vehicle,{AUTO_DEV_API_KEY:'synthetic-secret'})).colorStatus,'unavailable');
});

test('only approved provider URLs are fetched and unknown models return no fabricated image',async()=>{
  let calls=0;
  const resolve=createVehicleMediaService({manifest:[{...modelImage,url:'http://insecure.example/image.png'}],fetcher:async()=>{calls++;throw Error('unexpected');}});
  const result=await resolve(vehicle);
  assert.equal(result.image,null);
  assert.equal(calls,0);
  await assert.rejects(()=>resolve({...vehicle,vin:'https://evil.example/path'}),/Invalid vehicle identity/);
  assert.equal(calls,0);
});

test('JSON responses and errors are private, uncached and use a non-renderable content type',()=>{
  const response=vehicleMediaJSON({version:1});
  assert.match(response.headers.get('content-type'),/^application\/json/);
  assert.equal(response.headers.get('cache-control'),'private, no-store, max-age=0');
  assert.equal(response.headers.get('cdn-cache-control'),'no-store');
  assert.equal(response.headers.get('x-content-type-options'),'nosniff');
  assert.match(response.headers.get('vary'),/oai-authenticated-user-id/);
});

test('request parser rejects extra fields, duplicates and oversized bodies before any lookup',async()=>{
  const request=body=>new Request('https://vinoryx.example.test/app/vehicle-media',{method:'POST',body});
  for(const body of [
    'vin='+VIN+'&year=2024&make=Ford&model=F-150&url=https%3A%2F%2Fevil.example',
    'vin='+VIN+'&year=2024&make=Ford&model=F-150&year=2025',
    'vin=BAD&year=2024&make=Ford&model=F-150',
    'vin='+VIN+'&year=2024&model=F-150',
  ])assert.equal((await vehicleMediaResponse(request(body),{})).status,400);
  assert.equal((await vehicleMediaResponse(request('x'.repeat(4097)),{})).status,413);
  const oversize=request('');oversize.headers.set('content-length','4097');
  assert.equal((await vehicleMediaResponse(oversize,{})).status,413);
});

test('bundled reference photographs retain maker, photographed variant and rights without a provider or VIN paint', async () => {
  const rows = JSON.parse(readFileSync(new URL('../lib/reference-vehicle-photos.json',import.meta.url)));
  const credits = readFileSync(new URL('../public/vehicle-images/reference-credits.html',import.meta.url),'utf8');
  const resolve = createVehicleMediaService({fetcher:async()=>{throw Error('reference images must be local');}});
  for (const row of rows) {
    const result = await resolve({...row,vin:''});
    assert.equal(result.image.url,row.url);
    assert.equal(result.image.sourceUrl,row.sourceUrl);
    assert.equal(result.image.imageKind,'model');
    assert.equal(result.image.match,'year-make-model');
    assert.ok(result.image.referenceLabel.startsWith(row.market+' '));
    assert.equal(result.image.untouched,true);
    assert.equal(result.color,null);
    assert.ok(credits.includes(row.creator) && credits.includes(row.sourceUrl));
    assert.equal(readFileSync(new URL('../public'+row.url,import.meta.url)).toString('ascii',8,12),'WEBP');
  }
});

test('a known body, trim or market conflict suppresses the reference, with no adjacent-year or foreign-market guessing', async () => {
  const resolve = createVehicleMediaService({fetcher:async()=>{throw Error('unexpected');}});
  const holden={year:2017,make:'Holden',model:'Commodore',market:'Australia',trim:'SV6',bodyStyle:'Saloon'};
  assert.equal((await resolve(holden)).image.referenceLabel,'AU SV6 sedan');
  for (const edit of [{trim:'SS V'},{bodyStyle:'wagon'},{market:'GB'},{year:2018},{model:'Commodore Ute'}]) {
    assert.equal((await resolve({...holden,...edit})).image,null);
  }
  assert.equal((await resolve({year:2013,make:'Honda',model:'Accord',market:'CA',bodyStyle:'coupe'})).image,null);
  assert.equal((await resolve({year:2014,make:'Saab',model:'9-3',market:'SE'})).catalogStatus,'not-configured');
  assert.equal((await resolve({year:2026,make:'Mazda',model:'CX-50',market:'AU'})).image,null);
});

test('a reused model-year illustration and the protected native inventory disclose the scope of their matches', async () => {
  const resolve = createVehicleMediaService();
  const a = await resolve({year:2026,make:'Mazda',model:'CX-5'}), b = await resolve({year:2027,make:'Mazda',model:'CX-5'});
  assert.equal(a.image.url,b.image.url);
  assert.equal(a.image.match,'representative-model');
  assert.equal(b.image.match,'representative-model');
  const trax=await resolve({year:2026,make:'Chevy',model:'Trax'});
  assert.equal(trax.nativeIllustration.source,'embedded-model-illustration');
  assert.equal(trax.nativeIllustration.sampleTrim,'ACTIV');
  assert.equal(trax.image,null,'the protected asset is rendered through the native player');
  assert.equal((await resolve({year:2025,make:'Chevy',model:'Trax'})).nativeIllustration,undefined);
});

test('Acura’s current model hero resolves a dated first-party image only when canonical page, heading, image path and description agree', () => {
  const vehicle={year:'2025',make:'Acura',model:'RDX'};
  const path='/-/media/acura-certified-images/mlp/rdx/2025/CPO_MY25_MLP_Hero_RDX_L.jpg?sc_lang=en';
  const page='<link rel="canonical" href="https://www.acuracertified.com/model-library/vehicle-models/rdx/2025"><h1>Pre‑Owned 2025 Acura RDX</h1>'+
    '<picture class="ahm-vlp-hero__picture"><source srcset="'+path+'"><img src="/small.jpg" alt="2025 Acura RDX in Canyon River Blue Metallic"></picture>';
  assert.equal(acuraModelImage(page,vehicle).url,'https://www.acuracertified.com'+path);
  for (const bad of [page.replace('alt="2025','alt="2024'),page.replace('/mlp/rdx/2025','/mlp/rdx/2024'),
    page.replace('/mlp/rdx/2025','/mlp/mdx/2025'),page.replace('ahm-vlp-hero__picture','related-vehicles'),
    page.replace('sc_lang=en','download=1'),page.replace(path,'https://example.com'+path),
    page.replace('model-library/vehicle-models/rdx/2025','model-library/vehicle-models/rdx/2024')]) {
    assert.equal(acuraModelImage(bad,vehicle),null);
  }
  assert.equal(acuraModelImage(acuraHTML().replace('vehicle-models/tlx/','vehicle-models/TLX/'),acuraVehicle)?.url,acuraImage);
});

test('a ZDX legacy hero outside a year directory must carry the exact year and badge in its filename', () => {
  const vehicle={year:'2024',make:'Acura',model:'ZDX'};
  const html='<link rel="canonical" href="https://www.acuracertified.com/model-library/vehicle-models/zdx/2024"><h2>Pre-Owned 2024 Acura ZDX</h2>'+
    '<div class="model-details-pano" data-desktop="/-/media/acura-certified-images/mlp/zdx/hero/Acura_CPO_MLP_MY24_ZDX_Hero_1900x700.jpg?sc_lang=en"></div>';
  assert.ok(acuraModelImage(html,vehicle));
  assert.equal(acuraModelImage(html.replace('MY24_ZDX','MY23_ZDX'),vehicle),null);
  assert.equal(acuraModelImage(html.replace('MY24_ZDX','MY24_MDX'),vehicle),null);
});
