function qaOutcome() {
 const fields=state.form||{}, facts=v34Deal.facts||{}, store=globalThis.VXDealerIdentity?.snapshot()||{};
 const pick=(key)=>facts[key]??fields[key]??null;
 const products=(v34Deal.products||[]).filter(p=>p.source==='Darwin screenshot').map(x=>({name:x.name,price:x.price,monthly:x.monthly}));
 return {...Object.fromEntries(['customer','darwinDealNumber','year','make','model','vin','odometer','term','apr','amountFinanced','basePayment','payment','productTotal'].map(k=>[k,pick(k)])),store:store.storeId,region:store.region,dealer:store.name,products};
}
function runMatrixFile(file, entry) {
 const capture=globalThis.VXDealSession, status=[], startFacts=qaOutcome();
 for(const action of ['committed','failed','finish']) {
  const prior=capture[action];
  capture[action]=function(...args) {
   const result=prior.apply(this,args);
   status.push(action);
   if(action==='failed')status.push(String(args[1]?.message||''));
   if(action==='finish')setTimeout(()=>parent.postMessage({type:'result',status,startedEmpty:!startFacts.darwinDealNumber&&!startFacts.customer&&!startFacts.store,facts:qaOutcome()}, location.origin),100);
   return result;
  };
 }
 if(entry==='file'){
   const dt=new DataTransfer();dt.items.add(file);
   const input=document.getElementById('snipImageFile');input.files=dt.files;
   input.dispatchEvent(new Event('change',{bubbles:true}));return;
 }
 const dt=new DataTransfer();dt.items.add(file);document.body.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:dt}));
}
