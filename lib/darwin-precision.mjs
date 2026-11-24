// These functions run in the existing private, browser-local OCR reader.
export const darwinPrecision = String.raw`
function vxPrecisionCurrency(raw) {
 const match=String(raw||'').trim().replace(/^\$\s*/,'').match(/^(\d{1,3}(?:,\d{3})+|\d{1,7})\.\d{2}$/);
 return match ? Number(match[0].replace(/,/g,'')) : null;
}

function vxPrecisionTable(table,lines,header,priceHeading,monthHeading,glyph) {
 if(!priceHeading||table.priceLeft===null)return table;
 const named=lines.filter(row=>row.y>=table.firstY&&row.y<table.bottomY&&
  row.words.some(word=>word.x0>=table.tableStart&&word.x0<priceHeading.x0-glyph*2&&/[a-z]{2}/i.test(word.text)));
 const dollars=word=>!word.wholeLine&&vxPrecisionCurrency(word.text)!==null;
 const sellWords=named.flatMap(row=>row.words).filter(word=>dollars(word)&&
  word.x0>=priceHeading.x0-glyph*3&&word.x0<=priceHeading.x0+glyph*2);
 const priceStart=sellWords.length?v58Median(sellWords.map(word=>word.x0)):priceHeading.x0;
 if(sellWords.length) {
  table.nameRight=priceStart-glyph*.65;
  table.priceLeft=priceStart-glyph*.85;
 }
 let monthStart=monthHeading?.x0??null;
 // The missing header must agree with a repeated second monetary lane and
 // an independently read header crop before those amounts can be admitted.
 if(monthStart===null&&table.monthlyHeadingLeft!==null)return table;
 if(monthStart===null&&!table.partialMonthly&&!table.cells.term) {
  const samples=named.flatMap(row=>row.words.filter(word=>dollars(word)&&
   word.text.startsWith('$')&&word.x0>priceStart+glyph*8&&word.x0<priceStart+glyph*32)
   .map(word=>({row,word})));
  for(const sample of samples.sort((a,b)=>a.word.x0-b.word.x0)) {
   const lane=samples.filter(other=>Math.abs(other.word.x0-sample.word.x0)<glyph*.85);
   if(new Set(lane.map(other=>other.row)).size>=3) {
    monthStart=v58Median(lane.map(other=>other.word.x0));
    table.monthInferred=true;
    break;
   }
  }
 }
 if(monthStart!==null&&monthStart>priceStart+glyph*3&&!table.partialMonthly) {
  table.monthlyHeadingLeft=monthStart;
  table.monthLeft=monthStart-glyph*.9;
  table.monthRight=Math.min(table.monthRight,monthStart+glyph*9);
  table.priceRight=Math.min(table.priceRight,monthStart-glyph);
 } else if(sellWords.length) {
  table.priceRight=Math.min(table.priceRight,Math.max(...sellWords.map(word=>word.x1))+glyph*.7);
 }
 table.precision={priceStart,monthStart,glyph};
 return table;
}

function vxPrecisionCrop(canvas,bounds,processor) {
 const [x0,y0,x1,y1]=bounds;
 if(x1<=x0||y1<=y0)return null;
 const crop=document.createElement('canvas'),scale=2,pad=12;
 crop.width=(x1-x0)*scale+pad*2;
 crop.height=(y1-y0)*scale+pad*2;
 const ctx=crop.getContext('2d',{willReadFrequently:true});
 ctx.fillStyle='#fff';ctx.fillRect(0,0,crop.width,crop.height);
 ctx.imageSmoothingQuality='high';
 ctx.drawImage(canvas,x0,y0,x1-x0,y1-y0,pad,pad,crop.width-pad*2,crop.height-pad*2);
 if(processor) {
  const pixels=ctx.getImageData(0,0,crop.width,crop.height);
  processor(pixels);
  ctx.putImageData(pixels,0,0);
 }
 return crop;
}

function vxPrecisionBounds(canvas,left,top,right,bottom) {
 return [Math.max(0,Math.floor(left)),Math.max(0,Math.floor(top)),Math.min(canvas.width,Math.ceil(right)),Math.min(canvas.height,Math.ceil(bottom))];
}

async function vxPrecisionProductAmounts(worker,canvas,lines,table) {
 if(!table?.precision||table.priceLeft===null)return lines;
 const {priceStart,monthStart,glyph}=table.precision;
 const cleanMoney=word=>!word.wholeLine&&vxPrecisionCurrency(word.text)!==null;
 const region=lines.filter(row=>row.y>=table.firstY&&row.y<table.bottomY&&
  row.words.some(w=>w.x>=table.tableStart&&w.x<(table.actionLeft??table.nameRight)&&/[A-Za-z]{2}/.test(w.text)));
 const find=(row,left,right)=>row.words.filter(w=>w.x>=left&&w.x<right);
 const median=value=>value.length?v58Median(value):null;
 const sellLane={left:table.priceLeft,right:table.priceRight,start:priceStart};
 const payLane={left:table.monthLeft,right:table.monthRight,start:monthStart};
 const prepare=lane=>{
  const tokens=region.flatMap(row=>find(row,lane.left,lane.right)).filter(cleanMoney);
  lane.width=tokens.length?Math.max(...tokens.map(w=>w.x1-lane.start)):glyph*6;
  lane.height=median(tokens.map(w=>w.y1-w.y0))||glyph;
 };
 prepare(sellLane);
 if(monthStart!==null)prepare(payLane);
 const replacements=new Map();
 let configured=false, count=0;
 const configure=async whitelist=>{
  await worker.setParameters({tessedit_pageseg_mode:'7',tessedit_char_whitelist:whitelist});
  configured=true;
 };
 try {
  if(table.monthInferred) {
   await configure('');
   const crop=vxPrecisionCrop(canvas,vxPrecisionBounds(canvas,monthStart-glyph*1.5,table.headerY-glyph*.75,monthStart+glyph*6.5,table.headerY+glyph*.70));
   const hit=crop&&await worker.recognize(crop);
   if(!/\b(?:monthly|month\s*ly|monthly\s*payment)\b/i.test(hit?.data?.text||'')) {
    payLane.start=table.monthLeft=table.monthlyHeadingLeft=null;
   }
  }
  const pairs=region.map(row=>{
   const a=find(row,sellLane.left,sellLane.right).filter(cleanMoney);
   const b=payLane.start!==null?find(row,payLane.left,payLane.right).filter(cleanMoney):[];
   return {row,a,b};
  });
  const ratios=pairs.flatMap(({a,b})=>a.length===1&&b.length===1&&b[0].text.startsWith('$')&&vxPrecisionCurrency(a[0].text)>0
   ?[vxPrecisionCurrency(b[0].text)/vxPrecisionCurrency(a[0].text)]:[]);
  const rate=ratios.length>=3?median(ratios):null;
  for(const {row,a,b} of pairs) {
   const selling=v59MoneyTokens(a),monthly=v59MoneyTokens(b);
   const ratio=selling[0]>0&&monthly[0]>0?monthly[0]/selling[0]:null;
   const suspicious=monthly.length===1&&rate>0&&ratio!==null&&Math.abs(ratio/rate-1)>.30;
   const targets=[
    ...(selling.length!==1&&v59MoneyTokens(find(row,sellLane.left,sellLane.right)).length!==1?[[sellLane,a]]:[]),
    ...(payLane.start!==null&&(monthly.length!==1||suspicious)?[[payLane,b]]:[]),
   ];
   for(const [lane,previous] of targets) {
    if(count++>=10)break;
    const anchor=(lane===sellLane?b:a)[0];
    const nameWords=row.words.filter(w=>w.x>=table.tableStart&&w.x<(table.actionLeft??table.nameRight)&&/^[A-Za-z][\w&+’-]+$/.test(w.text));
    const center=anchor?.y??median(nameWords.map(w=>w.y))??row.y;
    const bounds=vxPrecisionBounds(canvas,lane.start-glyph*.42,center-lane.height*.83,
     Math.min(lane.right,lane.start+lane.width+glyph*.52),center+lane.height*.88);
    if(!configured||table.monthInferred&&count===1)await configure('$0123456789,.');
    let value=null;
    for(const ink of [null,pixels=>globalThis.VXDarwinAnchors?.blueInk(pixels)]) {
     const crop=vxPrecisionCrop(canvas,bounds,ink);
     if(!crop)break;
     const result=await worker.recognize(crop);
     const raw=String(result.data?.text||'').trim().replace(/\s+/g,'');
     const candidate=vxPrecisionCurrency(raw),confidence=Number(result.data?.confidence)||0;
     if(candidate===null||confidence<50)continue;
     if(lane===payLane&&suspicious&&selling[0]>0&&Math.abs(candidate/selling[0]/rate-1)>.30)continue;
     value={raw,candidate,confidence};break;
    }
    if(value) {
     const [x0,y0,x1,y1]=bounds;
     const base=replacements.get(row)??row;
     const words=base.words.filter(w=>w.x<lane.left||w.x>=lane.right);
     words.push({text:value.raw,x0,y0,x1,y1,x:lane.start+glyph,y:center,confidence:value.confidence});
     words.sort((first,second)=>first.x0-second.x0);
     replacements.set(row,{...row,words,text:words.map(w=>w.text).join(' ')});
    } else if(suspicious&&lane===payLane&&previous.length===1&&!previous[0].text.startsWith('$')) {
     const base=replacements.get(row)??row,words=base.words.filter(w=>w!==previous[0]);
     replacements.set(row,{...row,words,text:words.map(w=>w.text).join(' ')});
    }
   }
  }
 } catch(_) {
  // Recovery is optional; the ordinary reader still owns the complete deal.
 } finally {
  if(configured)try{await worker.setParameters({tessedit_pageseg_mode:'11',tessedit_char_whitelist:''});}catch(_){}
 }
 return replacements.size?lines.map(row=>replacements.get(row)??row):lines;
}

function vxPrecisionVehicleWrap(lines,from,yearWord,modelTokens) {
 const glyph=Math.max(5,yearWord.y1-yearWord.y0),x=yearWord.x0;
 if(modelTokens.some(token=>/[a-z]/i.test(token)))return modelTokens;
 for(const next of lines) {
  const dy=next.y-from.y;
  if(dy<glyph*.65||dy>glyph*2.35)continue;
  const aligned=next.words.filter(w=>w.x0>=x-glyph*.55&&w.x0<x+glyph*13).sort((a,b)=>a.x0-b.x0);
  if(!aligned.length||Math.abs(aligned[0].x0-x)>glyph*.7||!/^[A-Za-z][\w-]{1,24}$/.test(aligned[0].text)||
     /^(?:VIN|Stock|Miles|Trade|Rate|Name|Basic|Warranty|Service|Date|Vehicle|Price|Customer)$/i.test(aligned[0].text))continue;
  const words=[aligned[0]];
  for(const nextWord of aligned.slice(1)) {
   if(nextWord.x0-words.at(-1).x1>glyph||!/^[\w-]{1,24}$/.test(nextWord.text))break;
   words.push(nextWord);
  }
  if(words.length<=5&&words.every(w=>w.confidence==null||w.confidence>=55))return words.map(w=>w.text);
 }
 return modelTokens.some(token=>/[a-z]/i.test(token))?modelTokens:[];
}

async function vxPrecisionVehicleModel(worker,canvas,lines,table,read) {
 const year=String(read.fields.year||read.facts.year||''),make=read.fields.make||read.facts.make;
 const original=read.fields.model||'';
 // A product-table title may give a clean second reading of the purchased
 // vehicle, including when the vehicle panel has wrapped the model name.
 const titles=table&&year&&make?lines.filter(row=>row.y<table.headerY&&table.headerY-row.y<table.imageHeight*.14).flatMap(row=>{
  return row.words.flatMap((word,i)=>{
   const next=row.words[i+1],model=row.words[i+2];
   if(word.x0<table.tableStart||word.text!==year||!next||!model||
      v18CanonicalMake(next.text)!==make||!/^[A-Za-z][\w-]{1,28}$/.test(model.text)||
      [word,next,model].some(w=>w.confidence!=null&&w.confidence<87)||
      next.x0-word.x1>2*(word.y1-word.y0)||model.x0-next.x1>2*(word.y1-word.y0))return [];
   return [canonicalModel(model.text,make)];
  });
 }):[];
 const unique=[...new Set(titles)].filter(Boolean);
 const key=value=>String(value).toUpperCase().replace(/[^A-Z0-9]/g,'');
 const close=(a,b)=>a.length===b.length&&Array.from(a).filter((c,i)=>c!==b[i]).length<=1;
 if(unique.length===1&&(!/[a-z]/i.test(original)||close(key(original),key(unique[0])))) {
  read.fields.model=read.facts.model=unique[0];
  return read;
 }
 if(/[a-z]/i.test(original))return read;
 const panel=vxVehicleRow(lines,'purchased');
 if(!panel)return read;
 const cell=panel.panel.flatMap(row=>row.words.flatMap((word,i)=>{
  if(!/^vehicle[:|]?$/i.test(word.text))return [];
  const value=row.words.slice(i+1).find(w=>/^(?:19|20)\d{2}$/.test(w.text));
  return value?[value]:[];
 }));
 if(cell.length!==1)return read;
 const value=cell[0],h=Math.max(6,value.y1-value.y0);
 const crop=vxPrecisionCrop(canvas,vxPrecisionBounds(canvas,value.x0-h*.35,value.y0-h*.3,value.x0+h*12,value.y1+h*1.85));
 if(!crop)return read;
 try {
  await worker.setParameters({tessedit_pageseg_mode:'6',tessedit_char_whitelist:''});
  const data=(await worker.recognize(crop)).data;
  const raw=String(data?.text||'').trim();
  const expected=read.fields.make||read.facts.make;
  const hit=raw.match(/^((?:19|20)\d{2})\s+([A-Za-z][A-Za-z-]*(?:\s+Benz)?)[ \t]*(?:\r?\n)?[ \t]*([A-Za-z][\w-]{1,29})(?:[ \t]+([A-Za-z0-9][\w-]{0,19}))?/i);
  if(hit&&Number(data.confidence)>=58&&hit[1]===String(read.fields.year||read.facts.year)&&v18CanonicalMake(hit[2])===expected) {
   const model=canonicalModel([hit[3],hit[4]].filter(Boolean).join(' '),expected);
   if(model&&!/^(?:vin|stock|miles|trade|rate|name|vehicle|customer)(?:\s|$)/i.test(model)) {
    read.facts.model=read.fields.model=model;
    read.facts.vxVehicleNameSource='Purchased vehicle cell reread';
   }
  }
 }catch(_){}finally{try{await worker.setParameters({tessedit_pageseg_mode:'11',tessedit_char_whitelist:''});}catch(_){}}
 return read;
}

async function vxPrecisionMissingFinance(worker,canvas,lines,table,read) {
 const facts=read.facts,fields=read.fields,all=lines.flatMap(r=>r.words);
 const glyph=Math.max(5,v58Median(all.map(w=>w.y1-w.y0))||12);
 // Lender labels and values can land in different OCR lines. Require a
 // value aligned with the lender label and the neighboring finance amounts.
 const labels=all.filter(w=>/^lender:?$/i.test(w.text));
 const financeAnchors=Object.values(facts.vxFinanceEvidence||{}).flat().filter(e=>Array.isArray(e.box));
 for(const label of labels) {
  const columns=financeAnchors.flatMap(e=>all.filter(w=>w.x0>label.x1+glyph*2&&w.x0<label.x1+glyph*23&&
   w.x0>=e.box[0]&&w.x1<=e.box[2]+glyph*.5&&Math.abs(w.y-(e.box[1]+e.box[3])/2)<glyph&&
   Math.abs(w.y-label.y)<glyph*24&&/^[$]?[0-9][0-9,.]*%?$/.test(w.text)).map(w=>w.x0));
  if(columns.length<2)continue;
  const start=v58Median(columns);
  const words=all.filter(w=>w.x1>start-glyph&&w.x0<start+glyph*21&&Math.abs(w.y-label.y)<glyph*.8)
   .sort((a,b)=>a.x0-b.x0);
  if(!words.length||Math.abs(words[0].x0-start)>glyph*1.75)continue;
  const cell=[];
  for(const w of words){
   if(cell.length&&w.x0-cell.at(-1).x1>glyph*1.8)break;
   cell.push(w);
  }
  const name=cell.map(w=>w.text).join(' ').replace(/^[^a-z0-9]+/i,'').trim();
  if(!name||!/[a-z]{3}/i.test(name)||!vxFinanceValue('lender',name)||cell.some(w=>Number(w.confidence)<40))continue;
  facts.lender=name;
  facts.vxLenderTruncated=/[.…]$/.test(name);
  (facts.vxFinanceEvidence||={}).lender=[{label:'Lender',value:name,raw:name,origin:'captured',verification:'unverified',
   box:[cell[0].x0,label.y0,cell.at(-1).x1,label.y1],recheck:'aligned lender cell'}];
  facts.vxFinanceConflicts=(facts.vxFinanceConflicts||[]).filter(key=>key!=='lender');
  break;
 }
 if(facts.financeCharge==null) {
  const entries=Object.entries(facts.vxFinanceEvidence||{}).flatMap(([key,items])=>
   ['amountFinanced','saleSubtotal','payment','basePayment','totalFees','totalTaxes'].includes(key)?items.filter(e=>Array.isArray(e.box)):[]);
  const amounts=entries.flatMap(e=>all.filter(w=>w.x0>e.box[0]&&w.x1<=e.box[2]+glyph&&
   w.y>=e.box[1]-glyph*.4&&w.y<=e.box[3]+glyph*.4&&vxPrecisionCurrency(w.text)!==null));
  const labels=all.filter(w=>/^finance$/i.test(w.text)).flatMap(first=> {
   const last=all.find(w=>/^charge:?$/i.test(w.text)&&w.x0>first.x1&&w.x0-first.x1<glyph*2&&Math.abs(w.y-first.y)<glyph*.75);
   return last?[{first,last}]:[];
  });
  const targets=labels.flatMap(({first,last})=>{
   const local=amounts.filter(w=>w.x0>last.x1+glyph&&w.x0<last.x1+glyph*22&&Math.abs(w.y-first.y)<glyph*13);
   if(local.length<2) {
    const adjacent=all.filter(w=>w.x0>last.x1+glyph&&w.x0<last.x1+glyph*14&&Math.abs(w.y-first.y)<glyph*.55&&
     /^\$\d{1,3}(?:\.\d{3})+\.\d{2}$/.test(w.text));
    return adjacent.length===1?[{first,start:adjacent[0].x0,width:adjacent[0].x1-adjacent[0].x0}]:[];
   }
   const start=v58Median(local.map(w=>w.x0));
   if(local.filter(w=>Math.abs(w.x0-start)<glyph).length<2)return [];
   return [{first,start,width:Math.max(...local.map(w=>w.x1-w.x0))}];
  });
  if(targets.length===1) {
   const {first,start,width}=targets[0];
   const printed=raw=>vxPrecisionCurrency(raw)??(/^\$\d{1,3}(?:\.\d{3})+\.\d{2}$/.test(raw)?
    vxPrecisionCurrency(raw.replace(/\.(?=\d{3}\.)/g,',')):null);
   const candidate=all.filter(w=>Math.abs(w.x0-start)<glyph&&Math.abs(w.y-first.y)<glyph*.8&&printed(w.text)!==null);
   let money=candidate.length===1?printed(candidate[0].text):null;
   if(money===null)try {
    await worker.setParameters({tessedit_pageseg_mode:'7',tessedit_char_whitelist:'$0123456789,.'});
    const crop=vxPrecisionCrop(canvas,vxPrecisionBounds(canvas,start-glyph*.55,first.y-glyph,start+width+glyph*.85,first.y+glyph));
    const result=crop&&await worker.recognize(crop);
    if(Number(result?.data?.confidence)>=58)money=vxPrecisionCurrency(result.data.text);
   }catch(_){}finally{try{await worker.setParameters({tessedit_pageseg_mode:'11',tessedit_char_whitelist:''});}catch(_){}}
   if(money!==null) {
    facts.financeCharge=money;
    (facts.vxFinanceEvidence||={}).financeCharge=[{value:money,label:'Finance Charge',origin:'captured',verification:'unverified',recheck:'anchored finance cell'}];
    facts.vxFinanceConflicts=(facts.vxFinanceConflicts||[]).filter(key=>key!=='financeCharge');
   }
  }
 }
 if(!facts.darwinDealNumber&&table) {
  // A large summary payment and the adjacent “month” label identify the deal
  // identifier lane above the product table, away from lender/payment rows.
  const months=all.filter(w=>/^month(?:ly)?[^a-z]?$/i.test(w.text)&&w.y<table.headerY&&w.x0>table.tableStart);
  if(!months.length)for(const payment of all.filter(w=>w.y<table.headerY&&w.x0>table.tableStart&&
   vxPrecisionCurrency(w.text)===facts.payment&&w.y1-w.y0>glyph*1.4)) {
   const height=payment.y1-payment.y0;
   months.push({...payment,x0:payment.x1+height*.6,x1:payment.x1+height*2.20,y:payment.y+height*.08});
  }
  for(const month of months) {
   const height=Math.max(glyph,month.y1-month.y0);
   if(!all.some(w=>w.text.startsWith('$')&&vxPrecisionCurrency(w.text)!==null&&w.x1<month.x0&&
    month.x0-w.x1<height*6&&Math.abs(w.y-month.y)<height))continue;
   const ids=all.filter(w=>w.x0>month.x1&&w.x0<month.x1+height*6&&Math.abs(w.y-month.y)<height&&/^\d{5,12}$/.test(w.text));
   let id=ids.length===1?ids[0].text:'';
   if(!id)try {
    await worker.setParameters({tessedit_pageseg_mode:'7',tessedit_char_whitelist:'0123456789'});
    const crop=vxPrecisionCrop(canvas,vxPrecisionBounds(canvas,month.x1+height*.8,month.y-height*1.38,month.x1+height*7,month.y+height*1.1));
    const result=crop&&await worker.recognize(crop);
    const raw=String(result?.data?.text||'').trim();
    if(/^\d{5,12}$/.test(raw)&&Number(result.data.confidence)>=60)id=raw;
   }catch(_){}finally{try{await worker.setParameters({tessedit_pageseg_mode:'11',tessedit_char_whitelist:''});}catch(_){}}
   if(id){facts.darwinDealNumber=fields.darwinDealNumber=id;break;}
  }
 }
 return read;
}
`;
