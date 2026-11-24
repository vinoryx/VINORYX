import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
import {Document} from './helpers/admin-dom.cjs';
const source=readFileSync(new URL('../lib/product-availability.js',import.meta.url),'utf8');
const maintenanceSource=readFileSync(new URL('../lib/maintenance-presentation.js',import.meta.url),'utf8');
const native=process.env.VINORYX_CURRENT_BUILD?readFileSync(process.env.VINORYX_CURRENT_BUILD,'utf8'):'';
const optional=native.match(/\(function vxCustomerOmissions\(\)\{[\s\S]*?\}\)\(\);/)?.[0];
function fixture(products=[],packages={premium:[],preferred:[],value:[]}){
 const document=new Document();let context;
 const ctx={document,console,V38_TIERS:['premium','preferred','value'],V38_TITLES:{premium:'Premium',preferred:'Preferred',value:'Value'},state:{form:{dealtype:'FINANCE'}},v34Deal:{products,facts:{}},v38Packages:packages,v38TierActive:'premium',v38Fingerprint:'',v38Notice:'',v34Dirty:false,v38Manager:null,
  v38Find:id=>ctx.v34Deal.products.find(p=>String(p.id)===String(id)),v38Group:p=>p.category==='combo'?'appearance':p.category||'other',
  v38Ineligible:p=>!p||p.deleted||p.redShaded||p.v59NeedsReview||p.v58NameNeedsReview||p.pricePendingRate||p.price==null||p.price===0,
  v38EligibleForDeal:p=>ctx.state.form.dealtype==='FINANCE'||p.category!=='gap',
  v38TierRows:t=>(ctx.v38Packages[t]||[]).map(ctx.v38Find).filter(p=>p&&!context.v38Ineligible(p)),
  v38Rows:()=>ctx.v34Deal.products.filter(p=>!context.v38Ineligible(p)),
  v38TierCandidates:()=>ctx.v34Deal.products.filter(p=>!context.v38Ineligible(p)),
  v38Dedup(){for(const t of ctx.V38_TIERS)ctx.v38Packages[t]=ctx.v38Packages[t].filter(id=>!context.v38Ineligible(ctx.v38Find(id)));},
  v38AddToTier(){},v38RemoveFromTier(){},v38HideProduct:id=>{ctx.v38Find(id).deleted=true;},v38ApplyActive(){},v38Update(){},v38Ensure(){},v38RenderManager(){},v38RenderMenu(){},v38RenderBoard(){},v49Snapshot(){},
  v38SetProduct:(id,key,val)=>{ctx.v38Find(id)[key]=val;},v38ProductFingerprint:()=>JSON.stringify(ctx.v34Deal.products.map(p=>[p.id,p.price])),
  v40OrderedSlideRows:()=>ctx.v34Deal.products.filter(p=>p.v40ShowSlides&&!context.v38Ineligible(p)),vxControlsSetSlides:(p,on)=>{p.v40ShowSlides=on;},v40SyncDeck(){},v46ScheduleVisibleSlides(){},v49ScheduleSave(){},
  v49Benefit:p=>p.v49Description||'Native approved '+p.category+' benefit',v49DefaultBenefit:p=>'Native '+p.category,
  vxConfirmedMaintenance:p=>p.category==='maintenance',v59Reconcile:()=>({same:false}),
  v42Price:t=>({value:'$'+context.v38TierRows(t).reduce((sum,p)=>sum+(Number(p.price)||0),0).toFixed(2),info:'Native quote',untouchedCalculation:17}),
  v55Price:t=>ctx.v42Price(t),v38Pricing:t=>ctx.v42Price(t),v39PaymentCalc:t=>ctx.v42Price(t)};
 context=createContext(ctx);Object.assign(ctx,context);if(optional)runInContext(optional,context);runInContext(maintenanceSource,context);runInContext(source,context);
 return{context,api:context.VXProductAvailability,rows:()=>context.v34Deal.products,packages:context.v38Packages};
}
test('blank no-VIN/no-OCR deal has every supported catalog product and one canonical $0 VSC in all packages',()=>{
 const f=fixture();assert.equal(f.rows().length,9);assert.equal(f.rows()[0].vxProductIdentity,'vsc');assert.equal(f.rows()[0].price,0);
 assert.deepEqual([...new Set(f.rows().map(p=>f.api.identity(p)))].sort(),['combo','dent','gap','key','limited','maintenance','resistall','tire','vsc']);
 for(const p of f.rows())assert.equal(f.context.v38Ineligible(p),false,p.name);
 for(const tier of ['premium','preferred','value'])assert.ok(f.packages[tier].includes(f.rows()[0].id));
 f.api.ensure();assert.equal(f.rows().length,9,'repeated renders do not seed duplicates');
});
test('the 1Care ceiling stays scoped when another maintenance contract is added to the catalog',()=>{
 const f=fixture();
 runInContext(readFileSync(new URL('../lib/protection-defaults.js',import.meta.url),'utf8'),f.context);
 const care={id:'care',name:'1Care',category:'other',price:399,vxProductIdentity:'maintenance'};
 const oem={id:'oem',name:'OEM Prepaid Maintenance',category:'maintenance',price:850};
 f.rows().push(care,oem);
 f.context.VXProtectionDefaults.synchronize();
 f.api.ensure();
 assert.equal(f.api.identity(care),'onecare');
 assert.equal(care.price,149);
 const actual=f.rows().find(p=>p.name==='OEM Prepaid Maintenance');
 assert.ok(actual);
 assert.equal(f.api.identity(actual),'maintenance');
 assert.equal(actual.price,850);
 assert.ok(f.rows().includes(care));
});
test('name/price/status review and missing prices never prevent a deliberate package or generic slide choice',()=>{
 const p={id:'unknown',name:'Unfamiliar Protection 72',category:'other',price:null,v58NameNeedsReview:true,v59NeedsReview:true,v59StatusUncertain:true,pricePendingRate:true,v40ShowSlides:false};
 const f=fixture([p]);f.context.v38AddToTier(p.id,'premium');f.context.v38Dedup();
 assert.ok(f.packages.premium.includes(p.id));assert.equal(p.name,'Unfamiliar Protection 72');assert.equal(p.price,null);assert.equal(p.v59NeedsReview,true,'review evidence is retained');
 const quote=f.context.v42Price('premium');assert.equal(quote.value,'To be confirmed');assert.equal(quote.untouchedCalculation,17);assert.equal(quote.vxPricePending,true);
 f.context.vxControlsSetSlides(p,true);assert.ok(f.context.v40OrderedSlideRows().some(row=>row.id===p.id));assert.equal(f.context.v49Benefit(p),'Coverage follows the selected agreement.');
});
test('native optional maintenance/limited hold no longer locks manual selection; original source prices stay distinct',()=>{
 const p={id:'maint',name:'Prepaid Maintenance',category:'maintenance',price:0,v59NeedsReview:true,v40ShowSlides:false};
 const f=fixture([p]);f.context.v38AddToTier(p.id,'preferred');f.context.v38Dedup();
 assert.ok(f.packages.preferred.includes(p.id));assert.ok(f.context.v38TierRows('preferred').some(row=>row.id===p.id));assert.equal(p.price,0);assert.equal(p.v40ShowSlides,false,'separate deliberate slide exclusion is retained');
 assert.equal(p.v59NeedsReview,true);assert.equal(f.api.priceKnown(p),true);assert.equal(f.api.priceKnown({price:null}),false);
 f.context.vxControlsSetSlides(p,true);assert.equal(p.v40ShowSlides,true,'the maintenance wrapper cannot swallow a deliberate Slides choice');
 assert.ok(f.context.v40OrderedSlideRows().some(row=>row.id===p.id),'the chosen optional product reaches the slide list despite its retained review status');
 f.context.vxControlsSetSlides(p,false);assert.equal(p.v40ShowSlides,false);assert.equal(f.context.v40OrderedSlideRows().some(row=>row.id===p.id),false);
});
test('priced ESC alias updates the seeded canonical record while deliberate package exclusions and independent slides remain',()=>{
 const f=fixture(),seed=f.rows()[0];f.context.v38RemoveFromTier(seed.id,'value');f.context.vxControlsSetSlides(seed,false);
 f.rows().push({id:'ocr-service',name:'Extended Service Contract – Platinum',category:'vsc',price:2400,v45TermMonths:84,v45TermMiles:100000});
 f.api.ensure();f.context.v38Dedup();const contracts=f.rows().filter(p=>f.api.identity(p)==='vsc');
 assert.equal(contracts.length,1);assert.equal(contracts[0],seed);assert.equal(seed.price,2400);assert.equal(seed.v45TermMonths,84);assert.equal(seed.v45TermMiles,100000);assert.equal(seed.v40ShowSlides,false);
 assert.equal(f.packages.value.includes(seed.id),false);assert.ok(f.packages.premium.includes(seed.id));assert.ok(seed.vxProductAliases.includes('ocr-service'));
});
test('zero/missing prices remain separate, positive defaults stay possible, and OCR exclusions require deliberate selection',()=>{
 const p={id:'t',name:'Tire and Wheel',category:'tire',price:700,redShaded:true,v38Blocked:true,v38OriginalDecision:'excluded'};
 const f=fixture([p]);assert.equal(f.context.v38Ineligible(p),false);assert.equal(f.context.v38TierCandidates().some(row=>row.id===p.id),false);
 f.context.v38AddToTier(p.id,'premium');assert.ok(f.packages.premium.includes(p.id));assert.equal(p.vxSourceExcluded,true);
 const zero=f.rows().find(p=>f.api.identity(p)==='key');zero.price=0;assert.equal(f.context.v38TierCandidates().includes(zero),false);f.context.v38AddToTier(zero.id,'value');assert.ok(f.packages.value.includes(zero.id));
 f.context.state.form.dealtype='CASH';const gap=f.rows().find(p=>f.api.identity(p)==='gap');assert.equal(f.context.v38EligibleForDeal(gap),false);f.context.v38AddToTier(gap.id,'premium');assert.ok(!f.packages.premium.includes(gap.id));
 f.context.state.form.dealtype='FINANCE';f.context.v38AddToTier(gap.id,'premium');assert.ok(f.packages.premium.includes(gap.id));
 f.context.state.form.dealtype='CASH';f.context.v38Dedup();assert.ok(!f.packages.premium.includes(gap.id));
});

test('standard ResistAll and Combo survive reimport as distinct offers with the native shared category', () => {
  const f = fixture();
  const standard = f.rows().find(p => f.api.identity(p) === 'resistall');
  const combo = f.rows().find(p => f.api.identity(p) === 'combo');
  f.context.v38AddToTier(standard.id, 'preferred');
  f.context.v38AddToTier(combo.id, 'premium');
  f.rows().push({id:'import-standard', name:'ResistAll 360', category:'combo', price:295});
  f.rows().push({id:'import-combo', name:'ResistAll Combo', category:'combo', price:595});
  f.api.ensure();
  assert.equal(standard.price, 295);
  assert.equal(combo.price, 595);
  assert.ok(f.packages.preferred.includes(standard.id));
  assert.ok(f.packages.premium.includes(combo.id));
  assert.equal(standard.category, 'combo');
  assert.equal(combo.category, 'combo');
  assert.ok(!f.packages.preferred.includes(combo.id));
  f.context.v38AddToTier(standard.id, 'premium');
  f.context.v38AddToTier(combo.id, 'premium');
  f.context.v38Dedup();
  assert.ok(f.packages.premium.includes(combo.id));
  assert.ok(!f.packages.premium.includes(standard.id));
  assert.ok(f.packages.preferred.includes(standard.id));
});

test('a priced OCR alias retains a confirmed manual price on the matching canonical record', () => {
  const f = fixture();
  const p = f.rows().find(p => f.api.identity(p) === 'vsc');
  p.price = 1750;
  p.v52ManualPrice = true;
  f.rows().push({id:'rescanned', name:'ESC', price:1400, v52ManualPrice:false});
  f.api.ensure();
  assert.equal(p.price, 1750);
  assert.equal(p.v52ManualPrice, true);
});

test('explicit 1Care offer choices survive native normalization and previously saved conflicting tier lists',()=>{
  const p={id:'care',name:'1Care',category:'other',price:149,vxOneCareOffer:{version:1,tiers:['premium','preferred'],touched:false},vxOptionalPackages:['premium','preferred']};
  const f=fixture([p],{premium:['care'],preferred:['care'],value:[]});
  f.context.v38RemoveFromTier('care','premium');f.api.ensure();
  assert.equal(f.packages.premium.includes('care'),false);
  assert.deepEqual([...p.vxOneCareOffer.tiers],['preferred']);
  assert.deepEqual([...p.vxOptionalPackages],['preferred']);
  assert.equal(p.vxOneCareOffer.touched,true);
  p.vxOneCareOffer.tiers=['premium','preferred'];p.vxOptionalPackages=['premium','preferred'];
  f.api.ensure();assert.deepEqual([...p.vxOneCareOffer.tiers],['preferred']);
  f.context.v38AddToTier('care','premium');f.api.ensure();
  assert.ok(f.packages.premium.includes('care'));assert.deepEqual([...p.vxOneCareOffer.tiers],['premium','preferred']);
});
