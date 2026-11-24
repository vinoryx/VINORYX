import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

const read = name => readFileSync(new URL('../lib/' + name, import.meta.url), 'utf8');
const rules = read('protection-tax-rules.js'), integration = read('protection-tax.js');
const vin = '1HGCM82633A004352';
const nativeHTML = process.env.VINORYX_CURRENT_BUILD ? readFileSync(process.env.VINORYX_CURRENT_BUILD, 'utf8') : '';
const nativeTaxStart = nativeHTML.indexOf('function v47DealIdentity()');
const nativeTaxEnd = nativeHTML.indexOf('function v47Cents(', nativeTaxStart);
const nativeTax = nativeTaxStart >= 0 && nativeTaxEnd > nativeTaxStart ? nativeHTML.slice(nativeTaxStart, nativeTaxEnd) : '';
function fixture({stateCode = 'KS', dealerState = '', mode = 'FINANCE', products, rate = 9.1, vinValue = vin, storeId = '', directory = [], nativeEnsure = false} = {}) {
  const rows = products || [{id:'p1',name:'Premium Wrap VSC',category:'vsc',price:1000}];
  const context = createContext({
    state:{form:{vin:vinValue,dealtype:mode}},
    v34Deal:{facts:{vin:vinValue,state:stateCode,dealershipState:dealerState,darwinStoreId:storeId},products:rows},
    v47Tax:{state:stateCode,rate,rateEdited:true,included:0,flags:new Map()},
    v57Directory:directory,
    v47EnsureTax(){},
    v38Group:p=>p.category,
    v59Reconcile(prior,facts,fields,incoming){return {same:true,remap:new Map(prior.products.map((p,i)=>[String(p.id),String(incoming[i].id)]))};},
    v42Price(){return {value:'$620.71',label:'Monthly payment',info:'Vehicle payment.',sppLabel:'SPP payment'};},
    v38TierRows:()=>context.v34Deal.products,
    v42SeparateProduct:p=>!!p.v38SPP,
    v47Details(){
      const tax=context.v47Tax, taxed=context.v34Deal.products.filter(p=>p.v47Taxable===true);
      return {rate:tax.rate,missing:taxed.length>0&&tax.rate===null,invalidCredit:tax.included<0,vehicleMissing:taxed.length>0&&tax.rate===null};
    },
  });
  if (nativeEnsure) {
    assert.ok(nativeTax, 'The full native source must be available for this integration check.');
    runInContext(nativeTax, context);
    context.v47Key = context.v47DealIdentity();
  }
  runInContext(rules,context); runInContext(integration,context);
  return {context,api:context.VXProtectionTax,rows:context.v34Deal.products};
}
test('state rules load opposite tax treatments for the same optional VSC',()=>{
  for(const [stateCode,wanted] of [['KS',true],['TX',false],['CA',false],['NY',true]]){
    const {api,rows}=fixture({stateCode});
    assert.equal(rows[0].v47Taxable,wanted,stateCode);
    assert.equal(api.ruleFor(rows[0]).status,'auto');
    assert.ok(api.ruleFor(rows[0]).sources.length>0);
  }
});
test('1Care is maintenance despite its custom-card other category',()=>{
  const {api,rows}=fixture({products:[{id:'care',name:'1Care',category:'other',price:249}]});
  assert.equal(api.category(rows[0]),'maintenance'); assert.equal(rows[0].v47Taxable,true);
});
test('conditional and unverified rules remain unknown rather than false exemptions',()=>{
  const {api,rows}=fixture({stateCode:'VA'});
  assert.equal(rows[0].v47Taxable,undefined); assert.equal(rows[0].vxTaxDecision.status,'review');
  assert.equal(api.ruleFor(rows[0]).taxable,null);
  const missing=fixture({stateCode:'ZZ'});assert.equal(missing.rows[0].v47Taxable,undefined);
});
test('finance/cash rules do not silently become lease rules',()=>{
  const {api,rows}=fixture({stateCode:'KS',mode:'LEASE'});
  assert.equal(rows[0].v47Taxable,undefined);assert.match(api.ruleFor(rows[0]).note,/Lease/);
});
test('manual checkbox overrides survive redraws and same-deal replacement OCR rows',()=>{
  const {context,api,rows}=fixture();
  api.setManual(rows[0],false);
  for(let i=0;i<3;i++)api.synchronize();
  assert.equal(rows[0].v47Taxable,false);
  const incoming=[{id:'new-ocr-id',name:'Premium Wrap VSC',category:'vsc',price:1100,v47Taxable:false}];
  context.v59Reconcile({products:context.v34Deal.products},context.v34Deal.facts,{},incoming);
  context.v34Deal.products=incoming;
  api.synchronize();
  assert.equal(context.v34Deal.products[0].v47Taxable,false);
  assert.equal(context.v34Deal.products[0].vxTaxDecision.status,'manual');
});
test('Use state rule clears the override without promoting its old checkbox value',()=>{
  const {api,rows}=fixture();api.setManual(rows[0],false);api.useAutomatic(rows[0]);
  api.synchronize();assert.equal(rows[0].v47Taxable,true);assert.equal(rows[0].vxTaxDecision.status,'auto');
});
test('old saved checkbox choices are preserved as manual choices during migration',()=>{
  const {rows}=fixture({products:[{id:'old',name:'VSC',category:'vsc',price:1000,v47Taxable:false}]});
  assert.equal(rows[0].v47Taxable,false);assert.equal(rows[0].vxTaxDecision.status,'manual');
});
test('jurisdiction changes re-evaluate automatic choices and keep manual choices state-specific',()=>{
  const {context,api,rows}=fixture();api.setManual(rows[0],false);api.setState('NY');
  assert.equal(rows[0].v47Taxable,true);assert.equal(rows[0].vxTaxDecision.status,'auto');
  assert.equal(context.v47Tax.rate,null,'a prior local rate must not migrate');
  api.setState('KS');assert.equal(rows[0].v47Taxable,false);assert.equal(rows[0].vxTaxDecision.status,'manual');
});
test('tax decisions do not cross into a different deal',()=>{
  const {context,api,rows}=fixture();api.setManual(rows[0],false);
  context.state.form={vin:'2C3CDZAG5JH123456',dealtype:'FINANCE'};
  context.v34Deal={facts:{vin:'2C3CDZAG5JH123456',state:'KS'},products:[{id:'p1',name:'Premium Wrap VSC',category:'vsc',price:1500}]};
  api.synchronize();assert.equal(context.v34Deal.products[0].v47Taxable,true);
  assert.equal(context.v34Deal.products[0].vxTaxDecision.status,'auto');
});
test('conflicting buyer/store states require a deliberate jurisdiction selection',()=>{
  const {api,rows}=fixture({stateCode:'MO',dealerState:'KS'});
  assert.equal(api.status().conflict,true);assert.equal(rows[0].v47Taxable,undefined);
  api.setState('KS');assert.equal(api.status().conflict,false);assert.equal(rows[0].v47Taxable,true);
});
test('taxability never invents a rate or alters the imported product-tax credit',()=>{
  const {context,api,rows}=fixture({rate:null});context.v47Tax.included=38.52;api.synchronize();
  assert.equal(rows[0].v47Taxable,true);assert.equal(context.v47Tax.rate,null);assert.equal(context.v47Tax.included,38.52);
});
test('zero-price taxable coverage needs no rate, while positive or missing prices retain safeguards',()=>{
  const {context,rows}=fixture({rate:null,products:[{id:'vsc',name:'VSC',category:'vsc',price:0}]});
  assert.equal(context.v47Details('premium').vehicleMissing,false);
  rows[0].price=1000;assert.equal(context.v47Details('premium').vehicleMissing,true);
  rows[0].price=null;assert.equal(context.v47Details('premium').vehicleMissing,true);
  rows[0].price=0;context.v47Tax.included=-1;assert.equal(context.v47Details('premium').vehicleMissing,true);
});
test('an explicit bundled or exempt transaction is not overridden by the generic state rule',()=>{
  const {api,rows}=fixture();rows[0].bundled=true;api.synchronize();assert.equal(rows[0].v47Taxable,undefined);
});
test('reviewed corpus separates rules from rates and names every US jurisdiction',()=>{
  const {context}=fixture(), data=context.VXProtectionTaxRules;
  assert.equal(Object.keys(data.states).length,51);
  for(const [state,row] of Object.entries(data.states))for(const [category,rule] of Object.entries(row.rules)){
    assert.ok([true,false,null].includes(rule.taxable),state+' '+category);
    assert.equal(rule.rate,undefined);
    if(typeof rule.taxable==='boolean'){
      assert.ok(rule.sourceIds.length>0,state+' '+category);
      for(const id of rule.sourceIds)assert.match(row.sources[id].url,/^https:\/\//);
    }
  }
});
test('same-name offers keep independent manual checkbox choices',()=>{
  const {api,rows}=fixture({products:[{id:'one',name:'VSC',category:'vsc',price:1000,v59SourceKey:'VSC#0'},{id:'two',name:'VSC',category:'vsc',price:2000,v59SourceKey:'VSC#1'}]});
  api.setManual(rows[0],false);api.synchronize();
  assert.equal(rows[0].v47Taxable,false);assert.equal(rows[1].v47Taxable,true);
});
test('native OCR remap carries automatic provenance without turning it into manual input',()=>{
  const {context,api}=fixture();
  const incoming=[{id:'new',name:'VSC corrected OCR',category:'vsc',price:1000,v47Taxable:true}];
  context.v59Reconcile({products:context.v34Deal.products},context.v34Deal.facts,{},incoming);
  context.v34Deal.products=incoming;api.synchronize();api.setState('TX');
  assert.equal(incoming[0].v47Taxable,false);assert.equal(incoming[0].vxTaxDecision.status,'auto');
});
test('unknown positive product tax is visibly an estimate rather than a fully taxed quote',()=>{
  const {context,api,rows}=fixture({stateCode:'VA'});
  assert.match(context.v42Price('premium').label,/Estimate/);
  assert.match(context.v42Price('premium').info,/may not include/);
  api.setManual(rows[0],false);assert.equal(context.v42Price('premium').taxRulesPending,undefined);
});
test('Nebraska GAP waiver rule does not silently classify a generic GAP or insurance policy',()=>{
  const {api,rows}=fixture({stateCode:'NE',products:[{id:'gap',name:'GAP',category:'gap',price:600}]});
  assert.equal(rows[0].v47Taxable,undefined);
  rows[0].name='GAP waiver';api.synchronize();assert.equal(rows[0].v47Taxable,true);
  rows[0].description='Insurance policy';api.synchronize();assert.equal(rows[0].v47Taxable,undefined);
});
test('full state names and punctuated state abbreviations load the same rules',()=>{
  for(const [name,code] of [['Kansas','KS'],[' New York ','NY'],['N.Y.','NY'],['District of Columbia','DC'],['Washington, D.C.','DC']]){
    const {api,context}=fixture({stateCode:name});
    assert.equal(api.normalizeState(name),code);
    assert.equal(api.status().state,code);
    assert.equal(context.v47Tax.state,code);
  }
});
test('an incomplete state cannot use a plausible native two-letter truncation',()=>{
  const {api,context,rows}=fixture({stateCode:'New'});
  context.v47Tax.state='NE';api.synchronize();
  assert.equal(api.status().state,'');
  assert.equal(rows[0].v47Taxable,undefined);
  assert.equal(rows[0].vxTaxDecision.status,'review');
});
test('an exact current imported store supplies state without another address entry',()=>{
  const {api,context,rows}=fixture({stateCode:'',storeId:'041',directory:[{id:'041',state:'Kansas'},{id:'042',state:'Texas'}]});
  assert.equal(api.status().state,'KS');
  assert.equal(api.status().source,'Matched store directory');
  assert.equal(rows[0].v47Taxable,true);
  assert.equal(context.v47Tax.rate,null,'a state decision does not invent a local rate');
  context.v34Deal.facts.darwinStoreId='042';api.synchronize();
  assert.equal(api.status().state,'TX');assert.equal(rows[0].v47Taxable,false);
});
test('conflicting store directory states require review and a manager state can resolve it',()=>{
  const {api,rows}=fixture({stateCode:'',storeId:'041',directory:[{id:'041',state:'KS'},{id:'041',state:'MO'}]});
  assert.equal(api.status().conflict,true);assert.equal(rows[0].v47Taxable,undefined);
  api.setState('Kansas');assert.equal(api.status().conflict,false);assert.equal(rows[0].v47Taxable,true);
});
test('saved service-contract categories and approved mappings govern tax classification',()=>{
  const {api,rows}=fixture({products:[{id:'contract',name:'Platinum',category:'service_contract',price:1200}]});
  assert.equal(api.category(rows[0]),'vsc');assert.equal(rows[0].v47Taxable,true);
  rows[0].name='ESC + GAP';rows[0].category='other';api.synchronize();
  assert.equal(rows[0].v47Taxable,undefined,'a bundled label alone is not a verified tax category');
  rows[0].v38GroupOverride='vsc';api.synchronize();assert.equal(rows[0].v47Taxable,true);
});
test('a later product category correction preserves a manual checkbox until Use state rule',()=>{
  const {api,rows}=fixture({products:[{id:'contract',name:'Platinum',category:'other',price:1200}]});
  api.setManual(rows[0],false);
  rows[0].v38GroupOverride='vsc';api.synchronize();
  assert.equal(rows[0].v47Taxable,false);assert.equal(rows[0].vxTaxDecision.status,'manual');
  api.useAutomatic(rows[0]);api.synchronize();
  assert.equal(rows[0].v47Taxable,true);assert.equal(rows[0].vxTaxDecision.status,'auto');
});
test('a changed store does not keep the prior store local rate even within the same state',()=>{
  const {api,context}=fixture({stateCode:'KS',storeId:'041',directory:[{id:'041',state:'KS'},{id:'042',state:'KS'}]});
  assert.equal(context.v47Tax.rate,9.1);
  context.v34Deal.facts.darwinStoreId='042';api.synchronize();
  assert.equal(context.v47Tax.rate,null);assert.equal(context.v47Tax.rateEdited,false);
});
test('native VIN-key reset retains approved tax settings when a missing VIN is filled on the same deal',{skip:!nativeTax},()=>{
  const {api,context,rows}=fixture({vinValue:'',nativeEnsure:true});
  api.setManual(rows[0],false);context.v47Tax.included=38.52;
  const original=context.v47Tax;
  context.state.form.vin=vin;context.v34Deal.facts.vin=vin;api.synchronize();
  assert.notEqual(context.v47Tax,original,'actual native initializer reset its VIN-keyed object');
  assert.equal(context.v47Tax.rate,9.1);assert.equal(context.v47Tax.rateEdited,true);
  assert.equal(context.v47Tax.included,38.52);assert.equal(rows[0].v47Taxable,false);
  assert.equal(rows[0].vxTaxDecision.status,'manual');
});
test('native tax initializer still resets a genuinely different deal',{skip:!nativeTax},()=>{
  const {api,context,rows}=fixture({nativeEnsure:true});api.setManual(rows[0],false);
  context.v47Tax.included=38.52;
  context.state.form={vin:'2C3CDZAG5JH123456',dealtype:'FINANCE'};
  context.v34Deal={facts:{vin:'2C3CDZAG5JH123456',state:'KS'},products:[{id:'p1',name:'VSC',category:'vsc',price:1000}]};
  api.synchronize();
  assert.equal(context.v47Tax.rate,null);assert.equal(context.v47Tax.included,0);
  assert.equal(context.v34Deal.products[0].v47Taxable,true);assert.equal(context.v34Deal.products[0].vxTaxDecision.status,'auto');
});
