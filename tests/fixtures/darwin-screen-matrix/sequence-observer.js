// Local fixture instrumentation; the native Manager performs every import.
const qaSession=window.VXDealSession, qaNativeEpoch=()=>qaSession.epoch;
let qaCurrent=null;
const qaTime=()=>Math.round(performance.now());
for (const name of ['begin','committed','failed','finish']){
  const previous=qaSession[name];
  qaSession[name]=function(...args){
    const result=previous.apply(this,args);
    if(!qaCurrent)return result;
    const item=qaCurrent;
    item.status.push(name);
    item.trace.push({event:name,at:qaTime()-item.start,epoch:qaNativeEpoch()});
    if(name==='begin'&&item.tag==='switch')setTimeout(()=>qaClickNew(),75);
    if(name==='failed')item.status.push(String(args[1]?.message||''));
    if(name==='finish')setTimeout(()=>{
      if(qaCurrent!==item)return;
      item.resolve({startedEmpty:item.empty,status:item.status,facts:qaOutcome(),trace:item.trace,
        diagnostics:globalThis.VXScreenReadDiagnostics?.latest?.() || null});
      qaCurrent=null;
    },100);
    return result;
  }
}
function runMatrixFile(file,entry,handle,tag){
  const f=qaOutcome();qaCurrent={tag,start:qaTime(),trace:[],status:[],empty:!f.darwinDealNumber&&!f.customer&&!f.store,resolve:handle};
  const staff=document.getElementById('vxControllerFrame')?.contentDocument;
  if(!staff?.getElementById('vxPasteScreenshot'))throw Error('Manager Paste button unavailable');
  const dt=new staff.defaultView.DataTransfer();dt.items.add(file);
  if(entry==='file'){
    const input=staff.querySelector('#vxManagerCapture input[type=file]');
    input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));
  }else staff.getElementById('vxPasteScreenshot').dispatchEvent(new staff.defaultView.ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:dt}));
}
function qaClickNew(){
  const staff=document.getElementById('vxControllerFrame')?.contentDocument;
  const button=staff?.getElementById('vxNewDeal')||document.getElementById('vxNewDeal');
  if(!button)throw Error('Native New deal button unavailable');
  const before=qaNativeEpoch();button.click();
  if(qaNativeEpoch()===before)throw Error('New deal failed to advance native epoch.');
}
function qaChooseSame(){const doc=document.getElementById('vxControllerFrame')?.contentDocument;
 const box=doc?.getElementById('vxImportDecision')||document.getElementById('vxImportDecision');
 if(box&&!box.hidden){const btn=[...box.querySelectorAll('button')].find(b=>/same|merge/i.test(b.textContent));if(btn)btn.click();}
}

function qaLiveProgress(){return {status:qaCurrent?.status||[],epoch:qaNativeEpoch(),busy:v59QC.importBusy,detail:document.getElementById('vxControllerFrame')?.contentDocument?.getElementById('vxDealSessionStatus')?.textContent||''};}
