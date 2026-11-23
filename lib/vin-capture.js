/* VINORYX R5.10.13 — bounded VIN recovery from original screenshot pixels.
 * The normal positioned read remains the fast path. Only an unreadable VIN
 * in a resolved vehicle panel invokes small, local OCR retries.
 */
(function vinoryxVINCapture(){
'use strict';
if(globalThis.VXVINCapture||!globalThis.VXVehicleWorkflow)return;
const sources=new WeakMap(),attempted=new WeakMap(),workers=new WeakSet();
const epoch=()=>globalThis.VXDealSession?.epoch;
const words=result=>typeof v58OcrWords==='function'?v58OcrWords(result):[];
let capture=null,fastWorkerPromise=null;
function fallbackWorker(){
  if(!globalThis.Tesseract?.createWorker||!/^https?:/.test(globalThis.location?.origin||''))return Promise.resolve(null);
  // One lazy, cached local worker. Its independent fast-language model is a
  // small same-origin asset; no screenshot or VIN is sent to an OCR service.
  const engineRoot=globalThis.location.origin+'/ocr/tesseract-5.1.1/';
  if(!fastWorkerPromise)fastWorkerPromise=Tesseract.createWorker('eng',1,{
    workerPath:engineRoot+'worker.min.js',corePath:engineRoot,workerBlobURL:false,
    langPath:globalThis.location.origin+'/ocr/vin-fast-v1',cachePath:'vinoryx-vin-fast-v1',gzip:true
  }).catch(()=>null);
  return fastWorkerPromise;
}
function checked(raw){
  const value=String(raw||'').trim().replace(/^V[Il1]N\s*[:#]?\s*/i,'').replace(/^[|:]+|[|:]+$/g,'').trim();
  return typeof vxRepairScreenshotVIN==='function'?vxRepairScreenshotVIN(value):'';
}
function cellFor(lines,role){
  const rows=VXVehicleWorkflow.vehicleRows(lines);
  const selected=rows.filter(row=>role==='trade'?row.role==='trade':['purchased','ordinary'].includes(row.role));
  return selected.length===1?selected[0]:null;
}
function bounds(canvas,lines,cell){
  const value=cell?.value,label=cell?.label;if(!value||!label)return null;
  const h=Math.max(5,label.y1-label.y0,value.y1-value.y0);
  const x=Math.max(0,Math.floor(value.x0-h*.65));
  const y=Math.max(0,Math.floor(Math.min(value.y0,label.y0)-h*.55));
  const sameRow=(lines||[]).flatMap(row=>row.words||[]).filter(word=>
    Math.abs((word.y??(word.y0+word.y1)/2)-(label.y??(label.y0+label.y1)/2))<h&&word.x0>value.x1+h);
  const next=sameRow.sort((a,b)=>a.x0-b.x0)[0];
  const complete=String(value.text||'').replace(/[^A-Z0-9]/gi,'').length===17;
  const right=Math.min(canvas.width,Math.ceil(complete?value.x1+h*.65:Math.max(value.x1+h*.65,Math.min(value.x0+h*17,next?next.x0-h:Infinity))));
  const bottom=Math.min(canvas.height,Math.ceil(Math.max(value.y1,label.y1)+h*.55));
  return right>x&&bottom>y?{x,y,width:right-x,height:bottom-y,h}:null;
}
function summaryCell(lines,cell){
  // Darwin repeats the purchased VIN in its vehicle summary. A summary value
  // must agree with this panel's printed stock suffix and all but at most two
  // printed VIN characters before it is eligible for an independent reread.
  // An unrelated page VIN or a separately identified trade VIN cannot qualify.
  const compact=value=>String(value||'').toUpperCase().replace(/[\s‐‑–—-]/g,'').replace(/[OQ]/g,'0').replace(/I/g,'1');
  const primary=compact(cell.value.text);if(!/^[A-Z0-9]{17}$/.test(primary))return null;
  const stock=(cell.panel||[]).map(row=>row.text.match(/^Stock\s*(?:#|number|no\.?|:)?\s+([A-Z0-9-]{6,20})$/i)?.[1]).filter(Boolean);
  const suffixes=[...new Set(stock.map(compact).filter(value=>value.length>=6&&value.length<=8&&primary.endsWith(value)))];
  if(suffixes.length!==1)return null;
  const trade=VXVehicleWorkflow.vehicleRows(lines).filter(row=>row.role==='trade');
  const h=Math.max(5,cell.value.y1-cell.value.y0),candidates=[];
  for(const row of lines||[])for(const value of row.words||[]){
    const raw=compact(value.text);if(!/^[A-Z0-9]{17}$/.test(raw)||!raw.endsWith(suffixes[0]))continue;
    if(Math.abs(value.x0-cell.value.x0)<h*4&&Math.abs((value.y??row.y)-(cell.value.y??cell.label.y))<h*3)continue;
    if([...raw].reduce((count,char,index)=>count+Number(char!==primary[index]),0)>2)continue;
    if(trade.some(item=>Math.abs(value.x0-item.value.x0)<h*3&&Math.abs((value.y??row.y)-(item.value.y??item.label.y))<h*3))continue;
    const tradeHeading=(lines||[]).filter(other=>other.y<row.y&&row.y-other.y<h*34).some(other=>
      /\btrade(?:[- ]?in)?\b/i.test((other.words||[]).filter(word=>word.x0>=value.x0-h*5&&word.x0<value.x1+h*3).map(word=>word.text).join(' ')));
    if(tradeHeading)continue;
    const upper=(lines||[]).filter(other=>other.y<row.y&&row.y-other.y<h*6).map(other=>
      (other.words||[]).filter(word=>word.x0>=value.x0-h*2&&word.x0<value.x1+h*3).map(word=>word.text).join(' '));
    if(upper.some(label=>/\btrade(?:[- ]?in)?\b/i.test(label))||!upper.some(label=>/\b(?:19|20)\d{2}\b/.test(label)))continue;
    candidates.push({label:{...value,text:'VIN'},value,panel:cell.panel,local:cell.local,role:cell.role,stockSuffix:suffixes[0]});
  }
  return candidates.length===1?candidates[0]:null;
}
function remember(lines,cell,vin){
  const value=cell.value,h=Math.max(5,value.y1-value.y0);
  const repaired=lines.map(row=>{
    if(Math.abs(row.y-(value.y??(value.y0+value.y1)/2))>h)return row;
    const retained=row.words.filter(word=>word.x1<=value.x0||word.x0>=value.x1);
    retained.push({...value,text:vin,vxMissing:false});retained.sort((a,b)=>a.x0-b.x0);
    return {...row,words:retained,text:retained.map(word=>word.text).join(' ')};
  });
  VXVehicleWorkflow.rememberLines(repaired);
}
function cropFrom(source,rect,method){
  // Integer source pixels and integer enlargement avoid another subpixel blur
  // on the small screenshot font (notably 1/T and 5/S).
  const pad=20,scale=Math.max(1,Math.min(6,Math.round(30/rect.h)));
  const crop=document.createElement('canvas');
  crop.width=Math.ceil(rect.width*scale)+pad*2;crop.height=Math.ceil(rect.height*scale)+pad*2;
  const ctx=crop.getContext('2d',{willReadFrequently:true});
  ctx.fillStyle='#fff';ctx.fillRect(0,0,crop.width,crop.height);
  ctx.imageSmoothingEnabled=method!=='crisp';ctx.imageSmoothingQuality='high';
  // Convert the untouched source pixels before interpolation. Colored font
  // antialiasing otherwise turns narrow glyphs into a different letter shape.
  const native=document.createElement('canvas');native.width=rect.width;native.height=rect.height;
  const nativeContext=native.getContext('2d',{willReadFrequently:true});
  nativeContext.drawImage(source,rect.x,rect.y,rect.width,rect.height,0,0,rect.width,rect.height);
  const original=nativeContext.getImageData(0,0,native.width,native.height);
  for(let i=0;i<original.data.length;i+=4){const data=original.data,value=Math.round(.299*data[i]+.587*data[i+1]+.114*data[i+2]);data[i]=data[i+1]=data[i+2]=value;}
  nativeContext.putImageData(original,0,0);
  ctx.drawImage(native,0,0,native.width,native.height,pad,pad,rect.width*scale,rect.height*scale);
  if(method==='blue'||method==='contrast'){
    const pixels=ctx.getImageData(0,0,crop.width,crop.height),data=pixels.data;
    if(method==='blue'){
      if(!globalThis.VXDarwinAnchors?.blueInk?.(pixels))return null;
    }else for(let i=0;i<data.length;i+=4){const value=Math.min(data[i],data[i+1],data[i+2])<170?0:255;data[i]=data[i+1]=data[i+2]=value;}
    ctx.putImageData(pixels,0,0);
  }
  return crop;
}
function acceptedResult(result,cell,region){
  const candidates=[checked(result?.data?.text),checked(words(result).map(word=>word.text).join(''))].filter(Boolean);
  const unique=[...new Set(candidates)];if(unique.length!==1)return '';
  const primary=String(cell.value.text).toUpperCase().replace(/[\s-]/g,'');
  // Do not let two OCR mistakes happen to satisfy a different check digit.
  if(primary.length===17&&/^[0-9X]$/.test(primary[8])&&unique[0][8]!==primary[8])return '';
  if(region.cell!==cell){
    const printed=primary.replace(/[OQ]/g,'0').replace(/I/g,'1');
    if(!unique[0].endsWith(region.cell.stockSuffix)||[...unique[0]].reduce((count,char,index)=>count+Number(char!==printed[index]),0)>2)return '';
  }
  return unique[0];
}
async function retryVIN(worker,canvas,lines,role='purchased'){
  const recorded=sources.get(canvas);
  if(recorded&&(recorded.epoch!==epoch()||recorded.owner&&recorded.owner!==capture))return '';
  const cell=cellFor(lines,role);if(!cell)return '';
  const direct=checked(cell.value.text);if(direct)return direct;
  const rect=bounds(canvas,lines,cell);if(!rect)return '';
  const used=attempted.get(canvas)||new Set();if(used.has(role))return '';used.add(role);attempted.set(canvas,used);
  const requestEpoch=epoch(),owner=capture,record=sources.get(canvas);
  const current=()=>requestEpoch===epoch()&&(!owner||capture===owner)&&(!record||record.epoch===epoch()&&(!record.owner||record.owner===owner));
  let bitmap=null;
  try{
    if(!current())return '';
    // Decode the original only when recovery is needed. Coordinate mapping is
    // based on actual dimensions, so zoom, monitor size and crop size can vary.
    let original=canvas,sx=1,sy=1;
    if(record?.file){
      bitmap=await createImageBitmap(record.file);if(!current())return '';
      sx=bitmap.width/canvas.width;sy=bitmap.height/canvas.height;original=bitmap;
    }
    const secondary=role==='purchased'?summaryCell(lines,cell):null;
    const regions=[{cell,rect},...(secondary?[{cell:secondary,rect:bounds(canvas,lines,secondary)}]:[])].filter(region=>region.rect);
    for(const region of regions){
    const r=region.rect,left=Math.floor(r.x*sx),top=Math.floor(r.y*sy);
    const sourceRect={x:left,y:top,width:Math.ceil((r.x+r.width)*sx)-left,height:Math.ceil((r.y+r.height)*sy)-top,h:r.h*sy};
    region.sourceRect=sourceRect;
    for(const [method,psm]of [['original','7'],['contrast','7'],['crisp','13']]){
      if(!current())return '';
      const crop=cropFrom(original,sourceRect,method);if(!crop)continue;
      await worker.setParameters({tessedit_pageseg_mode:psm,tessedit_char_whitelist:'ABCDEFGHJKLMNPRSTUVWXYZ0123456789'});
      const result=await worker.recognize(crop);if(!current())return '';
      // Never enumerate S/5, B/8 or other legal-character replacements to force
      // a checksum. The accepted characters must come from the bounded reread.
      const vin=acceptedResult(result,cell,region);
      if(vin){remember(lines,cell,vin);return vin;}
    }
    }
    if(!current())return '';
    const independent=await fallbackWorker();if(!independent||!current())return '';
    // Use the larger independently corroborated summary when present. At most
    // two tiny rereads use the alternate model; never rescan the full screenshot.
    const region=regions.at(-1);
    await independent.setParameters({tessedit_pageseg_mode:'7',tessedit_char_whitelist:'ABCDEFGHJKLMNPRSTUVWXYZ0123456789'});
    for(const method of ['original','contrast']){
      if(!current())return '';
      const result=await independent.recognize(cropFrom(original,region.sourceRect,method));if(!current())return '';
      const vin=acceptedResult(result,cell,region);
      if(vin){remember(lines,cell,vin);return vin;}
    }
    return '';
  }catch(_){return '';}
  finally{
    try{bitmap?.close();}catch(_){}
    try{await worker.setParameters({tessedit_pageseg_mode:'11',tessedit_char_whitelist:''});}catch(_){}
  }
}
async function recoverRead(worker,canvas,lines,read){
  if(!read||checked(read.fields?.vin||read.facts?.vin))return read;
  const vin=await retryVIN(worker,canvas,lines);
  if(vin){read.fields=read.fields||{};read.facts=read.facts||{};read.fields.vin=read.facts.vin=vin;read.facts.vxVINCaptureSource='Purchased vehicle VIN · original screenshot';}
  return read;
}
if(typeof v20ImageForOCR==='function'){
  const previous=v20ImageForOCR;
  globalThis.v20ImageForOCR=async function(file,...args){
    const requestEpoch=epoch(),owner=capture,canvas=await previous.call(this,file,...args);
    sources.set(canvas,{file,epoch:requestEpoch,owner});
    if(owner&&capture===owner&&requestEpoch===epoch())owner.canvases.add(canvas);
    return canvas;
  };
}
if(typeof v20GetWorker==='function'){
  const previous=v20GetWorker;
  globalThis.v20GetWorker=async function(...args){
    const worker=await previous.apply(this,args);
    if(worker?.recognize&&!workers.has(worker)){
      const recognize=worker.recognize;
      worker.recognize=async function(input,...rest){
        const owner=capture,result=await recognize.call(this,input,...rest);
        if(owner&&capture===owner&&owner.epoch===epoch()&&owner.canvases.has(input))try{
          const lines=v58GroupLines(words(result));
          if(cellFor(lines,'purchased'))owner.readings.push({canvas:input,lines});
        }catch(_){}
        return result;
      };
      workers.add(worker);
    }
    return worker;
  };
}
if(typeof v59RetryVIN==='function')globalThis.v59RetryVIN=retryVIN;
if(globalThis.VXDealSession){
  const session=VXDealSession,begin=session.begin,prepare=session.prepare,finish=session.finish;
  session.begin=function(...args){const token=begin.apply(this,args);capture={token,epoch:epoch(),canvases:new Set(),readings:[]};return token;};
  session.prepare=async function(token,rawFacts,fields,...rest){
    if(capture?.token===token&&capture.epoch===epoch()){
      const owner=capture;
      const incoming=fields?.vin||rawFacts?.vin;
      if(!checked(incoming)){
        // The small-image reader and catalog reader share this same recovery
        // path. Full images that already retried do not get extra OCR passes.
        for(const reading of owner.readings){
          if(attempted.get(reading.canvas)?.has('purchased'))continue;
          const worker=await v20GetWorker();
          session.assert?.(token);
          if(capture!==owner||owner.epoch!==epoch())break;
          const vin=await retryVIN(worker,reading.canvas,reading.lines);
          session.assert?.(token);
          if(vin){fields.vin=rawFacts.vin=vin;rawFacts.vxVINCaptureSource='Purchased vehicle VIN · original screenshot';break;}
        }
        if((fields.vin||rawFacts.vin)&&!checked(fields.vin||rawFacts.vin)){delete fields.vin;delete rawFacts.vin;}
      }
    }
    return prepare.call(this,token,rawFacts,fields,...rest);
  };
  session.finish=function(token,...args){try{return finish.call(this,token,...args);}finally{if(capture?.token===token)capture=null;}};
}
globalThis.VXVINCapture=Object.freeze({version:'R5.10.13',checked,bounds,summaryCell,retryVIN,recoverRead});
})();
