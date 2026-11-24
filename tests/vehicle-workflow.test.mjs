import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
import {Document,Event} from './helpers/admin-dom.cjs';

const code=readFileSync(new URL('../lib/vehicle-workflow.js',import.meta.url),'utf8');
const currentBuild=process.env.VINORYX_CURRENT_BUILD?readFileSync(process.env.VINORYX_CURRENT_BUILD,'utf8'):null;
const VIN='1HGCM82633A004352',OTHER='1M8GDM9AXKP042788';
const plain=value=>JSON.parse(JSON.stringify(value));
function word(text,x,y=100,w=String(text).length*7){return {text,x0:x,x1:x+w,y0:y-6,y1:y+6,x:x+w/2,y,confidence:95};}
function line(...words){return {words,text:words.map(w=>w.text).join(' '),y:words[0]?.y||0,x0:words[0]?.x0||0,x1:words.at(-1)?.x1||0};}
function panel(vin=VIN,{left=100,lane=350,top=100,heading='Purchased vehicle',label='VIN'}={}){
  const parts=heading.split(' '),head=[];let x=left;for(const part of parts){const w=word(part,x,top);head.push(w);x=w.x1+7;}
  return [line(...head),line(word('Vehicle',left,top+30),word('2024',lane,top+30),word('Honda',lane+38,top+30),word('Accord',lane+82,top+30)),line(word(label,left,top+60),word(vin,lane,top+60)),line(word('Miles',left,top+90),word('12345',lane,top+90))];
}
function fixture({vehicle={},manager=false,setVIN}={}){
  const doc=new Document(),calls={save:0,slides:0,decode:[],committed:0};
  for(const k of ['vin','year','make','model','odometer','inservice','transaction']){const input=doc.createElement('input');input.id='fld_'+k;doc.body.append(input);}
  const quick=doc.createElement('input');quick.id='vinQuickTop';doc.body.append(quick);
  let managerDoc=null;if(manager){managerDoc=new Document();managerDoc.body.classList.add('vx-private');managerDoc.body.innerHTML='<div id="vxManagerDetailsColumn"><section id="vxCustomerControls"></section><details id="vxVehicleVerify"><fieldset id="vxVehicleCondition"></fieldset><small id="vxVehicleConditionNote"></small><section id="vxSaleDesignation"></section></details><section id="v59MondayFinance"></section></div>';}
  let epoch=1,context;
  const worker={recognize:async result=>result};
  const session={
    get epoch(){return epoch;},begin(){return {epoch,snapshot:{}};},
    async prepare(token,facts,fields){token.identity={...facts,...fields};token.choice='same';for(const [k,v]of Object.entries(context.state.form._vxManualFields||{})){facts[k]=v;fields[k]=v;}return 'same';},
    committed(token){calls.committed++;return token.identity;},finish(){},
    mark(k,v){context.state.form._vxManualFields={...context.state.form._vxManualFields,[k]:v};}
  };
  const vinService={
    synchronize(){const f=context.state.form;const r=f._vxVinIdentity;if(r?.manual)for(const [k,v]of Object.entries(r.manual))f[k]=v;return r;},
    async setVIN(vin,options){calls.decode.push({vin,options});if(setVIN)await setVIN(vin,options);context.state.form.vin=vin;context.v34Deal.facts.vin=vin;session.mark('vin',vin);return true;},
    setManualFields(fields){const f=context.state.form;f._vxVinIdentity={version:1,vin:f.vin||'',manual:{...f._vxVinIdentity?.manual,...fields}};Object.assign(f,fields);},retry(){calls.decode.push('retry');}
  };
  context=createContext({document:doc,console,state:{form:{...vehicle}},v34Deal:{facts:{...vehicle}},v34Dirty:false,v59QC:{importBusy:false},v20Busy:false,v49Restoring:false,
    v38Manager:managerDoc?{closed:false,document:managerDoc}:null,VXDealSession:session,VXVinIdentity:vinService,
    v58Median:values=>values.sort((a,b)=>a-b)[Math.floor(values.length/2)],
    v58OcrWords:result=>result.words||[],v58GroupLines:words=>{const groups=new Map();for(const w of words){if(!groups.has(w.y))groups.set(w.y,[]);groups.get(w.y).push(w);}return [...groups.values()].map(words=>line(...words.sort((a,b)=>a.x0-b.x0))).sort((a,b)=>a.y-b.y);},
    v20GetWorker:async()=>worker,
    vx57PurchasedVehicle:rows=>{const r=rows.find(r=>/^Vehicle /.test(r.text));if(!r)return {};const m=r.text.match(/^Vehicle (\d{4}) (\w+) (\w+)/);return m?{year:m[1],make:m[2],model:m[3]}:{};},
    v38RenderManager:()=>true,v38OpenManager:()=>true,v38RenderMenu:()=>true,
    v49ScheduleSave:()=>calls.save++,v46ScheduleVisibleSlides:()=>calls.slides++,
    collectForm:()=>({...context.state.form,transaction:'STALE'}),
    v34SyncCoreDealData:()=>{},VXPrivateVehicle:{open:()=>false,focusIssue:()=>false},
    v59CleanupValidDate:date=>date<='2026-11-19'
  });
  runInContext(`
    const weights=[8,7,6,5,4,3,2,10,0,9,8,7,6,5,4,3,2],trans={A:1,B:2,C:3,D:4,E:5,F:6,G:7,H:8,J:1,K:2,L:3,M:4,N:5,P:7,R:9,S:2,T:3,U:4,V:5,W:6,X:7,Y:8,Z:9};
    function v35CheckDigit(vin){const total=[...vin].reduce((sum,c,i)=>sum+(trans[c]??Number(c))*weights[i],0),n=total%11;return n===10?'X':String(n);}
    function vxExactScreenshotVIN(raw){const vin=String(raw||'').replace(/[\\s-]/g,'').toUpperCase();if(!/^[A-HJ-NPR-Z0-9]{17}$/.test(vin))return '';return vin[8]===v35CheckDigit(vin)?vin:'';}
    function vxVehicleVINRows(){return [];}
    function v58ExtractDeal(){return {facts:{},fields:{}};}
  `,context);
  if(currentBuild){
    const start=currentBuild.indexOf('function vxExactScreenshotVIN(raw)'),end=currentBuild.indexOf('// A marked row can keep its price',start);
    assert.ok(start>0&&end>start,'Actual protected vehicle functions must be present');
    runInContext(currentBuild.slice(start,end),context);
  }
  runInContext(code,context);
  return {api:context.VXVehicleWorkflow,context,doc,manager:managerDoc,calls,session,worker,bump(){epoch++;},replace(vehicle={}){context.state.form={...vehicle};context.v34Deal.facts={...vehicle};}};
}

test('purchased VIN survives a wide label/value gap and carries its own vehicle identity',()=>{
  const f=fixture(),e=f.api.purchasedEvidence(panel(VIN,{lane:490}));
  assert.equal(e.vin,VIN);assert.equal(e.fields.make,'Honda');assert.equal(e.fields.model,'Accord');
});
test('VIN words split by OCR and punctuated VIN labels are read without guessing legal characters',()=>{
  const f=fixture(),rows=panel(VIN,{label:'V.I.N.'});
  rows[2]=line(word('V.I.N.',100,160),word(VIN.slice(0,8),350,160),word(VIN.slice(8),415,160));
  assert.equal(f.api.purchasedEvidence(rows).vin,VIN);
  rows[2]=line(word('VIN:'+VIN,100,160));
  assert.equal(f.api.purchasedEvidence(rows).vin,VIN);
  rows[2]=line(word('VIN',100,160),word(VIN.slice(0,-1)+'3',350,160));
  assert.equal(f.api.purchasedEvidence(rows),null);
});
test('purchased and trade panels on the same rows stay separate',()=>{
  const f=fixture(),a=panel(VIN,{heading:'Vehicle information'}),b=panel(OTHER,{left:650,lane:890,heading:'Trade vehicle'});
  const joined=a.map((row,i)=>line(...row.words,...b[i].words));
  const evidence=f.api.purchasedEvidence(joined);assert.equal(evidence?.vin,VIN);
  const trade=f.api.vehicleRows(joined).find(row=>row.role==='trade');assert.equal(trade.value.text,OTHER);
});
test('an unrelated Trade summary does not suppress the purchased VIN row retry',()=>{
  const f=fixture(),rows=panel(VIN,{heading:'Vehicle'});
  rows.splice(3,0,line(word('Stock',100,175),word('#',140,175),word('A004352',350,175)));
  rows.push(line(word('Trade',900,145)),line(word('2001',900,175),word('Nissan',950,175)));
  // Like the observed screenshot, both the vehicle description and VIN can
  // contain OCR errors. The anchored stock row still identifies this panel.
  rows[1]=line(word('Vehicle',100,130),word('SID',350,130),word('2024',380,130),word('Honda',420,130));
  rows[2]=line(word('VIN',100,160),word(VIN.slice(0,-1)+'3',350,160));
  assert.equal(f.api.vehicleRows(rows)[0].role,'ordinary');
  assert.equal(f.api.purchasedEvidence(rows),null,'an invalid VIN must still be reread, never guessed');
  rows[2]=line(word('VIN',100,160),word(VIN,350,160));
  assert.equal(f.api.purchasedEvidence(rows)?.vin,VIN);
});
test('a Trade heading in the actual VIN column still excludes it',()=>{
  const f=fixture(),rows=panel(VIN,{heading:'Trade'});
  rows.splice(3,0,line(word('Stock',100,175),word('#',140,175),word('A004352',350,175)));
  assert.equal(f.api.vehicleRows(rows)[0].role,'trade');
  assert.equal(f.api.purchasedEvidence(rows),null);
});
test('an unlabelled page VIN and a trade-only panel never become the purchased vehicle',()=>{
  const f=fixture();assert.equal(f.api.purchasedEvidence([line(word(VIN,350,100))]),null);
  assert.equal(f.api.purchasedEvidence(panel(VIN,{heading:'Trade information'})),null);
});
test('a dropped VIN label is recoverable only inside an explicit purchased panel',()=>{
  const f=fixture(),rows=panel();rows[2]=line(word(VIN,350,160));
  assert.equal(f.api.purchasedEvidence(rows)?.vin,VIN);
  const trade=panel(OTHER,{heading:'Trade vehicle'});trade[2]=line(word(OTHER,350,160));
  assert.equal(f.api.purchasedEvidence(trade),null);
});
test('second OCR layout evidence reaches native prepare after an empty first layout',async()=>{
  const f=fixture(),token=f.session.begin(),worker=await f.context.v20GetWorker();
  await worker.recognize({words:[word('Dashboard',100,20)]});
  await worker.recognize({words:panel().flatMap(row=>row.words)});
  const facts={},fields={};await f.session.prepare(token,facts,fields,[]);
  assert.equal(fields.vin,VIN);assert.equal(facts.vin,VIN);assert.equal(fields.model,'Accord');assert.equal(facts.vxVINCaptureSource,'Purchased vehicle panel');
  f.context.state.form={};f.context.v34Deal.facts={};f.session.committed(token);
  assert.equal(f.context.state.form.vin,VIN);assert.equal(f.context.v34Deal.facts.vin,VIN);
  f.session.finish(token);assert.equal(f.calls.committed,1);
});
test('conflicting purchased VIN reads remain unresolved and trade VIN cannot win a legacy parse',async()=>{
  const f=fixture(),token=f.session.begin();f.api.rememberLines(panel(VIN));f.api.rememberLines(panel(OTHER));
  const facts={vin:VIN},fields={vin:VIN};await f.session.prepare(token,facts,fields,[]);
  assert.equal(fields.vin,undefined);assert.equal(facts.vin,undefined);assert.match(facts.vxVINCaptureReview,/Conflicting/);
  f.session.finish(token);const t2=f.session.begin();f.api.rememberLines(panel(OTHER,{heading:'Trade vehicle'}));
  const a={vin:OTHER},b={vin:OTHER};await f.session.prepare(t2,a,b,[]);assert.equal(a.vin,undefined);assert.equal(b.vin,undefined);
});
test('two VIN panels with missing role headings cannot silently select the first VIN',async()=>{
  const f=fixture(),token=f.session.begin();
  f.api.rememberLines([line(word('VIN',100,100),word(VIN,300,100),word('VIN',650,100),word(OTHER,850,100))]);
  const facts={vin:VIN},fields={vin:VIN};await f.session.prepare(token,facts,fields,[]);
  assert.equal(fields.vin,undefined);assert.match(facts.vxVINCaptureReview,/purchased vehicle/);
});
test('VIN manual correction remains authoritative when a same-deal screenshot is merged',async()=>{
  const f=fixture({vehicle:{vin:OTHER,_vxManualFields:{vin:OTHER}}}),token=f.session.begin();f.api.rememberLines(panel(VIN));
  const facts={},fields={};await f.session.prepare(token,facts,fields,[]);
  assert.equal(fields.vin,OTHER);assert.equal(facts.vin,OTHER);
});
test('a new capture cannot inherit OCR evidence from the completed screenshot',async()=>{
  const f=fixture(),old=f.session.begin();f.api.rememberLines(panel(VIN));f.session.finish(old);
  const fresh=f.session.begin(),facts={},fields={};await f.session.prepare(fresh,facts,fields,[]);assert.equal(fields.vin,undefined);
  f.api.rememberLines(panel(VIN));f.bump();const nextFacts={},nextFields={};await f.session.prepare(fresh,nextFacts,nextFields,[]);assert.equal(nextFields.vin,undefined);
});
test('late OCR completion cannot add the previous vehicle to a new deal',async()=>{
  const f=fixture();let finish;const waiting=new Promise(resolve=>finish=resolve);
  f.worker.recognize=async()=>{await waiting;return {words:panel(VIN).flatMap(row=>row.words)};};
  f.session.begin();const worker=await f.context.v20GetWorker(),pending=worker.recognize({});
  f.bump();f.replace({});const next=f.session.begin();finish();await pending;
  const facts={},fields={};await f.session.prepare(next,facts,fields,[]);assert.equal(fields.vin,undefined);assert.equal(facts.vin,undefined);
});
test('one edit updates all shared fields, native collectors and zero mileage without a network wait',async()=>{
  const f=fixture(),values={vin:VIN,year:'2024',make:'Honda',model:'Accord',trim:'Touring',bodyStyle:'Sedan',odometer:'0',inservice:'2024-08-15',transaction:'2026-11-19'};
  await f.api.setFields(values);
  assert.deepEqual(plain(f.api.snapshot()),values);
  for(const [k,v]of Object.entries(values)){assert.equal(f.context.state.form[k],v);assert.equal(f.context.v34Deal.facts[k],v);const native=f.doc.getElementById('fld_'+k);if(native&&k!=='model')assert.equal(native.value,v);}
  assert.equal(f.doc.getElementById('vinQuickTop').value,VIN);
  assert.equal(f.context.collectForm().transaction,'2026-11-19');
  assert.equal(f.calls.decode[0].options.deferLookup,true);assert.ok(f.calls.slides>0);assert.ok(f.calls.save>0);
});
test('invalid edits and an earlier deal editor cannot modify the current vehicle',async()=>{
  const f=fixture({vehicle:{vin:VIN,odometer:'123'}}),scope={epoch:1,form:f.context.state.form};
  await assert.rejects(f.api.setFields({vin:'1HG'}),/17 VIN/);assert.equal(f.context.state.form.vin,VIN);
  await assert.rejects(f.api.setFields({inservice:'2026-02-30'}),/valid date/);
  await assert.rejects(f.api.setFields({odometer:'2.5'}),/whole miles/);
  f.replace({vin:OTHER});await assert.rejects(f.api.setFields({odometer:'20'},scope),/deal changed/i);assert.equal(f.context.state.form.odometer,undefined);
});
test('manual cleared dates remain cleared and a replacement form cannot resurrect the last vehicle',async()=>{
  const f=fixture({vehicle:{vin:VIN,inservice:'2024-01-01',transaction:'2026-11-18'}});
  await f.api.setFields({inservice:'',transaction:''});f.context.v34Deal.facts.inservice='2024-01-01';f.api.synchronize();
  assert.equal(f.context.state.form.inservice,'');assert.equal(f.context.v34Deal.facts.inservice,'');
  f.replace({});f.api.synchronize();assert.equal(f.api.snapshot().vin,'');assert.equal(f.api.snapshot().transaction,'');
});
test('Manager has one vehicle editor with trim and body style and native vehicle links focus it',()=>{
  const f=fixture({manager:true,vehicle:{vin:VIN,year:'2024',make:'Honda',model:'Accord',odometer:'12345'}});
  f.api.mount();f.context.v38RenderManager();
  assert.equal(f.manager.querySelectorAll('#vxUnifiedVehicle').length,1);
  assert.equal(f.manager.querySelectorAll('[data-vx-vehicle-field]').length,9);
  assert.ok(f.manager.querySelector('[data-vx-vehicle-field=trim]'));
  assert.ok(f.manager.querySelector('[data-vx-vehicle-field=bodyStyle]'));
  assert.equal(f.manager.getElementById('vxUnifiedVehicle').previousElementSibling.id,'v59MondayFinance');
  assert.equal(f.manager.getElementById('vxVehicleCondition').parentElement.id,'vxUnifiedVehicle');
  assert.equal(f.manager.getElementById('vxSaleDesignation').parentElement.id,'vxUnifiedVehicle');
  assert.match(f.manager.getElementById('vxUnifiedVehicleStyle').textContent,/#vxVehicleVerify\{display:none!important\}/);
  f.context.VXPrivateVehicle.open(f.manager,'vin');assert.equal(f.manager.activeElement.dataset.vxVehicleField,'vin');
});

test('paired Customer, Vehicle and Deal columns read only their own cells without substituting an invalid VIN', () => {
  const f=fixture(), rows=[
    line(word('Customer',40,100),word('Vehicle',480,100),word('Deal',960,100)),
    line(word('Taylor',40,128),word('Example',94,128),word('2024',480,128),word('Chevrolet',524,128),word('Equinox',608,128),word('Finance',960,128)),
    line(word('Deal',40,154),word('number:',79,154),word('820001',135,154),word('VIN:',480,154),word('1G1YB2D45R5103813',519,154),word('Stock:',960,154)),
    line(word('Odometer:',480,177),word('12000',553,177)),
  ];
  const {facts,fields}=f.context.v58ExtractDeal({},rows.flatMap(r=>r.words),rows,null);
  for(const result of [facts,fields]){
    assert.equal(result.customer,'Taylor Example');
    assert.equal(String(result.year),'2024');
    assert.equal(result.make.toLowerCase(),'chevrolet');
    assert.equal(result.model.toLowerCase(),'equinox');
    assert.equal(String(result.odometer),'12000');
    assert.ok(!result.vin);
  }
});
