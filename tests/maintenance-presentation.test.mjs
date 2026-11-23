import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {Document} from './helpers/admin-dom.cjs';

const addon = readFileSync(new URL('../lib/maintenance-presentation.js', import.meta.url), 'utf8');
const source = process.env.VINORYX_CURRENT_BUILD ? readFileSync(process.env.VINORYX_CURRENT_BUILD, 'utf8') : null;
const plain = value => JSON.parse(JSON.stringify(value));
const nativeTest = (name, callback) => test(name, {skip: !source && 'VINORYX_CURRENT_BUILD is required for the native maintenance/pricing regression'}, callback);
const product = (id, name, extra = {}) => ({id, name, category: 'maintenance', price: 1686, decision: 'included',
  v38OriginalDecision: 'included', source: 'Darwin screenshot', ...extra});
function section(start, end) {
  const from = source.indexOf(start), to = source.indexOf(end, from);
  assert.ok(from >= 0 && to > from, 'Native source anchor exists: ' + start);
  return source.slice(from, to);
}
function script(id) {
  const match = source.match(new RegExp('<script id="' + id + '">([\\s\\S]*?)<\\/script>'));
  assert.ok(match, 'Native script exists: ' + id);
  return match[1];
}

function setup(products, {beforeAddon} = {}) {
  const document = new Document(), manager = new Document();
  manager.body.innerHTML = '<section id="v59MondayProducts"><div id="v38ManagerProducts"></div></section>';
  const grid = manager.getElementById('v38ManagerProducts');
  for (const p of products) {
    const row = manager.createElement('div'); row.className = 'p-row';
    row.innerHTML = '<div class="p-name"><input data-v38-edit="name" data-v38-id="' + p.id + '"></div>' +
      ['premium', 'preferred', 'value', 'spp'].map(t => '<input type="checkbox" data-v38-edit="' + t + '">').join('') +
      '<input type="checkbox" data-v40-slide="' + p.id + '">';
    grid.append(row);
  }
  const ctx = vm.createContext({console, document, v38Manager: {document: manager, closed: false},
    state: {form: {dealtype: 'FINANCE'}}, v34Deal: {products, facts: {vin: 'same'}},
    v38Packages: {premium: [], preferred: [], value: []}, v38TierActive: 'premium', v38Notice: '', v34Dirty: false,
    V38_TIERS: ['premium', 'preferred', 'value'], V38_TITLES: {premium: 'Premium', preferred: 'Preferred', value: 'Value'},
    productKeys: ['combo', 'dent', 'key', 'tire', 'maintenance', 'gap'], productNames: {}, v22ShowUnique: false,
    VXOneCareOffer: {isOneCare: p => /^1care$/i.test(p?.name || '')},
    VXCoverageTerms: {isLimited: p => /limited warranty/i.test(p?.name || '')}});
  vm.runInContext(`
    function v38Find(id){return v34Deal.products.find(p=>String(p.id)===String(id));}
    function v38Ineligible(p){return !!(p.deleted||p.v38Blocked||p.v59NeedsReview);}
    function v38EligibleForDeal(p){return !p.ineligibleDeal;}
    function v38TierRows(tier){return v38Packages[tier].map(v38Find).filter(p=>p&&!v38Ineligible(p));}
    function v38TierCandidates(){return v34Deal.products.filter(p=>!v38Ineligible(p));}
    function v40OrderedSlideRows(){return v34Deal.products.filter(p=>v40EligibleSlideProduct(p)&&p.v40ShowSlides!==false);}
    function v38AddToTier(id,tier){if(!v38Packages[tier].includes(id))v38Packages[tier].push(id);}
    function v38RemoveFromTier(id,tier){v38Packages[tier]=v38Packages[tier].filter(x=>String(x)!==String(id));}
    function v38HideProduct(id){v38Find(id).deleted=true;}
    function v38Dedup(){for(const tier of V38_TIERS)v38Packages[tier]=[...new Set(v38Packages[tier])];}
    function v38ApplyActive(){}
    function v38Update(){}
    function v38Ensure(){}
    function v39DisplayName(p){return p.name;}
    function v38Money(n){return '$'+Number(n).toFixed(2);}
    function v56StableCompare(a,b){return String(a.id).localeCompare(String(b.id));}
    function v42Price(tier){const rows=v38TierRows(tier);return {total:10000+rows.reduce((n,p)=>n+Number(p.price),0),ids:rows.map(p=>p.id),info:''};}
    function v55Price(tier){return {total:10000+v38TierRows(tier).reduce((n,p)=>n+Number(p.price),0)};}
    function v38RenderBoard(){}
    function v38RenderManager(){return 'native-render';}
    function v38OpenManager(){v38RenderManager();return v38Manager;}
    function v38ManagerHtml(){return '<html><head></head></html>';}
    function v21ProductTitle(name){return name;}
    function v59SyncAppearanceVariant(){}
    function v45ProductTerm(p){return p.v45TermMonths??null;}
    function v49DefaultBenefit(){return 'Scheduled maintenance benefits; confirm visits, term and mileage in the agreement';}
    function v34Num(v){return v===undefined||v===null||v===''?null:Number(v);}
    const limited=p=>VXCoverageTerms.isLimited(p);
    function v59Missing(v){return v===undefined||v===null||v==='';}
    function v59Finite(v){return v59Missing(v)?null:Number(v);}
    function v59DealMatch(a,b){return a.vin===b.vin;}
    function vxMatchImportedOffers(old,rows){return rows.map(p=>[old.find(o=>o.id===p.id),p]).filter(([o])=>o);}
    globalThis.VXProductOrder={sorted(rows){return [...rows].sort((a,b)=>
      (Number.isFinite(a.vxOrderRank)?a.vxOrderRank:(a.category==='vsc'?0:VXOneCareOffer.isOneCare(a)?1:2))-
      (Number.isFinite(b.vxOrderRank)?b.vxOrderRank:(b.category==='vsc'?0:VXOneCareOffer.isOneCare(b)?1:2))||v56StableCompare(a,b));}};
  `, ctx);
  vm.runInContext(section('function vxConfirmedMaintenance(p){', 'function v38InferCategory('), ctx);
  vm.runInContext(`const baseGroup=v38Group;v38Group=function(p){return VXOneCareOffer.isOneCare(p)?'unique:onecare':baseGroup(p);};`, ctx);
  vm.runInContext(section('function v40EligibleSlideProduct(p){', 'function v40OrderedSlideRows(){'), ctx);
  vm.runInContext(section('function vxControlsSlideCategory(p){', 'function v40EnableWithPrice('), ctx);
  vm.runInContext(section('function v49Benefit(p){', 'const v49PriorBoard='), ctx);
  vm.runInContext(section('function v54CustomProductRows(){', 'function v54AppendCoverageReveals('), ctx);
  vm.runInContext(section('function setSlides(p,checked){', 'const previousApply=v38ApplyActive;'), ctx);
  vm.runInContext(section('function v59Reconcile(prior,facts,fields,products,warnings,confirmed=false){', '// A verified continuation'), ctx);
  vm.runInContext(section('(function vxCustomerOmissions(){', '\n</script>'), ctx);
  vm.runInContext(script('vxUniformProducts'), ctx);
  ctx.v38RenderManager();
  if (beforeAddon) beforeAddon(ctx, manager);
  vm.runInContext(addon, ctx);
  const row = id => grid.querySelector('[data-v38-id="' + id + '"]').closest('.p-row');
  return {ctx, manager, row, api: ctx.VXMaintenancePresentation};
}

nativeTest('eligible imported GM maintenance regains Slides and the native deck without changing packages, terms or price', () => {
  const p = product('gm', 'GM Maintenance', {v45TermMonths: 48, v45TermMiles: 60000, v49Description: 'Scheduled maintenance under the agreement'});
  const vsc = product('vsc', 'GMC VSC', {category: 'vsc', price: 4130});
  const f = setup([vsc, p], {beforeAddon(ctx, doc) {
    assert.equal(ctx.v40OrderedSlideRows().some(x => x.id === p.id), false);
    assert.equal(doc.querySelector('[data-v40-slide="gm"]').disabled, true);
  }});
  const before = JSON.stringify({products: f.ctx.v34Deal.products, packages: f.ctx.v38Packages});
  assert.deepEqual(plain(f.ctx.v40OrderedSlideRows().map(p => p.id)), ['vsc', 'gm']);
  f.ctx.v40SyncDeck();
  assert.equal(f.ctx.state.form.maintenance_show, 'NO');
  assert.deepEqual(plain(f.ctx.state.dealerCatalog.map(x => x.category)), ['vsc', 'other']);
  const card=f.ctx.v54CustomProductRows().map(f.ctx.v54CustomRow).find(x=>x.id==='gm');
  assert.equal(card.title,'GM Maintenance');
  assert.equal(card.description,'Scheduled maintenance under the agreement');
  assert.equal(card.term,'Term: 48 months');
  assert.equal(f.row('gm').querySelector('[data-v40-slide]').disabled, false);
  assert.equal(f.row('gm').querySelector('[data-v40-slide]').checked, true);
  assert.equal(JSON.stringify({products: f.ctx.v34Deal.products, packages: f.ctx.v38Packages}), before);
});

nativeTest('an explicit maintenance slide choice stays independent from menu membership and 1Care', () => {
  const p = product('gm', 'GM Maintenance'), one = product('one', '1Care', {category: 'other', price: 249, v40ShowSlides: true});
  const f = setup([p, one]);
  f.ctx.vxControlsSetSlides(p, false); f.ctx.v40SyncDeck(); f.ctx.v38RenderManager();
  assert.deepEqual(plain(f.ctx.v40OrderedSlideRows().map(x => x.id)), ['one']);
  assert.equal(f.ctx.state.form.maintenance_show, 'NO');
  assert.equal(f.row('gm').querySelector('[data-v40-slide]').checked, false);
  f.ctx.vxControlsSetSlides(p, true); f.ctx.v40SyncDeck(); f.ctx.v38RenderManager();
  assert.deepEqual(plain(f.ctx.v40OrderedSlideRows().map(x => x.id)), ['one', 'gm']);
  assert.equal(one.v40ShowSlides, true);
  assert.deepEqual(plain(f.ctx.v38Packages), {premium: [], preferred: [], value: []});
  assert.match(f.row('gm').querySelector('.vx-customer-omitted').textContent, /On presentation/);
});

nativeTest('generic maintenance uses its own contract text rather than the legacy three-visit unlimited-mile card', () => {
  const p=product('gm','GM Maintenance',{v45TermMonths:24,v49Description:'Two oil and filter visits; mileage limits follow your agreement'}),f=setup([p]);
  f.ctx.v40SyncDeck();
  assert.equal(f.ctx.vxControlsSlideCategory(p),'other');
  const row=f.ctx.v54CustomRow(f.ctx.v54CustomProductRows()[0]);
  assert.equal(row.description,p.v49Description);
  assert.equal(row.term,'Term: 24 months');
  assert.doesNotMatch(JSON.stringify(row),/3 maintenance visits|unlimited miles|36 months/i);
});

nativeTest('maintenance keeps native eligibility, name, status, price and explicit-hide holds', () => {
  for (const flags of [{deleted:true},{v38Blocked:true},{redShaded:true},{v38OriginalDecision:'excluded'},
    {v59NeedsReview:true},{v58NameNeedsReview:true},{v59StatusUncertain:true},{price:null},
    {price:''},{price:-1},{price:0},{pricePendingRate:true},{v59PriceUncertain:true},
    {priceUnverified:true},{v52PriceConflict:true},{ineligibleDeal:true}]) {
    const p = product('gm', 'GM Maintenance', flags), f = setup([p]);
    assert.equal(f.ctx.v40OrderedSlideRows().includes(p), false, JSON.stringify(flags));
    assert.equal(f.row('gm').querySelector('[data-v40-slide]').disabled, true);
    f.ctx.vxControlsSetSlides(p, true);
    assert.equal(p.v40ShowSlides, undefined);
  }
  const p = product('gm', 'GM Maintenance', {v40ShowSlides: false}), f = setup([p]);
  f.ctx.v38RenderManager();
  assert.equal(f.ctx.v40OrderedSlideRows().includes(p), false);
  assert.equal(p.v40ShowSlides, false);
  assert.equal(f.row('gm').querySelector('[data-v40-slide]').disabled, false);
});

nativeTest('verified zero-price maintenance can be presented without becoming a charge or SPP item', () => {
  const p = product('gm', 'Complimentary Maintenance', {price: 0, v39ManualPrice: true}), f = setup([p]);
  assert.equal(f.ctx.v40OrderedSlideRows().includes(p), true);
  assert.equal(f.ctx.v42Price('premium').total, 10000);
  const spp = f.row('gm').querySelector('[data-v38-edit="spp"]');
  assert.equal(spp.disabled, true); assert.equal(spp.checked, false);
});

nativeTest('maintenance retains native primary-offer choice and the user product order', () => {
  const a = product('a', 'GM Maintenance'), b = product('b', 'Prepaid Maintenance', {vxOptionalPackages: ['preferred']});
  const f = setup([a, b]);
  assert.deepEqual(plain(f.ctx.v40OrderedSlideRows().map(x => x.id)), ['b']);
  f.ctx.vxControlsSetSlides(a, true);
  assert.equal(b.v40ShowSlides, false);
  assert.deepEqual(plain(f.ctx.v40OrderedSlideRows().map(x => x.id)), ['a']);
  const other = product('other', 'Tire & Wheel', {category:'tire', vxOrderRank:2});
  a.vxOrderRank=1; f.ctx.v34Deal.products.push(other);
  assert.deepEqual(plain(f.ctx.v40OrderedSlideRows().map(x => x.id)), ['a', 'other']);
});

nativeTest('original Darwin maintenance is retained exactly once in every quote before and after slide and package changes', () => {
  const p = product('gm', 'GM Maintenance'), f = setup([p]);
  const quote = () => f.ctx.V38_TIERS.map(t => ({tier:t,total:f.ctx.v42Price(t).total,lease:f.ctx.v55Price(t).total,ids:plain(f.ctx.v42Price(t).ids)}));
  const expected = quote();
  assert.ok(expected.every(q => q.total===11686 && q.lease===11686 && q.ids.length===1));
  for (const shown of [false,true,false,true]) {
    f.ctx.vxControlsSetSlides(p, shown); f.ctx.v40SyncDeck();
    assert.deepEqual(quote(), expected);
  }
  f.ctx.v38AddToTier('gm','premium'); f.ctx.v38AddToTier('gm','value');
  assert.deepEqual(quote(), expected);
  f.ctx.v38RemoveFromTier('gm','premium'); f.ctx.v38HideProduct('gm');
  assert.deepEqual(quote(), expected);
  assert.equal(p.price,1686); assert.equal(p.v38OriginalDecision,'included');
});

nativeTest('same-deal native reconciliation preserves an explicit slide decline without leaking it into another deal', () => {
  const old = product('gm','GM Maintenance',{v40ShowSlides:false}), f=setup([old]);
  const fresh=product('gm','GM Maintenance');
  const result=f.ctx.v59Reconcile({facts:{vin:'same'},products:[old]},{vin:'same'},{},[fresh],[]);
  assert.equal(result.same,true); assert.equal(fresh.v40ShowSlides,false);
  f.ctx.v34Deal.products=[fresh]; assert.equal(f.ctx.v40OrderedSlideRows().length,0);
  const other=product('gm','GM Maintenance');
  const newResult=f.ctx.v59Reconcile({facts:{vin:'same'},products:[old]},{vin:'different'},{},[other],[]);
  assert.equal(newResult.same,false); assert.equal(other.v40ShowSlides,undefined);
  f.ctx.v34Deal.products=[other]; assert.equal(f.ctx.v40OrderedSlideRows()[0],other);
});

nativeTest('limited-warranty presentation rules and manual maintenance classification remain unchanged', () => {
  const limited=product('limited','JMA Limited Warranty',{category:'vsc'});
  const mapped=product('mapped','Service Plan',{category:'other',v38GroupOverride:'maintenance'});
  const corrected=product('corrected','Maintenance Contract',{v38GroupOverride:'vsc'});
  const f=setup([limited,mapped,corrected]);
  assert.equal(f.api.maintenance(limited),false);
  assert.equal(f.api.maintenance(corrected),false);
  assert.equal(f.ctx.v40OrderedSlideRows().includes(limited),false);
  assert.equal(f.row('limited').querySelector('[data-v40-slide]').disabled,true);
  assert.equal(f.ctx.v40OrderedSlideRows().includes(mapped),true);
});
