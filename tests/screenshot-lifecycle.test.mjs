import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import {lifecycleScript, installScreenshotLifecycle} from '../lib/screenshot-lifecycle.mjs';

function fixture() {
  let t=0, epoch=7;
  const timers=new Map(),events=new Map();
  const page=vm.createContext({performance:{now:()=>t}, URL,
    document:{baseURI:'https://review.example/app'}, VXDealSession:{get epoch(){return epoch;}},
    Worker:class FixtureWorker{stops=0;terminate(){this.stops++;}},
    addEventListener:(name,cb)=>events.set(name,cb),
    setTimeout:(fn,delay)=>{const id=Symbol();timers.set(id,{fn,at:t+delay});return id;},
    clearTimeout:id=>timers.delete(id)});
  const runtime=vm.runInContext(lifecycleScript+'\nvxScreenshotRead',page);
  function advance(ms) {t+=ms;for(const [id,timer] of timers)if(timer.at<=t){timers.delete(id);timer.fn();}}
  return {page,runtime,advance,newDeal(){epoch++;runtime.cancelForDealChange();},unload:()=>events.get('pagehide')(), timers};
}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function fakeWorker() {
  return {terminations:0,terminate(){this.terminations++;},
    recognize:async()=>({data:{}}),setParameters:async()=>{}};
}

test('local diagnostic contains resource counts and durations without customer data',async()=>{
  const f=fixture(),r=f.runtime,token=r.begin({name:'secret-buyer.png',size:14866915});
  const w=fakeWorker();let reset=0;
  const leased=await r.worker('primary',()=>{f.advance(7);return w;},()=>reset++);
  await leased.recognize({});r.transition(token,'commit');
  token.canvas={width:3440,height:1440};
  r.end(token,'committed');r.end(token,'failed');
  const d=f.page.VXScreenReadDiagnostics.latest();
  assert.equal(w.terminations,1);assert.equal(reset,1);
  assert.equal(d.workersCreated,1);assert.equal(d.workersRetired,1);
  assert.equal(d.workerLifetimesMs[0].ms,7);
  assert.equal(d.releasedCanvasPixels,3440*1440);assert.equal(token.canvas,null);
  assert.equal(d.stages.primaryRecognize.calls,1);assert.equal(d.status,'committed');
  assert.doesNotMatch(JSON.stringify(d),/secret|buyer|png/);
  d.status='edited';assert.equal(f.page.VXScreenReadDiagnostics.latest().status,'committed');
});

test('timeout retires an uninitialized WASM thread and permits another import',async()=>{
  const f=fixture(),r=f.runtime,t=r.begin({size:9}),Native=f.page.Worker;
  let pending,thread,reset=0;
  const start=r.worker('primary',()=>{
    thread=new f.page.Worker('https://review.example/ocr/tesseract-5.1.1/worker.min.js');
    return new Promise(resolve=>{pending=resolve;});
  },()=>reset++);
  const expired=assert.rejects(start,/stopped responding/);await tick();
  assert.equal(f.page.Worker,Native,'native global restored before work continues');
  f.advance(60000);await expired;
  r.end(t,'timeout');assert.equal(thread.stops,1);assert.equal(reset,1);
  const next=r.begin({size:11}),w=fakeWorker();
  const second=await r.worker('primary',()=>w,()=>{});await second.recognize({});
  const late=fakeWorker();pending(late);await tick();assert.equal(late.terminations,1);
  assert.equal(w.terminations,0);r.end(next,'committed');
});

test('stuck recognition cannot advance to commit; next screenshot starts cleanly',async()=>{
  const f=fixture(),r=f.runtime,c=r.begin({size:12}),w=fakeWorker();
  let done;
  w.recognize=()=>new Promise(resolve=>done=resolve);
  const raw=await r.worker('primary',()=>w,()=>{});
  const waiting=raw.recognize({}),rejected=assert.rejects(waiting,/Paste the screenshot again/);
  await tick();f.advance(60000);await rejected;
  assert.throws(()=>r.transition(c,'prepare'),/stopped responding/);
  r.end(c,'timeout');assert.equal(w.terminations,1);
  done('stale text');await tick();assert.equal(f.page.VXScreenReadDiagnostics.latest().status,'timeout');
  assert.equal(f.timers.size,0);
});

test('deal change during decode closes a late bitmap without applying its content',async()=>{
  const f=fixture(),r=f.runtime,c=r.begin({size:50});let resolve,closed=0;
  const p=r.stage(c,'decode',()=>new Promise(done=>resolve=done),bitmap=>bitmap.close());
  const stale=assert.rejects(p,e=>e.vxStale===true);await tick();
  f.newDeal();await stale;r.end(c,'stale');resolve({close(){closed++;}});
  await tick();assert.equal(closed,1);
  assert.equal(f.page.VXScreenReadDiagnostics.latest().endEpoch,8);
});

test('page exit closes existing workers and rejects pending stages',async()=>{
  const f=fixture(),r=f.runtime,c=r.begin({size:400}),w=fakeWorker();
  await r.worker('vin',()=>w,()=>{});const p=r.stage(c,'decode',()=>new Promise(()=>{}));
  const stale=assert.rejects(p,e=>e.vxStale===true);await tick();f.unload();await stale;
  assert.equal(w.terminations,1);assert.equal(f.page.VXScreenReadDiagnostics.latest().status,'page-ended');
});

const nativePath=process.env.VINORYX_V49_OWNER_FIXTURE;
test('mounted v49 source is transformed at the native chooser, clipboard reader and session boundaries',{skip:nativePath?false:'Set VINORYX_V49_OWNER_FIXTURE to the saved native v49 Manager'},()=>{
  const native=readFileSync(nativePath,'utf8');
  const patched=installScreenshotLifecycle(native);
  for(const anchor of ['const attempt=vxScreenshotRead.begin(file)','v34ReadFullScreenshot(file,bitmap,attempt)',
    "vxScreenshotRead.transition(diagnostic,'prepare')","vxScreenshotRead.transition(diagnostic,'commit')","vxScreenshotRead.worker('vin'"])
    assert.ok(patched.includes(anchor),anchor);
  assert.equal(patched.split('vxScreenshotRead.cancelForDealChange();').length-1,2);
});

test('a VIN reread timeout inside partial import preparation cannot commit fields or product names',
  {skip:nativePath?false:'Set VINORYX_V49_OWNER_FIXTURE to the saved native v49 Manager'},async()=>{
  const source=installScreenshotLifecycle(readFileSync(nativePath,'utf8'));
  const from=source.indexOf('async function v20ReadScreenshot(file,'),to=source.indexOf('\n}',source.indexOf('finally{vxScreenshotRead.end(diagnostic,outcome);v20Busy=false;',from))+2;
  assert.ok(from>=0&&to>from);
  for(const catalog of [false,true]){
    const f=fixture(),r=f.runtime, native=source.slice(from,to),events=[];
    const element={classList:{add(){},remove(){}}};
    let captured='verified',saved, token;
    const session={
      get epoch(){return 7;},begin(){return token={mutated:false};}, assert(){},
      async prepare(){
        // Native prepare snapshots the current deal. Its opportunistic VIN
        // reread catches local OCR errors before native preparation returns.
        saved=captured;token.mutated=true;captured='preparing';
        const pending=r.stage(r.current,'vinSourceDecode',()=>new Promise(()=>{})).catch(()=>{});
        await tick();f.advance(60000);await pending;
      },
      failed(_t,e){events.push(e.vxReadTimeout?'timeout':'failure');if(token.mutated)captured=saved;},
      committed(){events.push('committed');},finish(){events.push('finish');}
    };
    Object.assign(f.page,{v20Busy:false,document:{getElementById:()=>element},v20Status(){},VXDealSession:session,
      v20ImageForOCR:async()=>({width:400,height:260}),v20GetWorker:async()=>({recognize:async()=>({data:{text:'fictional'}})}),
      v21LooksLikeCatalog:()=>catalog,v20ParseOCRText:()=>({customer:'example',make:'Honda'}),v20CoreFields:v=>v,
      v21ParseCatalog:()=>[{}],v21AdoptCatalog(){events.push('catalog-write');},
      v20DisplayReview(){events.push('field-write');}});
    vm.runInContext(native,f.page);
    await f.page.v20ReadScreenshot({type:'image/png',size:1234});
    assert.equal(captured,'verified');assert.deepEqual(events,['timeout','finish']);
    assert.equal(f.page.VXScreenReadDiagnostics.latest().status,'timeout');
  }
});
