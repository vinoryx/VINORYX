import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createContext, runInContext} from 'node:vm';
import {darwinPrecision} from '../lib/darwin-precision.mjs';

const context = createContext({
  v58Median(values) { const sorted = [...values].sort((a,b) => a-b); return sorted[Math.floor(sorted.length/2)]; },
  canonicalModel(value) { return value; },
  v18CanonicalMake(value) { return value; },
});
runInContext(darwinPrecision, context);
const box = (text,x,y,width=40) => ({text, x0:x, x1:x+width, y0:y-7, y1:y+7, y, x:x+width/2, confidence:98});
const row = (y,...words) => ({y, words});
function syntheticTable(offset, partialMonthly = false) {
  const priceHeading=box('Sell',offset+330,100,29);
  const title=[box('Name',offset,100),priceHeading];
  const body=[
    row(140,box('Fictional VSC',offset,140),box('$2,125.00',offset+331,140,77),box('$46.33',offset+570,140,50)),
    row(177,box('Key Repair',offset,177),box('$815.00',offset+332,177,63),box('$17.87',offset+570,177,50)),
    row(211,box('Road Hazard',offset,211),box('$981.00',offset+331,211,63),box('$21.43',offset+571,211,50)),
    row(246,box('PRODUCT TOTAL',offset,246),box('$0.00',offset+330,246,40)),
  ];
  const table={firstY:120,bottomY:246,tableStart:offset-5,nameRight:offset+360,
    priceLeft:offset+375,priceRight:offset+950,monthlyHeadingLeft:null,monthLeft:null,
    monthRight:offset+960,cells:{},partialMonthly};
  return context.vxPrecisionTable(table,body,title,priceHeading,null,16);
}

test('shifted quote tables retain the left-aligned sell lane when the monthly label is missed', () => {
  for (const offset of [92,610]) {
    const table=syntheticTable(offset);
    assert.ok(table.priceLeft<offset+330,'Include the actual monetary text');
    assert.equal(table.precision.priceStart,offset+331);
    assert.equal(table.monthInferred,true);
    assert.equal(table.monthlyHeadingLeft,offset+570);
    assert.ok(table.priceRight<table.monthlyHeadingLeft);
    assert.ok(table.monthRight<offset+850,'Do not consume an adjacent panel');
  }
});

test('a visibly cropped Monthly heading does not authorize a monthly inference', () => {
  const table=syntheticTable(180,true);
  assert.equal(table.monthLeft,null);
  assert.equal(table.monthInferred,undefined);
  assert.ok(table.priceLeft<510);
});

test('standalone currency accepts full cents and zero but rejects ambiguous torn tokens', () => {
  for (const [raw,value] of [['$0.00',0],['$2,125.00',2125],['$46.33',46.33],['$4,1',null],['$1,333.',null],['57890',null],['9,75.00',null]]) {
    assert.equal(context.vxPrecisionCurrency(raw),value,raw);
  }
});

test('model wraps into the purchased vehicle cell without consuming an adjacent panel', () => {
  const year=box('2026',395,200);
  const next=row(221,box('Example',395,221),box('VIN',751,221));
  assert.deepEqual([...context.vxPrecisionVehicleWrap([next],{y:200},year,[])],['Example']);
  assert.deepEqual([...context.vxPrecisionVehicleWrap([row(221,box('VIN',395,221))],{y:200},year,['17'])],[]);
});

test('same-deal merge matches the canonical captured offer when OCR picker glyphs change', async () => {
  const {readFileSync}=await import('node:fs');
  const {installDarwinScreenshotReader}=await import('../lib/darwin-screenshot-reader.mjs');
  const source=process.env.VINORYX_CURRENT_BUILD;
  if(!source)return;
  const native=installDarwinScreenshotReader(readFileSync(source,'utf8'));
  const start=native.indexOf('function vxMatchImportedOffers(');
  const end=native.indexOf('function v59Reconcile(',start);
  assert.ok(start>0&&end>start);
  const env=createContext({
    v59NameClassification:()=>({mapped:true}),
    v59Key:value=>value.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim(),
    v34CleanProductName:value=>value.replace(/[^a-z0-9 ]/gi,'').trim(),
    v59Finite:value=>value==null?null:Number(value),
  });
  runInContext(native.slice(start,end),env);
  const older={id:'quote-4',name:'Fictional Appearance Combo',v59SourceKey:'fictional appearance combo#0',
    v59NameRaw:'Fictional Appearance Combo ¥%',vxCapturedSellPrice:1225,v59CapturedCoverage:{}};
  const next={...older,id:'quote-8',v59NameRaw:'Fictional Appearance Combo V'};
  assert.equal(env.vxMatchImportedOffers([older],[next]).length,1);
  assert.equal(next.id,older.id);
  assert.throws(()=>env.vxMatchImportedOffers([older],[{...next,vxCapturedSellPrice:1995}]),/could not be matched safely/);
});
