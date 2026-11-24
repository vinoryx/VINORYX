import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

const addon = await readFile(new URL('../lib/protection-defaults.js', import.meta.url), 'utf8');

function setup(products = [], options = {}) {
  const listeners = new Map();
  const context = vm.createContext({
    console,
    state:{form:{dealtype:'FINANCE', resistallyears:'84', dentyears:'84', tireyears:'84', priceTerm:'72', ...options.form}},
    v34Deal:{products, facts:{term:72}},
    v38Structure:{term:60, ...options.structure},
    document:{addEventListener(type, callback) {listeners.set(type, callback);}},
    v38Manager:null,
    __listeners:listeners,
  });
  vm.runInContext(`
    var __calls={ensure:0,render:0};
    function v40Category(p){return p?.category==='appearance'?'combo':p?.category||'other';}
    function v38Find(id){return v34Deal.products.find(p=>String(p.id)===String(id));}
    function v40OrderedSlideRows(){return v34Deal.products.filter(p=>!p.deleted&&!p.v38Blocked);}
    function v45CurrentSlideMonths(p){const key={combo:'resistallyears',dent:'dentyears',tire:'tireyears',gap:'gapmonths'}[v40Category(p)];return key?Number(state.form[key])||null:null;}
    function v45ProductTerm(p){if(p.v45TermMonths===undefined)p.v45TermMonths=v45CurrentSlideMonths(p);return p.v45TermMonths;}
    function v45PushTermsToDeck(){for(const p of v40OrderedSlideRows()){const key={combo:'resistallyears',dent:'dentyears',tire:'tireyears',gap:'gapmonths'}[v40Category(p)];if(key)state.form[key]=String(v45ProductTerm(p)??'');}}
    function v38Ensure(){__calls.ensure++;}
    function v38AutoBuild(){}
    function v38Dedup(){}
    function v38RenderMenu(){for(const p of v34Deal.products)v45ProductTerm(p);}
    function v38RenderManager(){__calls.render++;v38RenderMenu();}
    function v40SyncDeck(){v45PushTermsToDeck();}
    function v38SetStructure(key,value){v38Structure[key]=value;v38RenderMenu();return 'structure-result';}
    function v38SetProduct(id,key,value){const p=v38Find(id);if(p)p[key]=Number(value);v38RenderMenu();return 'product-result';}
    function v45SetTerm(id,kind,value){const p=v38Find(id);if(p&&kind==='months')p.v45TermMonths=String(value).trim()===''?null:Number(value);v45PushTermsToDeck();v38RenderManager();}
    function v46LiveSetInput(event){const el=event.target,p=v38Find(el.dataset.v45Id);if(p&&el.dataset.v45Term==='months')p.v45TermMonths=el.value===''?null:Number(el.value);v45PushTermsToDeck();return true;}
    function v49DefaultBenefit(){return 'Original benefit';}
    function v49Benefit(p){return p.v49Description||v49DefaultBenefit(p);}
    function v49TermLabel(p){const n=v45ProductTerm(p);return n?'Term: '+n+' months':'';}
    function v49Snapshot(){return JSON.parse(JSON.stringify({form:state.form,deal:v34Deal}));}
    async function v49Recall(saved){state.form=saved.form;v34Deal=saved.deal;return true;}
    function v59Reconcile(prior,facts,fields,products){
      const same=prior.facts?.vin===facts.vin,remap=new Map();
      if(same)for(const p of products){const old=prior.products.find(old=>old.id===p.id);if(old){remap.set(String(old.id),String(p.id));for(const key of ['v45TermMonths','v45TermMiles','v59CleanupTermManual'])if(old[key]!==undefined)p[key]=old[key];}}
      return {same,remap};
    }
    function xmlText(doc){return doc.xml;}
    function liveRenderSlide(xml){return {xml};}
    globalThis.VXOneCareOffer={isOneCare:p=>/^1care$/i.test(p?.name||''),ensure(){return v34Deal.products.find(p=>this.isOneCare(p));}};
  `, context);
  if (options.beforeAddon) vm.runInContext(options.beforeAddon, context);
  vm.runInContext(addon, context);
  return context;
}
const product = (id, name, category, extra = {}) => ({id,name,category,price:1000,decision:'included',...extra});

test('missing ResistAll, dent and road-hazard terms default to 60 months, not the old master term', () => {
  const r = product('r','ResistAll Combo','appearance');
  const d = product('d','Dent & Ding','dent');
  const t = product('t','Tire & Wheel','tire');
  const other = product('m','Prepaid Maintenance','maintenance');
  const ctx = setup([r,d,t,other]);
  ctx.v40SyncDeck();
  assert.deepEqual([r.v45TermMonths,d.v45TermMonths,t.v45TermMonths],[60,60,60]);
  assert.deepEqual([ctx.state.form.resistallyears,ctx.state.form.dentyears,ctx.state.form.tireyears],['60','60','60']);
  assert.equal(other.price,1000);
  assert.equal(other.v45TermMonths,undefined);
  assert.equal(ctx.v49TermLabel(r),'Term: 60 months');
});

test('explicit captured and existing contract terms take priority over the 60-month default', () => {
  const captured = product('r','ResistAll','appearance',{v59CapturedCoverage:{v45TermMonths:84}});
  const existing = product('d','Dent & Ding','dent',{v45TermMonths:48});
  const named = product('t','Road-Hazard 3 years','other');
  const brand = product('r2','ResistAll 360','appearance');
  setup([captured,existing,named,brand]);
  assert.deepEqual([captured.v45TermMonths,existing.v45TermMonths,named.v45TermMonths,brand.v45TermMonths],[84,48,36,60]);
});

test('a new same-deal capture replaces an automatic term even when the old reconciler copied it', () => {
  const old = product('r','ResistAll','appearance');
  const ctx = setup([old]);
  const fresh = product('r','ResistAll','appearance',{v45TermMonths:72,v59CapturedCoverage:{v45TermMonths:72}});
  const result = ctx.v59Reconcile({facts:{vin:'same'},products:[old]},{vin:'same'},{},[fresh],[]);
  assert.equal(result.same,true);
  assert.equal(fresh.v45TermMonths,72);
  assert.equal(fresh.vxProtectionDefaults.source,'captured');
});

test('manual product term survives rerenders, saving and later same-deal captures', () => {
  const old = product('d','Dent & Ding','dent');
  const ctx = setup([old]);
  ctx.v45SetTerm('d','months','48');
  ctx.v38RenderManager();
  assert.equal(old.v45TermMonths,48);
  const saved = ctx.v49Snapshot();
  assert.equal(saved.deal.products[0].vxProtectionDefaults.manual,true);
  const fresh = product('d','Dent & Ding','dent',{v59CapturedCoverage:{v45TermMonths:60}});
  ctx.v59Reconcile({facts:{vin:'same'},products:[old]},{vin:'same'},{},[fresh],[]);
  assert.equal(fresh.v45TermMonths,48);
});

test('live manual edits and intentional clearing do not silently restore a default', () => {
  const p = product('t','Tire & Wheel','tire');
  const ctx = setup([p]);
  ctx.v46LiveSetInput({target:{dataset:{v45Id:'t',v45Term:'months'},value:'24'}});
  assert.equal(p.v45TermMonths,24);
  ctx.v45SetTerm('t','months','');
  ctx.VXProtectionDefaults.synchronize();
  assert.equal(p.v45TermMonths,null);
  assert.equal(p.vxProtectionDefaults.manual,true);
});

test('an unrelated deal does not inherit earlier manual coverage provenance', () => {
  const old = product('r','ResistAll','appearance');
  const ctx = setup([old]);
  ctx.v45SetTerm('r','months','24');
  const fresh = product('r','ResistAll','appearance');
  const result = ctx.v59Reconcile({facts:{vin:'old'},products:[old]},{vin:'new'},{},[fresh],[]);
  assert.equal(result.same,false);
  assert.equal(fresh.v45TermMonths,60);
  assert.equal(fresh.vxProtectionDefaults.source,'default');
});

test('GAP follows finance-term edits, including a clear, rather than stale captured values', () => {
  const p = product('g','GAP','gap',{v45TermMonths:84});
  const ctx = setup([p]);
  assert.equal(p.v45TermMonths,60);
  assert.equal(ctx.v38SetStructure('term','72'),'structure-result');
  assert.equal(p.v45TermMonths,72);
  assert.equal(ctx.state.form.gapmonths,'72');
  ctx.v38SetStructure('term','');
  assert.equal(p.v45TermMonths,null);
  assert.equal(ctx.state.form.gapmonths,'');
  ctx.v38SetStructure('term','72.5');
  assert.equal(p.v45TermMonths,null);
});

test('GAP has no invented finance term on cash or lease deals', () => {
  for (const mode of ['CASH','LEASE']) {
    const p=product('g','GAP','gap',{v45TermMonths:72,v38Blocked:true});
    setup([p],{form:{dealtype:mode}});
    assert.equal(p.v45TermMonths,null);
    assert.equal(p.v38Blocked,true);
  }
});

test('1Care defaults to $149 / 36 months with unlimited miles and 3 visits', () => {
  const p=product('c','1Care','other',{price:null,v59PriceUncertain:true,v59NeedsReview:true,v59DarwinStatus:'unverified',vxOneCareOffer:{version:1,tiers:['Premium'],touched:true}});
  const ctx=setup([p]);
  assert.equal(p.price,149);
  assert.equal(p.v45TermMonths,36);
  assert.equal(p.vxUnlimitedMiles,true);
  assert.equal(p.vxMaintenanceVisits,3);
  assert.equal(p.v59PriceUncertain,false);
  assert.equal(p.v59DarwinStatus,'unverified');
  assert.deepEqual(p.vxOneCareOffer.tiers,['Premium']);
  assert.match(ctx.v49Benefit(p),/3 visits: lube, oil and filter service \+ tire rotation/);
  assert.equal(ctx.v49TermLabel(p),'Term: 36 months · Unlimited miles · 3 visits');
  assert.equal(ctx.v38SetProduct('c','price','499'),'product-result');
  assert.equal(p.price,149);
});

test('1Care keeps lower prices including explicit zero across edits, old deals, and recalls', async () => {
  const p=product('c','1Care','other',{price:249,vxCapturedSellPrice:108.75,monthly:3.60,source:'Darwin screenshot',
    vxConfiguredOffer:{version:1,price:249},v38OriginalDecision:'included'});
  const ctx=setup([p]);
  assert.equal(p.price,108.75,'recover the original Darwin selling price from the older fixed-price policy');
  for(const [input,expected] of [['0',0],['148.99',148.99],['149',149],['149.01',149],['9999999',149]]){
    ctx.v38SetProduct('c','price',input);
    assert.equal(p.price,expected);
    assert.equal(ctx.v49Snapshot().deal.products[0].price,expected);
    assert.equal(p.vxCapturedSellPrice,108.75);
    assert.equal(p.vxCapturedMonthly,3.60);
    assert.equal(p.monthly,null);
  }
  const old={form:{},deal:{products:[product('c','One-Care Maintenance','other',{price:319})]}};
  await ctx.v49Recall(old);
  assert.equal(ctx.v34Deal.products[0].price,149);
  const other=product('m','OEM Maintenance','maintenance',{price:1000});
  ctx.v34Deal.products.push(other);
  ctx.v38SetProduct('m','price','290.50');
  assert.equal(other.price,290.50);
});

test('1Care normalization preserves declined/hidden and unavailable choices and is idempotent', () => {
  const p=product('c','1Care','other',{deleted:true,v38Blocked:true,redShaded:true,decision:'excluded',v38OriginalDecision:'excluded',vxCapturedSellPrice:99,vxOneCareOffer:{version:1,tiers:[],touched:true}});
  const ctx=setup([p]);
  for(let i=0;i<10;i++)ctx.VXProtectionDefaults.synchronize();
  assert.equal(ctx.v34Deal.products.length,1);
  assert.deepEqual([p.deleted,p.v38Blocked,p.redShaded],[true,true,true]);
  assert.equal(p.v38OriginalDecision,'excluded');
  assert.equal(p.vxCapturedSellPrice,99);
  assert.equal(p.vxOneCareOffer.tiers.length,0);
});

test('a configured but untouched 1Care default remains an empty-deal placeholder', () => {
  const p=product('c','1Care','other',{vxOneCarePlaceholder:true,source:'1Care default offer',vxOneCareOffer:{version:1,tiers:['premium','preferred','value'],touched:false}});
  const ctx=setup([p]);
  assert.equal(ctx.VXProtectionDefaults.isUntouchedOffer(p),true);
  p.vxOneCareOffer.touched=true;
  assert.equal(ctx.VXProtectionDefaults.isUntouchedOffer(p),false);
  p.vxOneCareOffer.touched=false;p.vxTaxDecision={status:'manual'};
  assert.equal(ctx.VXProtectionDefaults.isUntouchedOffer(p),false);
  delete p.vxTaxDecision;p.vxOneCarePlaceholder=false;
  assert.equal(ctx.VXProtectionDefaults.isUntouchedOffer(p),false);
});

test('unrelated Maintenance and VSC products retain their existing prices, terms and labels', () => {
  const m=product('m','Maintenance','maintenance',{price:700,v45TermMonths:24,v49Description:'Two visits'});
  const v=product('v','Premium Wrap','vsc',{price:3000,v45TermMonths:84,v45TermMiles:100000});
  const ctx=setup([m,v]);
  assert.deepEqual([m.price,m.v45TermMonths,v.price,v.v45TermMonths],[700,24,3000,84]);
  assert.equal(ctx.v49Benefit(m),'Two visits');
});

test('native advanced coverage fields update the same offer record', () => {
  const p=product('r','ResistAll','appearance');
  const ctx=setup([p]);
  ctx.__listeners.get('change')({target:{id:'fld_resistallyears',value:'72'}});
  ctx.v40SyncDeck();
  assert.equal(p.v45TermMonths,72);
  assert.equal(ctx.state.form.resistallyears,'72');
});

test('the exact manager role is capitalized in serialized and fallback presentation frames', () => {
  const ctx=setup();
  assert.equal(ctx.xmlText({xml:'<a:t>virtual finance &amp; insurance manager</a:t>'}),'<a:t>Virtual Finance &amp; Insurance Manager</a:t>');
  assert.equal(ctx.liveRenderSlide('<p>virtual finance & insurance manager</p>').xml,'<p>Virtual Finance & Insurance Manager</p>');
  assert.equal(ctx.VXProtectionDefaults.capitalizeRole('Finance manager / unrelated title'),'Finance manager / unrelated title');
});

test('manager controls show configured fixed values while keeping overrideable terms editable', () => {
  const items=[product('c','1Care','other'),product('g','GAP','gap'),product('r','ResistAll','appearance')];
  const ctx=setup(items);
  const controls=items.map(p=>({p,term:{},price:{},note:{},name:{dataset:{v38Id:p.id}}}));
  const doc={activeElement:null,querySelectorAll(){return controls.map(c=>({querySelector(selector){return selector.includes('name')?c.name:selector.includes('months')?c.term:selector.includes('price')?c.price:selector.includes('onecare')?c.note:null;}}));}};
  ctx.VXProtectionDefaults.decorate(doc);
  assert.deepEqual(controls.map(c=>c.term.readOnly),[true,true,false]);
  assert.equal(controls[0].price.readOnly,false);
  assert.equal(controls[0].price.value,'149');
  assert.equal(controls[0].price.max,'149');
  assert.match(controls[0].note.textContent,/\$149 max/);
  assert.match(controls[0].note.textContent,/Unlimited miles/);
  assert.match(controls[1].term.title,/finance term/);
});

test('actual embedded deal-session guard accepts the first capture and protects intentional 1Care changes',
  {skip: !process.env.VINORYX_CURRENT_BUILD}, async () => {
    const source = await readFile(process.env.VINORYX_CURRENT_BUILD, 'utf8');
    const offer = source.match(/<script id="vxOneCareOffer">([\s\S]*?)<\/script>/)?.[1];
    assert.ok(offer, 'actual 1Care initializer must be available');
    const start = source.indexOf('const hasDeal=()=>{');
    const end = source.indexOf('\nfunction managerDoc(){', start);
    assert.ok(start >= 0 && end > start, 'actual deal-session closure must be available');
    const anchor = 'const realProduct=(v34Deal.products||[]).some(p=>!(p.vxOneCarePlaceholder===true&&';
    const guard = source.slice(start, end);
    assert.equal(guard.split(anchor).length, 2, 'the targeted empty-deal guard has exactly one match');
    const guarded = guard.replace(anchor,
      'const realProduct=(v34Deal.products||[]).some(p=>!globalThis.VXProtectionDefaults?.isUntouchedOffer?.(p)&&!(p.vxOneCarePlaceholder===true&&');
    const setterStart = source.indexOf('function v38SetProduct(id,key,value){');
    const nativePriceSetter = source.slice(setterStart, source.indexOf('\nfunction v38ManagerHtml(){', setterStart));
    const nativeFunc = name => {
      const found = source.match(new RegExp('^function '+name+'\\([^\\n]*?\\)\\{[\\s\\S]*?^\\}', 'm'));
      assert.ok(found,'native function '+name);
      return found[0];
    };
    const termStart = source.indexOf('function v45SetTerm(id,kind,value){');
    const nativeTermSetter = source.slice(termStart, source.indexOf('\nfunction v45PushTermsToDeck(){', termStart));
    assert.match(nativePriceSetter, /p\.price=v34Num\(value\)/);
    assert.match(nativeTermSetter, /p\.v45TermMonths=n/);
    const ctx = setup([], {beforeAddon: `
      state.form={manager:'Test Manager',vehiclecondition:'NEW',dealtype:'FINANCE'};
      v34Deal.facts={};v38Structure={};
      var V38_TIERS=['premium','preferred','value'];
      var v38Packages={premium:[],preferred:[],value:[]},v38TierActive='premium';
      var v34Dirty=false,v38Notice='';
      function v34Num(value){return value==null||String(value).trim()===''?null:Number(value);}
      function v39DisplayName(p){return p.name;}
      function v38Group(p){return p.category||'other';}
      function v38Ineligible(p){return !!p.deleted||!!p.v38Blocked;}
      function v38TierRows(tier){return v38Packages[tier].map(v38Find).filter(Boolean);}
      function v38AddToTier(){}function v38RemoveFromTier(){}function v38HideProduct(){}function v38RestoreProduct(){}
      function v38Update(){v34Dirty=true;v38RenderMenu();}
      ${nativePriceSetter}
      ${nativeTermSetter}
      ${nativeFunc('v38Pricing')}
      ${nativeFunc('v47Details')}
      function v38Money(n){return n==null?'—':String(n);}
      function v28Payment(principal,apr,term){return apr===0?principal/term:null;}
      function v47Cents(n){return Math.round(n*100)/100;}
      function v42SeparateProduct(p){return !!p.v38SPP&&v38Group(p)==='vsc';}
      function v47EnsureTax(){}
      var v47Tax={rate:10,included:0},v38Baseline={},v38Plan={sppTerm:24,sppApr:0,sppFee:0};
      ${offer}
      ${guarded}
      globalThis.__actualHasDeal=hasDeal;
      globalThis.__capturedPriceSetter=v38SetProduct;
      globalThis.__capturedTermSetter=v45SetTerm;
    `});
    const p = ctx.v34Deal.products[0];
    assert.equal(ctx.v34Deal.products.length,1, 'actual initializer creates one canonical offer');
    assert.deepEqual([p.name,p.price,p.v45TermMonths,p.vxUnlimitedMiles],['1Care',149,36,true]);
    assert.equal(ctx.__actualHasDeal(),false, 'configured defaults alone must not pause the first screenshot');

    // Call setters captured before the addon, as an old event closure can do.
    // Their real native update paths must still return to the configured offer.
    ctx.__capturedPriceSetter(p.id,'price','999');
    ctx.__capturedTermSetter(p.id,'months','72');
    assert.deepEqual([p.price,p.v45TermMonths],[149,36]);

    p.vxOneCareOffer.touched=true;
    assert.equal(ctx.__actualHasDeal(),true, 'an intentional package choice protects the existing deal');
    p.vxOneCareOffer.touched=false;p.vxTaxDecision={status:'manual'};
    assert.equal(ctx.__actualHasDeal(),true, 'a manual tax choice protects the existing deal');
    delete p.vxTaxDecision;p.vxOneCarePlaceholder=false;p.source='Darwin screenshot';
    assert.equal(ctx.__actualHasDeal(),true, 'a captured 1Care row is real deal information');

    // Price and tax use the live tier rows even before a rendering cycle.
    ctx.state.form.dealtype='CASH';
    Object.assign(ctx.v38Structure,{sellingPrice:20000,cashDown:0,totalFees:100,totalTaxes:1000,tradeAllowance:0,tradePayoff:0});
    p.price=799;p.v47Taxable=true;
    assert.equal(ctx.v38Pricing('premium').sum,149);
    assert.equal(ctx.v38Pricing('premium').value,'21249');
    assert.equal(ctx.v47Details('premium').vehicle,14.9);
    const vsc=product('vsc','Service contract','vsc',{price:2400,v38SPP:true,v47Taxable:true});
    ctx.v34Deal.products.push(vsc);ctx.v38Packages.premium.push('vsc');
    ctx.state.form.dealtype='FINANCE';
    Object.assign(ctx.v38Structure,{term:60,apr:0,basePayment:0});
    Object.assign(ctx.v38Baseline,{amountFinanced:20000,productTotal:0,basePayment:0,term:60,apr:0,
      sellingPrice:20000,cashDown:0,totalFees:100,totalTaxes:1000,tradeAllowance:0,tradePayoff:0});
    const quote=ctx.v38Pricing('premium');
    assert.equal(quote.bankPay,(20000+149)/60);
    assert.equal(quote.sppPay,100);
    assert.equal(ctx.v47Details('premium').spp,240);
    ctx.__capturedPriceSetter(p.id,'price','0');
    assert.equal(ctx.v38Pricing('premium').sum,2400);
    assert.equal(ctx.v47Details('premium').vehicle,0);
  });

test('currency-formatted 1Care prices, including explicit $0, retain original evidence through two saves and recalls',async()=>{
  const cases=[
    [{price:'$0.00'},0],[{price:'$107.25'},107.25],[{price:'$1,249.99'},149],
    [{price:null,vxCapturedSellPrice:'$0.00'},0],[{price:null,v52ImportedPrice:'$98.40'},98.40],
    [{price:249,vxConfiguredOffer:{version:1,price:249},vxCapturedSellPrice:'$103.20'},103.20],
    [{price:249,vxConfiguredOffer:{version:1,price:249},vxCapturedSellPrice:'$45',v52ManualPrice:true},149],
    [{price:'$0.00',vxCapturedSellPrice:'$149',v52ManualPrice:true},0],
    [{price:'',vxCapturedSellPrice:'$239.50'},149]
  ];
  for(const [input,expected] of cases){
    const ctx=setup([product('care','1Care','other',{source:'Darwin screenshot',monthly:3.60,vxCapturedMonthly:3.60,...input})]);
    Object.assign(ctx.v34Deal.facts,{payment:701.93,basePayment:620.71,productTotal:2427.61});
    for(let i=0;i<2;i++){
      const snap=ctx.v49Snapshot();
      const row=snap.deal.products[0];
      assert.equal(row.price,expected,JSON.stringify(input));
      assert.equal(row.vxCapturedSellPrice,input.price === '$1,249.99' ? 1249.99 : input.vxCapturedSellPrice);
      assert.equal(row.v52ImportedPrice,input.v52ImportedPrice);
      assert.equal(row.monthly,null);
      assert.equal(row.vxCapturedMonthly,3.60);
      assert.equal(snap.deal.facts.payment,701.93);
      assert.equal(snap.deal.facts.productTotal,2427.61);
      await ctx.v49Recall(snap);
    }
  }
});
