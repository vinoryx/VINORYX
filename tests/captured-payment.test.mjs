import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {Document} from './helpers/admin-dom.cjs';

const code=readFileSync(new URL('../lib/captured-payment.js', import.meta.url),'utf8');

function fixture(){
  const document=new Document();
  document.body.innerHTML='<div id="v34IncludedList"><section class="v38-tier active" data-v38-target="premium"><div class="v43-tier-payment"><span class="v43-payment-label"></span><span class="v43-payment-qualifier"></span></div></section></div>';
  const facts={term:60,apr:5,amountFinanced:30000,basePayment:620.71,payment:701.93,productTotal:2427.61};
  const captured=(id,price,monthly)=>({id,price,monthly,vxCapturedSellPrice:price,source:'Darwin screenshot',v59DarwinStatus:'accepted',v38OriginalDecision:'included'});
  const products=[captured('GAP',927.61,31.03),captured('TW',1500,50.18)];
  const baseQuote={value:'$666.52',bankPay:666.52,sum:2427.61,period:'monthly',info:'Estimated from the original base.',v59Estimated:true};
  const nativePrice=()=>({...baseQuote});
  const context=vm.createContext({document,state:{form:{dealtype:'FINANCE'}},v34Deal:{products,facts,source:'Darwin screenshot'},v38Structure:{...facts},v47Tax:{rate:null,included:0},V38_TIERS:['premium','preferred','value'],v38TierRows:()=>products,v38Pricing:nativePrice,v42Price:nativePrice,v39PaymentCalc:nativePrice});
  vm.runInContext(code,context);
  return {context,products,facts,baseQuote,quote:()=>context.v38Pricing('premium'),document};
}

test('matched finance keeps the authoritative monthly payment, each line installment, and its rounding difference',()=>{
  const f=fixture();
  for(const fn of ['v42Price','v38Pricing','v39PaymentCalc']){
    const quote=f.context[fn]('premium');
    assert.equal(quote.value,'$701.93');assert.equal(quote.bankPay,701.93);assert.equal(quote.vxCapturedQuote,true);
  }
  assert.equal(Math.round(100*(f.facts.payment-f.facts.basePayment)),8122);
  assert.equal(Math.round(100*f.products.reduce((sum,p)=>sum+p.monthly,0)),8121);
  f.baseQuote.sum=2427.6099999999997;assert.equal(f.quote().vxCapturedQuote,true);
  f.products.push({id:'zero-care',price:0});assert.equal(f.quote().vxCapturedQuote,true);
  f.context.VXCapturedPayment.labelMenu();
  assert.equal(f.document.querySelector('.v43-payment-qualifier').textContent,'Selected package · Darwin quote');
});

test('modified finance, capped imported amounts, unverifiable sources, SPP, tax, OTD and lease stay with their own quote',()=>{
  for(const change of [
    f=>f.products.push({id:'extra-care',price:149}),f=>{f.products[0].price=149;},
    f=>{f.context.v38Structure.term=48;},f=>{f.context.v38Structure.apr=6;},
    f=>{f.context.v38Structure.cashDown=500;},f=>{f.context.v38Structure.amountFinanced=31000;},
    f=>{f.context.v38Structure.displayFrequency='weekly';},f=>{f.context.v38Structure.displayFrequency='otd';},
    f=>{f.context.state.form.dealtype='LEASE';},f=>{f.context.state.form.dealtype='CASH';},
    f=>{f.products[1].v38SPP=true;},f=>{f.baseQuote.sppSelected=true;},f=>{f.baseQuote.sum=2500;},
    f=>{f.context.v47Tax.rate=8;},f=>{f.products[1].vxTaxDecision={status:'manual'};},
    f=>{f.facts.productTotal=2000;},f=>{delete f.facts.payment;},f=>{f.facts.payment='$';},
    f=>{delete f.products[0].vxCapturedSellPrice;},f=>{f.products[0].v59DarwinStatus='unverified';},
    f=>{f.products[0].v59PriceUncertain=true;},f=>{f.context.v34Deal.source='Manager added';},
    f=>{f.context.v38TierRows=()=>[f.products[1],{id:'replacement',price:927.61}];}
  ]){
    const f=fixture();change(f);assert.equal(f.quote().value,'$666.52',String(change));assert.notEqual(f.quote().vxCapturedQuote,true,String(change));
  }
});

test('an unmarked OCR table matches only when both sell totals and original installments reconcile without recording customer acceptance',()=>{
  const sample=()=>{
    const f=fixture();for(const p of f.products)Object.assign(p,{v38OriginalDecision:'review',v59DarwinStatus:'unverified',v59PriceUncertain:false,v59StatusSource:'not-detected'});
    return f;
  };
  const good=sample(),quote=good.quote();
  assert.equal(quote.value,'$701.93');assert.equal(quote.vxCapturedAccounting,true);
  good.context.VXCapturedPayment.labelMenu();assert.match(good.document.querySelector('.v43-payment-qualifier').textContent,/Darwin screenshot/);
  for(const p of good.products){assert.equal(p.v38OriginalDecision,'review');assert.equal(p.v59DarwinStatus,'unverified');}
  for(const change of [f=>{f.products[1].monthly=42;},f=>{f.products[0].monthly=null;},f=>{f.products[1].v59StatusSource='conflicting-status-evidence';},
    f=>{f.products[1].price=1250;},f=>{f.facts.payment=702;},f=>{f.products[0].vxOriginalScreenshotExcluded=true;},
    f=>{f.context.v38TierRows=()=>[f.products[1],{id:'other',price:927.61}];}]){
    const f=sample();change(f);assert.notEqual(f.quote().vxCapturedQuote,true,String(change));
  }
});
