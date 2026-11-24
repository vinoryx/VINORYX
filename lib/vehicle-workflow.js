/* VINORYX R5.10.13 — one purchased-vehicle record and one Manager editor.
 * Screenshot evidence stays local and scoped to its native import token.
 * Existing VIN decoding, deal merge/undo and presentation engines remain owners.
 */
(function vinoryxVehicleWorkflow() {
'use strict';
if (globalThis.VXVehicleWorkflow || typeof state === 'undefined') return;
const KEYS = ['vin', 'year', 'make', 'model', 'trim', 'bodyStyle', 'odometer', 'inservice', 'transaction'];
const IDENTITY = ['year', 'make', 'model'];
const text = value => String(value ?? '').trim();
const normalizeVIN = value => text(value).toUpperCase().replace(/[\s‐‑–—-]/g, '');
const form = () => state.form || (state.form = {});
const facts = () => typeof v34Deal !== 'undefined' ? (v34Deal.facts || (v34Deal.facts = {})) : {};
const epoch = () => globalThis.VXDealSession?.epoch;
const own = (object, key) => Object.prototype.hasOwnProperty.call(object || {}, key);
const validVIN = value => /^[A-HJ-NPR-Z0-9]{17}$/.test(normalizeVIN(value));
const median = values => {const sorted=values.filter(Number.isFinite).sort((a,b)=>a-b);return sorted.length?sorted[Math.floor(sorted.length/2)]:0;};
const height = word => Math.max(5, Number(word.y1)-Number(word.y0)||12);
const y = word => Number.isFinite(word.y)?word.y:(word.y0+word.y1)/2;
const call = (name, ...args) => {const fn=globalThis[name];if(typeof fn==='function')return fn(...args);};
let capture = null, synchronizing = false, refreshing = false;
const wrappedWorkers = new WeakSet();
function checkedVIN(raw) {
  const vin=normalizeVIN(raw).replace(/[OQ]/g,'0').replace(/I/g,'1');
  return typeof vxExactScreenshotVIN==='function'?vxExactScreenshotVIN(vin):'';
}
// Some Darwin dashboards place three headings on one line and their values on
// the next. Read each value in its own column, even if the VIN is unreadable.
function dashboardHeadings(row) {
  const words=row?.words||[];
  if(words.length!==3||!/^customer$/i.test(words[0].text)||!/^vehicle$/i.test(words[1].text)||!/^deal$/i.test(words[2].text))return false;
  return words[1].x0-words[0].x1>2*height(words[0])&&words[2].x0-words[1].x1>2*height(words[1]);
}
function readDashboardColumns(read,lines) {
  const rows=(lines||[]).filter(dashboardHeadings);
  if(rows.length!==1||!read?.facts||!read.fields)return;
  const header=rows[0],[customer,vehicle,deal]=header.words,h=height(vehicle);
  const below=lines.filter(row=>row.y>header.y&&row.y-header.y<=4*h);
  const values=below[0];
  if(!values)return;
  const cell=(row,left,right)=>row.words.filter(w=>w.x0>=left.x0-h*.65&&w.x0<right.x0-h*.65);
  const customerWords=cell(values,customer,vehicle),vehicleWords=cell(values,vehicle,deal);
  const buyer=customerWords.map(word=>word.text).join(' ');
  const headerValue=String(read.fields.customer||read.facts.customer||'').trim();
  if(!headerValue||/^vehicle\s+deal$/i.test(headerValue)){
    if(customerWords.length>=2&&customerWords.length<=8&&customerWords.every(w=>/^[\p{L}][\p{L}\p{M}.'’-]*$/u.test(w.text))&&
      Math.abs(customerWords[0].x0-customer.x0)<=h){
      read.facts.customer=read.fields.customer=buyer;
    }else if(/^vehicle\s+deal$/i.test(headerValue)){
      delete read.facts.customer;delete read.fields.customer;
    }
  }
  if(vehicleWords.length<3||!/^(?:19|20)\d{2}$/.test(vehicleWords[0].text)||Math.abs(vehicleWords[0].x0-vehicle.x0)>h)return;
  // The native vehicle parser already knows manufacturer names, multiword
  // models and allowed suffixes. Give it the paired label and bounded value.
  const paired=[vehicle,...vehicleWords];
  const parsed=typeof vx57PurchasedVehicle==='function'?vx57PurchasedVehicle([{...values,words:paired,text:paired.map(w=>w.text).join(' '),x0:vehicle.x0,x1:paired.at(-1).x1}]):{};
  if(!parsed.year||!parsed.make||!parsed.model)return;
  const candidates=lines.filter(row=>row.y>values.y&&row.y-values.y<=8*h).map(row=>cell(row,vehicle,deal));
  const mileage=candidates.map(words=>words.map(w=>w.text).join(' ').match(/^(?:odometer|mileage|miles)\s*[:#]?\s*(\d[\d,]{0,9})$/i)?.[1]).filter(Boolean);
  if(mileage.length===1){const miles=mileage[0].replace(/,/g,'');if(/^\d{1,8}$/.test(miles))parsed.odometer=miles;}
  for(const key of ['year','make','model','odometer'])if(text(parsed[key])){
    if(!text(read.fields[key]))read.fields[key]=parsed[key];
    if(!text(read.facts[key]))read.facts[key]=parsed[key];
  }
}
function headings(lines) {
  const found=[];
  for(const row of (lines||[]).filter(dashboardHeadings)){const w=row.words[1];found.push({role:'ordinary',x0:w.x0,x1:w.x1,y:row.y,h:height(w),label:w.text});}
  for(const row of lines||[])for(let i=0;i<(row.words||[]).length;i++){
    const words=[];
    for(const word of row.words.slice(i,i+5)){
      if(words.length&&word.x0-words.at(-1).x1>height(word)*3.5)break;
      words.push(word);
      const label=words.map(w=>w.text).join(' ').replace(/[|:#]/g,'').trim();
      let role='';
      if(/^(?:trade(?:[- ]?in)?)(?:\s+(?:vehicle|information|details))?$/i.test(label))role='trade';
      else if(/^(?:purchased|purchase|purchasing|selling|sold|sale|deal|new|used)\s+vehicle(?:\s+(?:information|details))?$/i.test(label))role='purchased';
      else if(/^vehicle\s+(?:information|details)$/i.test(label))role='ordinary';
      if(role)found.push({role,x0:words[0].x0,x1:words.at(-1).x1,y:row.y,h:height(words[0]),label});
    }
  }
  return found;
}
function labelledPanelRole(label, value, allHeadings) {
  const h=height(label);
  const candidates=allHeadings.filter(item=>item.y<=y(label)+h*.6&&y(label)-item.y<h*34&&
    item.x0>=label.x0-h*5&&item.x0<=Math.max(value.x0,label.x0+h*8));
  candidates.sort((a,b)=>b.y-a.y||Math.abs(a.x0-label.x0)-Math.abs(b.x0-label.x0));
  return candidates[0]||null;
}
const originalRows=typeof vxVehicleVINRows==='function'?vxVehicleVINRows:null;
function vehicleRows(lines) {
  const source=Array.isArray(lines)?lines:[],allHeadings=headings(source),rows=[];
  const legacy=originalRows?originalRows(source):[];
  const width=Math.max(1,...source.flatMap(row=>(row.words||[]).map(w=>w.x1)));
  const candidates=[];
  for(const row of source)for(let i=0;i<(row.words||[]).length;i++){
    const word=row.words[i],labelText=String(word.text||'').replace(/[.\s]/g,'');
    const inline=labelText.match(/^V[I1L]N[:#]([A-Z0-9-]{10,25})$/i);
    if(!inline&&!/^V[I1L]N[:#]?$/i.test(labelText))continue;
    const h=height(word),old=legacy.find(entry=>Math.abs(entry.label.x0-word.x0)<h&&Math.abs(y(entry.label)-y(word))<h);
    let value;
    if(inline){const x0=word.x0+(word.x1-word.x0)*4/labelText.length;value={...word,text:inline[1],x0,x:(x0+word.x1)/2};}
    else{
      const following=row.words.slice(i+1),first=following[0];
      // The value may be separated from its label by a wide responsive column.
      // Accept a direct valid VIN first; ordinary words never establish that lane.
      const parts=[];
      for(const next of following){
        if(!/^[A-Z0-9‐‑–—-]{1,25}$/i.test(next.text)||parts.length&&next.x0-parts.at(-1).x1>h*3)break;
        if(!parts.length&&next.x0-word.x1>Math.max(h*42,width*.4))break;
        parts.push(next);
        const joined=parts.map(item=>item.text).join('');
        if(normalizeVIN(joined).length>=17)break;
      }
      const joined=parts.map(item=>item.text).join('');
      if(parts.length&&(checkedVIN(joined)||old?.value?.vxMissing))value={...parts[0],text:joined,x1:parts.at(-1).x1,x:(parts[0].x0+parts.at(-1).x1)/2};
      else if(old?.value)value={...old.value};
      else if(first&&/^[A-Z0-9-]{10,19}$/i.test(first.text))value={...first};
      else{
        const peers=source.flatMap(other=>{
          const at=(other.words||[]).findIndex(w=>Math.abs(w.x0-word.x0)<h*2&&/^(?:vehicle|stock|miles|mileage|odometer)[:#]?$/i.test(w.text));
          if(at<0||Math.abs(other.y-row.y)>h*20)return [];
          const found=other.words.slice(at+1).find(w=>w.x0>other.words[at].x1+h&&!/^(?:#|number|no\.?)$/i.test(w.text));
          return found?[found.x0]:[];
        });
        if(peers.length){const lane=median(peers);value={text:'',x0:lane,x1:Math.min(width,lane+h*15),y0:word.y0,y1:word.y1,y:y(word),x:lane+h*7.5,vxMissing:true};}
      }
    }
    if(value)candidates.push({label:word,value,row,old});
  }
  // If OCR drops the VIN label, an exact VIN under an explicit purchased/trade
  // heading is still usable. An unlabelled VIN on an ambiguous page is not.
  for(const row of source)for(const word of row.words||[]){
    if(!checkedVIN(word.text)||candidates.some(c=>Math.abs(y(c.value)-y(word))<height(word)&&word.x0>=c.label.x0&&word.x0<=c.value.x1))continue;
    const heading=labelledPanelRole({...word,x0:Math.max(0,word.x0-height(word)*30)},word,allHeadings);
    if(!heading||heading.role==='ordinary')continue;
    const label={...word,text:'VIN',x0:heading.x0,x1:Math.min(word.x0-height(word),heading.x0+height(word)*2)};
    candidates.push({label,value:{...word},row,role:heading.role,heading});
  }
  for(const c of candidates){
    const h=height(c.label),heading=c.heading||labelledPanelRole(c.label,c.value,allHeadings);
    const previous=c.row.words[c.row.words.indexOf(c.label)-1];
    const inlineRole=previous&&c.label.x0-previous.x1<h*2&&/^trade(?:-?in)?$/i.test(previous.text)?'trade':'';
    let role=inlineRole||c.role||heading?.role||c.old?.role||'';
    const nextHeading=allHeadings.filter(item=>item.y>y(c.label)+h&&Math.abs(item.x0-c.label.x0)<h*7).sort((a,b)=>a.y-b.y)[0];
    const other=candidates.filter(item=>item!==c&&item.label.x0>c.label.x0+h*7&&Math.abs(y(item.label)-y(c.label))<h*28);
    const right=other.length?Math.min(...other.map(item=>item.label.x0))-h:Math.min(width,c.value.x1+h*6);
    const panel=source.filter(row=>row.y>=(heading?.y??y(c.label)-h*22)&&row.y<(nextHeading?.y??y(c.label)+h*22)).map(row=>{
      const words=(row.words||[]).filter(w=>w.x0>=c.label.x0-h*2&&w.x0<right);
      return {...row,words,text:words.map(w=>w.text).join(' '),x0:words[0]?.x0??0,x1:words.at(-1)?.x1??0};
    }).filter(row=>row.words.length);
    const local=panel.filter(row=>row.y<=y(c.label)+h*.5);
    // A separate Trade summary elsewhere on a Darwin page does not make the
    // labelled Vehicle / Stock / Miles panel a trade-in. Only a heading above
    // this same column can establish that role (resolved by labelledPanelRole).
    const localTrade=allHeadings.some(item=>item.role==='trade'&&item.y<=y(c.label)+h&&
      y(c.label)-item.y<h*34&&item.x0>=c.label.x0-h*5&&item.x0<=Math.max(c.value.x0,c.label.x0+h*8));
    if(!role&&candidates.length===1&&!localTrade&&
      panel.some(row=>/^(?:vehicle\s+(?:new\s+|used\s+)?(?:19|20)\d{2}|stock\s*(?:#|number|no\.?|:)?\s+\S)/i.test(row.text)))role='ordinary';
    rows.push({label:c.label,value:c.value,role,local,panel});
  }
  return rows;
}
function purchasedOption(panel, label) {
  const values = new Set(panel.map(row=>String(row.text||'').trim().match(label)?.[1]?.trim())
    .filter(value=>value&&value.length<=80&&/^[\p{L}\d][\p{L}\p{M}\d +&()./'-]*$/u.test(value)&&
      !/^(?:unknown|n\/?a|not available|none)$/i.test(value)));
  return values.size===1?[...values][0]:'';
}
function purchasedEvidence(lines,knownRows) {
  const rows=knownRows||vehicleRows(lines),selected=rows.filter(row=>row.role==='purchased'||row.role==='ordinary');
  const unique=[...new Set(selected.map(row=>checkedVIN(row.value.text)).filter(Boolean))];
  if(selected.length!==1||unique.length!==1)return null;
  const row=selected[0],details=typeof vx57PurchasedVehicle==='function'?vx57PurchasedVehicle(row.panel):{};
  const options={
    exterior:purchasedOption(row.panel,/^exterior\s+(?:paint|colou?r)\s*[:#]\s*(.+)$/i),
    trim:purchasedOption(row.panel,/^trim\s*[:#]\s*(.+)$/i),
    bodyStyle:purchasedOption(row.panel,/^body(?:\s+style|\s+type)\s*[:#]\s*(.+)$/i),
  };
  return {vin:unique[0],fields:{...details,vin:unique[0]},options,source:'Purchased vehicle panel'};
}
function rememberLines(lines) {
  if(!capture||capture.epoch!==epoch())return;
  const reference=globalThis.VXDarwinReference?.read(lines);
  if(reference)capture.references.push(reference);
  const rows=vehicleRows(lines);
  for(const row of rows){
    const vin=checkedVIN(row.value.text);
    if(vin&&row.role==='trade')capture.trade.add(vin);
    else if(vin&&!row.role)capture.unresolved.add(vin);
  }
  const evidence=purchasedEvidence(lines,rows);
  if(evidence){
    const previous=capture.purchased.get(evidence.vin);
    if(previous)for(const key of Object.keys(evidence.options)){
      const prior=previous.options?.[key],next=evidence.options[key];
      if(previous.optionConflicts?.includes(key)||prior&&next&&prior.toLowerCase()!==next.toLowerCase()){
        (evidence.optionConflicts ||= []).push(key);
        evidence.options[key]='';
      }else if(!next&&prior)evidence.options[key]=prior;
    }
    capture.purchased.set(evidence.vin,evidence);
  }
}
if(originalRows)globalThis.vxVehicleVINRows=vehicleRows;
if(typeof v58ExtractDeal==='function'){
  const previous=v58ExtractDeal;
  globalThis.v58ExtractDeal=function(result,words,lines,...rest){const read=previous.call(this,result,words,lines,...rest);readDashboardColumns(read,lines);rememberLines(lines);return read;};
}
// Reuse every recognition already performed, including small snips and catalog
// imports. This adds no OCR or network pass and retains second-layout evidence.
if(typeof v20GetWorker==='function'){
  const previous=v20GetWorker;
  globalThis.v20GetWorker=async function(...args){
    const worker=await previous.apply(this,args);
    if(worker&&typeof worker.recognize==='function'&&!wrappedWorkers.has(worker)){
      const recognize=worker.recognize;
      worker.recognize=async function(...input){
        const owner=capture,result=await recognize.apply(this,input);
        if(owner&&capture===owner&&owner.epoch===epoch())try{rememberLines(v58GroupLines(v58OcrWords(result)));}catch(_){/* Existing reader owns errors. */}
        return result;
      };
      wrappedWorkers.add(worker);
    }
    return worker;
  };
}
function snapshot(){const f=form(),a=facts();return Object.fromEntries(KEYS.map(k=>[k,text(own(f._vxManualFields,k)?f._vxManualFields[k]:own(f,k)?f[k]:a[k])]));}
function importing(){return typeof v59QC!=='undefined'&&v59QC.importBusy||typeof v20Busy!=='undefined'&&v20Busy||typeof v49Restoring!=='undefined'&&v49Restoring;}
function synchronize(force=false){
  if(synchronizing||!force&&importing())return snapshot();
  synchronizing=true;
  try{
    globalThis.VXVinIdentity?.synchronize?.();
    const f=form(),a=facts(),values=snapshot();
    const different=validVIN(f.vin)&&validVIN(a.vin)&&normalizeVIN(f.vin)!==normalizeVIN(a.vin);
    if(!different)for(const k of KEYS){f[k]=values[k];a[k]=values[k];}
    for(const k of KEYS){
      const node=document.getElementById('fld_'+k);if(node&&node!==document.activeElement&&k!=='model'){
        if(k==='make'&&typeof v18SelectMake==='function')v18SelectMake(node,values[k]);else node.value=values[k];
      }
    }
    for(const id of ['vinQuickTop']){const node=document.getElementById(id);if(node&&node!==document.activeElement)node.value=values.vin;}
    for(const node of document.querySelectorAll?.('[data-snip-field]')||[]){const k=node.dataset.snipField;if(KEYS.includes(k)&&node!==document.activeElement)node.value=values[k];}
    return values;
  }finally{synchronizing=false;}
}
function refresh(){
  if(refreshing)return;
  refreshing=true;
  try{synchronize();call('paintVehicleName');call('updateOEMPreview');call('v38RenderMenu');call('v38RenderManager');call('v49ScheduleSave');call('v46ScheduleVisibleSlides');mount();}
  finally{refreshing=false;}
}
function normalizeField(key,raw){
  let value=text(raw);
  if(key==='vin'){value=normalizeVIN(value);if(value&&!validVIN(value))throw Error('Enter all 17 VIN characters.');}
  if(key==='year'&&value&&!/^(?:19|20)\d{2}$/.test(value))throw Error('Enter a four-digit vehicle year.');
  if(['trim','bodyStyle'].includes(key)&&value.length>80)throw Error('Enter up to 80 characters.');
  if(key==='odometer'){value=value.replace(/,/g,'');if(value&&!/^\d{1,8}$/.test(value))throw Error('Enter the odometer in whole miles.');}
  if(['inservice','transaction'].includes(key)&&value){
    const date=new Date(value+'T12:00:00Z');if(!/^\d{4}-\d{2}-\d{2}$/.test(value)||!Number.isFinite(+date)||date.toISOString().slice(0,10)!==value)throw Error('Enter a valid date.');
    if(key==='inservice'&&typeof v59CleanupValidDate==='function'&&!v59CleanupValidDate(value))throw Error('The original in-service date cannot be in the future.');
  }
  return value;
}
async function setFields(values,expected){
  if(expected&&(expected.epoch!==epoch()||expected.form!==form()))throw Error('The deal changed. Edit the current vehicle.');
  if(importing())throw Error('The screenshot is still loading. Your current vehicle has not been changed.');
  const delta={};for(const k of KEYS)if(own(values,k))delta[k]=normalizeField(k,values[k]);
  const requestEpoch=epoch(),owner=form(),before=snapshot();
  if(own(delta,'vin')){
    if(!globalThis.VXVinIdentity?.setVIN)throw Error('Reopen Manager Controls to edit the VIN.');
    await VXVinIdentity.setVIN(delta.vin,{deferLookup:true,refresh:false});
    if(requestEpoch!==epoch()||owner!==form())throw Error('The deal changed. Earlier vehicle edit ignored.');
  }
  const identity=Object.fromEntries(IDENTITY.filter(k=>own(delta,k)).map(k=>[k,delta[k]]));
  if(Object.keys(identity).length)globalThis.VXVinIdentity?.setManualFields?.(identity);
  const f=form(),a=facts();
  for(const [k,value] of Object.entries(delta)){f[k]=value;a[k]=value;globalThis.VXDealSession?.mark?.(k,value);}
  if(own(delta,'inservice')){state.inserviceEstimated=false;state.v26DateFromDarwin=false;call('v59CleanupRememberDate',delta.inservice);}
  if(own(delta,'transaction')&&!own(f._vxManualFields,'cposale')&&(!f.cposale||f.cposale===before.transaction)){f.cposale=delta.transaction;a.cposale=delta.transaction;}
  if(typeof v34Dirty!=='undefined')v34Dirty=true;
  call('invalidateCPO');call('applyOEM');
  const verified=document.getElementById('verifiedInput');if(verified)verified.checked=false;
  refresh();return snapshot();
}
if(globalThis.VXDealSession){
  const session=VXDealSession,begin=session.begin,prepare=session.prepare,committed=session.committed,finish=session.finish;
  session.begin=function(...args){const token=begin.apply(this,args);capture={token,epoch:epoch(),purchased:new Map(),trade:new Set(),unresolved:new Set(),references:[]};return token;};
  session.prepare=async function(token,rawFacts,fields,...rest){
    if(capture?.token===token&&capture.epoch===epoch()){
      const candidates=[...capture.purchased.values()].filter(item=>!capture.trade.has(item.vin)),incoming=normalizeVIN(fields?.vin||rawFacts?.vin);
      if(candidates.length===1){
        const chosen=candidates[0];
        if(!incoming||incoming===chosen.vin||capture.trade.has(incoming)){
          for(const [k,value] of Object.entries(chosen.fields)){if(!KEYS.includes(k))continue;if(k==='vin'||!text(fields[k]))fields[k]=value;if(k==='vin'||!text(rawFacts[k]))rawFacts[k]=value;}
          rawFacts.vxVINCaptureSource=chosen.source;
          if(chosen.options.exterior)rawFacts.vxCapturedExterior={vin:chosen.vin,name:chosen.options.exterior,source:chosen.source};
          for(const key of ['trim','bodyStyle'])if(chosen.options[key]&&!text(rawFacts[key])){
            rawFacts[key]=chosen.options[key];fields[key]=chosen.options[key];
          }
        }else{delete fields.vin;delete rawFacts.vin;rawFacts.vxVINCaptureReview='Conflicting purchased-vehicle VIN readings.';}
      }else if(candidates.length>1||incoming&&(capture.trade.has(incoming)||capture.unresolved.has(incoming))){
        delete fields.vin;delete rawFacts.vin;
        rawFacts.vxVINCaptureReview=candidates.length>1?'Conflicting purchased-vehicle VIN readings.':capture.trade.has(incoming)?'Trade-in VIN excluded from the purchased vehicle.':'Choose the purchased vehicle VIN from the screenshot.';
      }
    }
    return prepare.call(this,token,rawFacts,fields,...rest);
  };
  session.committed=function(token,...args){
    if(capture?.token===token&&capture.epoch===epoch()){
      const identity=token.identity||{};
      // Legacy catalog import commits product rows without applying its fields.
      // Carry only this import's approved purchased-vehicle identity into that path.
      if(validVIN(identity.vin)&&(!form().vin||normalizeVIN(form().vin)===normalizeVIN(identity.vin))){
        for(const k of KEYS)if(text(identity[k])&&!own(form()._vxManualFields,k)&&!text(form()[k])){form()[k]=identity[k];facts()[k]=identity[k];}
      }
      const purchased=capture.purchased.get(normalizeVIN(form().vin));
      if(purchased&&normalizeVIN(form().vin)===normalizeVIN(facts().vin)){
        for(const key of ['trim','bodyStyle'])if(!own(form()._vxManualFields,key)&&purchased.options[key])form()[key]=purchased.options[key];
      }
      synchronize(true);
    }
    const result=committed.call(this,token,...args);
    if(capture?.token===token&&capture.epoch===epoch()&&capture.references.length){
      const vin=normalizeVIN(token.identity?.vin), reference=globalThis.VXDarwinReference?.collect(capture.references,vin);
      if(globalThis.VXDarwinReference?.apply(form(),reference,token.identity,token.choice==='same'))call('v49ScheduleSave');
    }
    return result;
  };
  session.finish=function(token,...args){const result=finish.call(this,token,...args);if(capture?.token===token)capture=null;synchronize();mount();return result;};
}
function managerDocument(){try{return typeof v38Manager!=='undefined'&&v38Manager&&!v38Manager.closed?v38Manager.document:null;}catch(_){return null;}}
const css=`body.vx-private #vxVehicleVerify{display:none!important}body.vx-private #vxUnifiedVehicle{border:1px solid #40576b;border-radius:9px;background:#1b2939;color:#eaf2fb;padding:10px;margin:0;min-width:0}#vxUnifiedVehicle h2{font-size:14px;margin:0 0 8px;color:#edf4fc!important}#vxUnifiedVehicle .vx-vehicle-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:9px}#vxUnifiedVehicle label{display:flex;flex-direction:column;gap:4px;min-width:0;font-size:12px;color:#c4d4e4}#vxUnifiedVehicle input{box-sizing:border-box;width:100%;min-width:0;height:34px;padding:6px 8px;border:1px solid #52677c;border-radius:5px;background:#26394e;color:#edf4fc;font-size:14px}#vxUnifiedVehicle .vx-vehicle-vin{grid-column:1/-1}#vxUnifiedVehicle [data-vx-vehicle-field=vin]{text-transform:uppercase;letter-spacing:.035em}#vxUnifiedVehicle .vx-vehicle-note{margin:8px 0 0;font-size:11px;line-height:1.4;color:#bed0e2}#vxUnifiedVehicle .vx-vehicle-error{color:#ffcd9d}#vxUnifiedVehicle #vxVehicleCondition{display:flex;gap:7px;align-items:center;padding:0;border:0;margin:0 0 9px}#vxUnifiedVehicle #vxVehicleCondition legend{font-size:11px}#vxUnifiedVehicle #vxVehicleCondition label{display:inline-flex;flex-direction:row;align-items:center;gap:5px;font-size:12px}#vxUnifiedVehicle #vxVehicleCondition input{width:15px;min-width:15px;height:15px}#vxUnifiedVehicle #vxSaleDesignation{margin-top:9px}#vxUnifiedVehicle .vx-vehicle-tools{display:flex;gap:7px;align-items:center;margin-top:7px}#vxUnifiedVehicle .vx-vehicle-tools button{padding:5px 8px;min-height:30px;font-size:11px}#vxUnifiedVehicle [data-vx-vehicle-cpo]{font-size:11px;color:#bed0e2}`;
function mount(){
  const doc=managerDocument(),rail=doc?.getElementById('vxManagerDetailsColumn');if(!rail)return;
  if(!doc.getElementById('vxUnifiedVehicleStyle')){const style=doc.createElement('style');style.id='vxUnifiedVehicleStyle';style.textContent=css;doc.head.append(style);}
  let box=doc.getElementById('vxUnifiedVehicle');
  if(!box){
    box=doc.createElement('section');box.id='vxUnifiedVehicle';box.setAttribute('aria-label','Vehicle information');
    box.innerHTML='<h2>Vehicle information</h2><div class="vx-vehicle-grid"></div><p class="vx-vehicle-note" data-vx-vehicle-status role="status" aria-live="polite"></p><div class="vx-vehicle-tools"><button type="button" data-vx-vehicle-retry>Refresh VIN lookup</button><span data-vx-vehicle-cpo></span></div>';
    const grid=box.querySelector('.vx-vehicle-grid');
    for(const [k,label] of [['vin','VIN'],['year','Year'],['make','Make'],['model','Model'],['trim','Trim'],['bodyStyle','Body style'],['odometer','Miles'],['inservice','In-service date'],['transaction','Transaction date']]){
      const holder=doc.createElement('label');holder.textContent=label;if(k==='vin')holder.className='vx-vehicle-vin';
      const input=doc.createElement('input');input.dataset.vxVehicleField=k;input.name='vehicle_'+k;input.autocomplete='off';input.setAttribute('aria-label',label);
      if(['inservice','transaction'].includes(k))input.type='date';else input.type='text';
      if(['year','odometer'].includes(k))input.inputMode='numeric';
      if(k==='vin'){input.maxLength=25;input.spellcheck=false;input.setAttribute('autocapitalize','characters');input.placeholder='17-character VIN';}
      if(k==='year')input.maxLength=4;
      holder.append(input);grid.append(holder);
      input.addEventListener('focus',()=>{input._vxVehicleScope={epoch:epoch(),form:form()};});
      input.addEventListener('change',async()=>{
        const note=box.querySelector('[data-vx-vehicle-status]');
        try{await setFields({[k]:input.value},input._vxVehicleScope);note.textContent='Saved automatically.';note.classList.remove('vx-vehicle-error');}
        catch(error){note.textContent=error.message;note.classList.add('vx-vehicle-error');}
      });
      input.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();input.blur();}});
    }
    box.querySelector('[data-vx-vehicle-retry]').addEventListener('click',()=>{void globalThis.VXVinIdentity?.retry?.();});
    rail.append(box);
  }
  const customer=doc.getElementById('vxCustomerControls'),legacy=doc.getElementById('vxVehicleVerify');
  const finance=doc.getElementById('v59MondayFinance');
  const previous=finance?.parentElement===rail?finance:customer;
  if(previous?.parentElement===rail&&box.previousElementSibling!==previous){
    const focused=box.contains(doc.activeElement)?doc.activeElement:null;
    previous.after(box);focused?.focus({preventScroll:true});
  }else if(!previous&&legacy?.parentElement===rail&&box.nextElementSibling!==legacy)rail.insertBefore(box,legacy);
  const condition=doc.getElementById('vxVehicleCondition');if(condition&&condition.parentElement!==box)box.querySelector('h2').after(condition);
  const conditionNote=doc.getElementById('vxVehicleConditionNote');if(conditionNote&&conditionNote.parentElement!==box)condition?.after(conditionNote);
  const sale=doc.getElementById('vxSaleDesignation');if(sale&&sale.parentElement!==box)box.append(sale);
  const values=snapshot(),scope=String(epoch())+'|'+values.vin+'|'+text(form().darwinDealNumber);
  if(box._vxForm!==form()||box.dataset.scope!==scope){box._vxForm=form();box.dataset.scope=scope;box.querySelector('[data-vx-vehicle-status]').classList.remove('vx-vehicle-error');}
  for(const input of box.querySelectorAll('[data-vx-vehicle-field]'))if(input!==doc.activeElement||input._vxVehicleScope?.form!==form()||input._vxVehicleScope?.epoch!==epoch())input.value=values[input.dataset.vxVehicleField];
  const note=box.querySelector('[data-vx-vehicle-status]'),record=form()._vxVinIdentity;
  if(!note.classList.contains('vx-vehicle-error'))note.textContent=record?.status==='pending'?'Identifying vehicle… You can keep working.':record?.decoded?'Vehicle linked to this deal.':values.vin?'VIN saved. These details are used throughout this deal.':'Screenshot details fill here automatically. You can also enter the VIN.';
  const cpo=box.querySelector('[data-vx-vehicle-cpo]');cpo.textContent=form().ownershipstatus==='CPO'?'Certified pre-owned':'';
}
function focus(doc=managerDocument(),field='vin'){
  mount();const input=doc?.querySelector('#vxUnifiedVehicle [data-vx-vehicle-field="'+(KEYS.includes(field)?field:'vin')+'"]');
  if(!input)return false;input.scrollIntoView?.({block:'nearest'});input.focus({preventScroll:true});return true;
}
if(globalThis.VXPrivateVehicle){const previous=VXPrivateVehicle;globalThis.VXPrivateVehicle=Object.freeze({...previous,open:focus,focusIssue:(doc,field)=>KEYS.includes(field)?focus(doc,field):previous.focusIssue?.(doc,field)});}
if(typeof v59CleanupFieldTarget==='function'){
  const previous=v59CleanupFieldTarget;globalThis.v59CleanupFieldTarget=function(key,productId){return !productId&&KEYS.includes(key)?{selector:'[data-vx-vehicle-field="'+key+'"]',manager:true}:previous.apply(this,arguments);};
}
for(const name of ['v38RenderManager','v38OpenManager']){
  const previous=globalThis[name];if(typeof previous!=='function')continue;
  globalThis[name]=function(...args){const result=previous.apply(this,args);synchronize();mount();return result;};
}
if(typeof collectForm==='function'){
  const previous=collectForm;globalThis.collectForm=function(...args){synchronize();const result=previous.apply(this,args);const values=synchronize();return result&&typeof result==='object'?{...result,...values}:result;};
}
if(typeof v34SyncCoreDealData==='function'){
  const previous=v34SyncCoreDealData;globalThis.v34SyncCoreDealData=function(...args){const result=previous.apply(this,args);synchronize();return result;};
}
globalThis.VXVehicleWorkflow=Object.freeze({version:'R5.10.13',keys:KEYS.slice(),snapshot,synchronize,setFields,vehicleRows,purchasedEvidence,rememberLines,mount,focus});
synchronize();mount();
})();
