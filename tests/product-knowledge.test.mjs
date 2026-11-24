import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

// These tests execute the actual embedded OCR classifier, product reader,
// approved dictionary, status/coverage readers and same-deal reconciliation.
// Supply the unsealed production HTML with VINORYX_CURRENT_BUILD.
const source = process.env.VINORYX_CURRENT_BUILD ? await readFile(process.env.VINORYX_CURRENT_BUILD, 'utf8') : null;
const addon = await readFile(new URL('../lib/product-knowledge.js', import.meta.url), 'utf8');
const defaults = await readFile(new URL('../lib/protection-defaults.js', import.meta.url), 'utf8');
const nativeTest = (name, fn) => test(name, {skip:!source}, fn);

function section(from, to) {
  const start = source.indexOf(from), end = source.indexOf(to, start + from.length);
  assert.ok(start >= 0 && end > start, `Production code is available: ${from}`);
  return source.slice(start, end);
}
function line(from) {
  const start = source.indexOf(from);
  assert.ok(start >= 0, `Production code is available: ${from}`);
  return source.slice(start, source.indexOf('\n', start));
}
function setup(options = {}) {
  const stored = options.stored || new Map();
  const writes = [];
  const ctx = vm.createContext({
    console, Blob,
    state:{form:{dealtype:'FINANCE', priceTerm:'72'}},
    v34Deal:{facts:{},products:options.products || []}, v38Structure:{term:72}, v38Manager:null,
    localStorage:{getItem:key=>stored.get(key) ?? null, setItem(key,value){stored.set(key,value);writes.push([key,value]);}},
    window:{addEventListener(){}}, document:{addEventListener(){},getElementById(){return null;}},
    __stored:stored, __writes:writes,
  });
  vm.runInContext(`
    function v38Ensure(){} function v38RenderMenu(){} function v38RenderManager(){} function v38OpenManager(){}
    function v34ParseProducts(rows){return rows;}
    ${line('const v34Num=')}
    ${section('function v33CleanScreenshotValue(value){', 'function v33MergeOCRFields(')}
    ${section('function v21SanitizeName(value){', 'function v21ParseCatalog(raw){')}
    ${section('function v34CleanProductName(raw){', 'function v34AmountInLine(')}
    ${section('function v45GoodCandidate(name){', 'const v45OriginalParser=')}
    ${section('function v58LooksLikeName(raw){', 'function v58ProductTable(')}
    ${line('function v58Median(ns){')}
    ${section('const v59Finite=', 'function v59HeaderWords(')}
    ${section('function v59MoneyTokens(words){', 'function v59Snapshot(){')}
    ${section('function vxMatchImportedOffers(previous, incoming) {', '// A verified continuation can fill missing financing inputs.')}
    ${section('function vxConfirmedMaintenance(p){', 'function v38InferCategory(')}
    ${line('function v40Category(p){')}
  `, ctx);
  const approved = source.match(/<script id="vxApprovedMappingsModule">([\s\S]*?)<\/script>/)?.[1];
  assert.ok(approved, 'The real approved-mappings module is available');
  vm.runInContext(approved, ctx);
  if (!options.withoutAddon) vm.runInContext(addon, ctx);
  return ctx;
}

const table = {tableStart:0, nameHeadingLeft:0, nameRight:500, actionLeft:null,
  priceLeft:500, priceRight:650, monthLeft:650, monthRight:800,
  firstY:20, bottomY:1000, total:null,
  cells:{status:{left:800,right:950},term:{left:950,right:1100},miles:{left:1100,right:1250}}};
function capture(ctx, items, canvas = null) {
  const lines = items.map((item, i) => {
    const y = 40 + i * 30;
    const word = (text,x,extra={}) => ({text:String(text),x,x0:x-2,x1:x+30,y,y0:y-6,y1:y+6,confidence:97,...extra});
    const words = item.name.split(/\s+/).map((text,j)=>word(text,20+j*24,{confidence:item.confidence ?? 97,wholeLine:!!item.wholeLine}));
    if (item.price !== null) words.push(word(`$${item.price ?? 1500}.00`,530));
    if (item.secondPrice !== undefined) words.push(word(`$${item.secondPrice}.00`,590));
    words.push(word('$23.45',700));
    if (item.status !== null) words.push(word(item.status || 'Accepted',850));
    if (item.months) words.push(word(item.months,1000));
    if (item.miles) words.push(word(item.miles,1150));
    return {y,words};
  });
  return ctx.v59ReadProducts(canvas, lines, table);
}
const one = (ctx, name, extra={}) => capture(ctx,[{name,...extra}]).products[0];

nativeTest('native OCR recognizes complete VSC / ESC / VSA service labels before review', () => {
  const ctx = setup();
  for (const name of ['VSC','ESC','VSA','Ford Protect ESC','V.S.C. Platinum','E / S / C Platinum','V-S-A Platinum',
    'Vehicle Service Contract','Extended Service Agreement','Extended Warranty','Premium Wrap']) {
    const p = one(ctx,name);
    assert.ok(p, name);
    assert.equal(p.category,'vsc',name);
    assert.equal(p.v58NameNeedsReview,false,name);
    assert.equal(p.v59NeedsReview,false,name);
    assert.equal(p.price,1500,name);
    assert.equal(ctx.v21GuessCategory(name),'vsc',name);
  }
  for (const name of ['ESCROW Service','Protective Solutions','Safeguard']) {
    assert.equal(ctx.VXProductKnowledge.classify(name).mapped,false,name);
  }
});

nativeTest('mixed service and other protection labels need an explicit approved mapping', () => {
  const ctx = setup();
  for (const name of ['ESC + GAP','VSC + Maintenance','ESC / Road Hazard','VSA + Dent & Ding']) {
    const p = one(ctx,name);
    assert.equal(p.v58NameNeedsReview,true,name);
    assert.equal(ctx.VXProductKnowledge.classify(name).ambiguous,true,name);
    assert.equal(ctx.v21GuessCategory(name),'other',name);
  }
  ctx.VXApprovedMappings.remember('ESC + GAP','vsc');
  const approved = one(ctx,'ESC + GAP');
  assert.equal(approved.category,'vsc');
  assert.equal(approved.v58NameNeedsReview,false);
});

nativeTest('a native remembered name removes repeat mapping review and retains every new selling price', () => {
  const ctx = setup();
  const before = one(ctx,'CareGuard Elite');
  assert.equal(before.v58NameNeedsReview,true);
  ctx.VXApprovedMappings.remember('CareGuard Elite','vsc');
  const first = capture(ctx,[{name:'CareGuard Elite',price:1450,months:84,miles:100000}]);
  const p = first.products[0];
  assert.equal(p.category,'vsc');
  assert.equal(p.v38GroupOverride,'vsc');
  assert.equal(p.vxProductKnowledge.source,'remembered');
  assert.equal(p.v58NameNeedsReview,false);
  assert.equal(p.v59NeedsReview,false);
  assert.equal(first.warnings.length,0);
  assert.equal(p.price,1450);
  assert.equal(p.v45TermMonths,84);
  const fresh = one(ctx,'CareGuard Elite',{price:2275});
  assert.equal(fresh.category,'vsc');
  assert.equal(fresh.price,2275);
  assert.equal(fresh.vxCapturedSellPrice,2275);
  assert.equal(fresh.v45TermMonths,undefined);
});

nativeTest('saved learning survives reload and exports only approved product names and categories', () => {
  const first = setup();
  first.state.form.customer='Private Customer';
  first.v34Deal.facts={vin:'1G1YY22G965105837',customer:'Private Customer'};
  first.VXApprovedMappings.remember('CareGuard Elite','vsc');
  const next = setup({stored:first.__stored});
  const p = one(next,'CareGuard Elite',{price:1930});
  assert.equal(p.category,'vsc');
  assert.equal(p.price,1930);
  const saved = JSON.parse(next.VXApprovedMappings.exportText());
  assert.deepEqual(Object.keys(saved).sort(),['format','mappings','version']);
  assert.deepEqual(saved.mappings,[{name:'careguard elite',category:'vsc'}]);
  assert.equal(next.__writes.length,0,'Reading a capture never writes customer or pricing history');
  const imported = setup();
  imported.VXApprovedMappings.importText(next.VXApprovedMappings.exportText());
  assert.equal(one(imported,'CareGuard Elite').category,'vsc');
});

nativeTest('punctuation-normalized approved names match, while conflicting variants require review', () => {
  const ctx = setup();
  ctx.VXApprovedMappings.remember('CareGuard - Elite','vsc');
  assert.equal(one(ctx,'CareGuard / Elite').category,'vsc');
  assert.equal(one(ctx,'CareGuard / Elite').v58NameNeedsReview,false);
  ctx.VXApprovedMappings.remember('CareGuard: Elite','maintenance');
  const ambiguous = one(ctx,'CareGuard / Elite');
  assert.equal(ambiguous.v58NameNeedsReview,true);
  assert.equal(ambiguous.vxProductKnowledge,undefined);
  assert.equal(one(ctx,'CareGuard - Elite').category,'vsc','An exact approved name remains authoritative');
  assert.equal(one(ctx,'CareGuard: Elite').category,'maintenance');
});

nativeTest('saved mappings cannot clear low-confidence, whole-line or truncated OCR review', () => {
  const ctx = setup();
  ctx.VXApprovedMappings.remember('CareGuard Elite','vsc');
  for (const extra of [{confidence:60},{wholeLine:true}]) {
    const p = one(ctx,'CareGuard Elite',extra);
    ctx.v34Deal.products=[p];
    ctx.VXProductKnowledge.synchronize();
    assert.equal(p.v58NameNeedsReview,true);
    assert.equal(p.v59NeedsReview,true);
    assert.equal(p.vxProductKnowledge,undefined);
  }
  for (const name of ['ESC...','CareGuard Eli?','CareGuard Eli…']) {
    const p = one(ctx,name);
    assert.equal(p.v58NameNeedsReview,true,name);
    assert.equal(p.vxProductKnowledge,undefined,name);
  }
});

nativeTest('name recognition preserves native price review and independent source decisions', () => {
  const ctx = setup();
  ctx.VXApprovedMappings.remember('CareGuard Elite','vsc');
  const result = capture(ctx,[{name:'CareGuard Elite',price:null},{name:'CareGuard Elite',price:1200,secondPrice:1500}]);
  for (const p of result.products) {
    assert.equal(p.v58NameNeedsReview,false);
    assert.equal(p.v59NeedsReview,true);
    assert.equal(p.v59PriceUncertain,true);
    assert.equal(p.price,null);
  }
  assert.equal(result.warnings.length,2);
  assert.ok(result.warnings.every(w=>w.endsWith(' (sell price)')));
  const declined = one(ctx,'CareGuard Elite',{status:'Declined'});
  assert.equal(declined.decision,'excluded');
  assert.equal(declined.v38Blocked,true);
  assert.equal(declined.v59DarwinStatus,'declined');
  const unknown = one(ctx,'CareGuard Elite',{status:null});
  assert.equal(unknown.decision,'review');
  assert.equal(unknown.v59StatusUncertain,true);
  assert.equal(unknown.v59DarwinStatus,'unverified');
  const pixels = new Uint8ClampedArray(400).fill(255);
  for(let i=0;i<pixels.length;i+=4){pixels[i]=245;pixels[i+1]=150;pixels[i+2]=150;}
  const red = capture(ctx,[{name:'CareGuard Elite'}],{width:1300,height:1000,getContext(){return {getImageData(){return {data:pixels};}};}}).products[0];
  assert.equal(red.redShaded,true);
  assert.equal(red.v38Blocked,true);
  assert.equal(red.v38OriginalDecision,'excluded');
});

nativeTest('repairing an already imported approved row removes only its name hold', () => {
  const ctx = setup({withoutAddon:true});
  ctx.VXApprovedMappings.remember('CareGuard Elite','vsc');
  const p = one(ctx,'CareGuard Elite');
  assert.equal(p.vxApprovedMappingName,'careguard elite');
  assert.equal(p.v58NameNeedsReview,true,'This is the actual old native bug');
  Object.assign(p,{pricePendingRate:true,deleted:true,v38Blocked:true,decision:'excluded'});
  ctx.v34Deal.products=[p];
  vm.runInContext(addon,ctx);
  assert.equal(p.v58NameNeedsReview,false);
  assert.equal(p.v59NeedsReview,true);
  assert.equal(p.pricePendingRate,true);
  assert.equal(p.deleted,true);
  assert.equal(p.v38Blocked,true);
  assert.equal(p.decision,'excluded');
  assert.equal(p.price,1500);
});

nativeTest('legacy imports use approved mappings without inventing confidence or prices', () => {
  const ctx = setup();
  ctx.VXApprovedMappings.remember('CareGuard Elite','vsc');
  const rows = ctx.v34ParseProducts([
    {id:'a',name:'CareGuard Elite',category:'other',price:1880,decision:'review'},
    {id:'b',name:'ESC',category:'other',price:null,decision:'review'},
  ]);
  assert.equal(rows[0].category,'vsc');
  assert.equal(rows[0].price,1880);
  assert.equal(rows[0].v52NameConfidence,undefined);
  assert.equal(rows[1].category,'vsc');
  assert.equal(rows[1].price,null);
  assert.equal(rows[1].v59NeedsReview,true);
});

nativeTest('dictionary edits apply to future imports and leave current deal snapshots and overrides intact', () => {
  const ctx = setup();
  const open = one(ctx,'CareGuard Elite');
  ctx.v34Deal.products=[open];
  ctx.VXApprovedMappings.remember('CareGuard Elite','vsc');
  ctx.v38RenderManager();
  assert.equal(open.category,'other','Remembering a mapping must honor the existing current-deal-unchanged promise');
  assert.equal(open.v58NameNeedsReview,true);
  const approved = one(ctx,'CareGuard Elite');
  ctx.v34Deal.products=[approved];
  ctx.VXApprovedMappings.remember('CareGuard Elite','maintenance');
  ctx.VXProductKnowledge.synchronize();
  assert.equal(approved.category,'vsc');
  assert.equal(one(ctx,'CareGuard Elite').category,'maintenance');
  ctx.VXApprovedMappings.remove('CareGuard Elite');
  ctx.VXProductKnowledge.synchronize();
  assert.equal(approved.category,'vsc');
  assert.equal(one(ctx,'CareGuard Elite').v58NameNeedsReview,true);
  const manual={id:'manual',name:'ESC',category:'gap',v38GroupOverride:'gap',price:995,v58NameNeedsReview:true};
  ctx.VXProductKnowledge.repair(manual);
  assert.equal(manual.category,'gap');
  assert.equal(manual.v38GroupOverride,'gap');
  assert.equal(manual.v58NameNeedsReview,true);
});

nativeTest('actual same-deal reconciliation retains approved snapshots only for the matching deal', () => {
  const ctx = setup();
  ctx.VXApprovedMappings.remember('CareGuard Elite','vsc');
  const old = one(ctx,'CareGuard Elite');
  ctx.VXApprovedMappings.remove('CareGuard Elite');
  const fresh = one(ctx,'CareGuard Elite');
  const same = ctx.v59Reconcile({facts:{vin:'same-vin'},products:[old]},{vin:'same-vin'},{},[fresh],[]);
  assert.equal(same.same,true);
  assert.equal(fresh.category,'vsc');
  assert.equal(fresh.v58NameNeedsReview,false);
  assert.equal(fresh.vxApprovedMappingName,'careguard elite');
  const different = one(ctx,'CareGuard Elite');
  const other = ctx.v59Reconcile({facts:{vin:'old-vin'},products:[old]},{vin:'new-vin'},{},[different],[]);
  assert.equal(other.same,false);
  assert.equal(different.vxApprovedMappingName,undefined);
  assert.equal(different.v58NameNeedsReview,true);
});

nativeTest('native screenshot rows receive the exact requested term and 1Care defaults', () => {
  const ctx = setup();
  const rows = capture(ctx,[
    {name:'ResistAll Combo'},{name:'Dent & Ding'},{name:'Road Hazard'},
    {name:'GAP',months:84},{name:'1Care',price:799},{name:'ResistAll 84 months',months:84},
    {name:'ESC Platinum',price:3200,months:72,miles:100000},
  ]).products;
  ctx.v34Deal.products=rows;
  vm.runInContext(defaults,ctx);
  assert.deepEqual(Array.from(rows,p=>p.v45TermMonths),[60,60,60,72,36,84,72]);
  const care=rows[4];
  assert.equal(care.price,149);
  assert.equal(care.vxCapturedSellPrice,799);
  assert.equal(care.vxUnlimitedMiles,true);
  assert.equal(care.vxMaintenanceVisits,3);
  assert.equal(care.v45TermMiles,null);
  assert.equal(care.v49Description,'3 visits: lube, oil and filter service + tire rotation');
  assert.equal(rows[6].price,3200);
  assert.equal(rows[6].v45TermMiles,100000);
  ctx.v38Structure.term=60;
  ctx.VXProtectionDefaults.synchronize();
  assert.equal(rows[3].v45TermMonths,60);
});
