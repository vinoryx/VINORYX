const moneyFixture = String.raw`function tokenFixture(raw){
 return [...raw.matchAll(/\$\s*\d[\d,]*(?:\.\d{2})?|\b\d{1,3}(?:,\d{3})+\.\d{2}\b|\b\d{1,7}\.\d{2}\b/g)].map(m=>v59Finite(v34Num(m[0])));
}
function tableFixture(header, width, glyph, cells, seen, chosen){
 if(false){
 }else if(cells.month){chosen.monthLeft=cells.month.left;chosen.monthRight=cells.month.right;}
 return chosen;
}`;
export const nativeScreenshotFixture = moneyFixture + `function legacyImage(file,img){
 if(file.size>12*1024*1024)throw new Error('Image too large. Take a smaller snip of the Darwin deal details.');
 const scale=Math.min(3,3800/img.width); return scale;
}
function dispatchFixture(bitmap,file){if(bitmap.width>=820&&bitmap.height>=400)return v34ReadFullScreenshot(file);}
async function emptyFixture(worker,canvas,ocr,words,lines,missing,table){
 if(!lines.length)throw Error('OCR returned no positioned text. Capture a clear full-resolution screenshot.');
 if(!table||missing.length>=4){
   v34Status('Cross-checking missing table/fields');}
}
function finalizeCashFixture(built,facts,kind,reconcile,state,details,val){
  if(built.productTotal!==null)facts.productTotal=built.productTotal;
  if(kind.type==='CASH'&&!reconcile.same)state.form.dealtype='CASH';
  if(details)details.textContent=val.info||'';
}`;
