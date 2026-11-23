// The original OCR engine is sealed. Apply this narrow update to its shared
// Manager code so clipboard, file and drop imports continue using the same path.
function replaceOnce(template, before, after) {
  if (template.split(before).length !== 2) throw new Error('Unexpected protected Darwin screenshot reader');
  return template.replace(before, () => after);
}

export function installDarwinScreenshotReader(template) {
  const fileGuard = "if(file.size>12*1024*1024)throw new Error('Image too large. Take a smaller snip of the Darwin deal details.');";
  const scale = 'const scale=Math.min(3,3800/img.width);';
  const dispatch = 'if(bitmap.width>=820&&bitmap.height>=400)return v34ReadFullScreenshot(file);';
  const empty = "if(!lines.length)throw Error('OCR returned no positioned text. Capture a clear full-resolution screenshot.');";
  const secondPass = "if(!table||missing.length>=4){\n   v34Status('Cross-checking missing table/fields";

  // An uncompressed 3440 x 1440 RGB screenshot is ~14.2 MiB even when its
  // decoded pixels are identical to a smaller PNG. Bound the recognition
  // surface independently in both directions; keep source coordinates intact.
  template = replaceOnce(template, fileGuard,
    "if(file.size>48*1024*1024)throw new Error('Screenshot exceeds 48 MiB. Capture the Darwin window or paste overlapping sections.');");
  template = replaceOnce(template, scale, `if(img.width*img.height>32*1024*1024)throw new Error('Screenshot exceeds 32 megapixels. Paste overlapping Darwin sections.');
  const scale=Math.min(3,3800/img.width,4096/img.height,Math.sqrt(8*1024*1024/(img.width*img.height)));`);

  // Half-size desktop captures can contain the entire Darwin workspace. Keep
  // the specialized buyer/vehicle reader for short strips and small snippets.
  template = replaceOnce(template, dispatch,
    'if(bitmap.width>=600&&bitmap.height>=330)return v34ReadFullScreenshot(file);');

  // A crop can expose the complete selling price and the first characters of
  // the next column. A torn "$31." is not evidence of a $31 monthly payment.
  const oldMoney = String.raw`raw.matchAll(/\$\s*\d[\d,]*(?:\.\d{2})?|\b\d{1,3}(?:,\d{3})+\.\d{2}\b|\b\d{1,7}\.\d{2}\b/g)].map(m=>v59Finite(v34Num(m[0])))`;
  const wholeMoney = String.raw`raw.matchAll(/(?:^|[^\w$.,+−-])(\$\s*(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{2})?|(?:\d{1,3}(?:,\d{3})+|\d{1,7})\.\d{2})(?![\w.,])/g)].map(m=>v59Finite(v34Num(m[1])))`;
  template = replaceOnce(template, oldMoney, wholeMoney);
  const tableEnd = ' }else if(cells.month){chosen.monthLeft=cells.month.left;chosen.monthRight=cells.month.right;}';
  template = replaceOnce(template, tableEnd, tableEnd + `
 const cutMonthly = cells.price && header.find(word =>
  word.x0 > seen.get('price').x1 && width-word.x1 < glyph &&
  /^(?:m|mo|mon|mont|month|monthl)$/i.test(word.text));
 if(cutMonthly){
  chosen.priceRight=Math.min(chosen.priceRight, cutMonthly.x0-glyph*.6);
  chosen.monthLeft=null;
  chosen.monthlyHeadingLeft=null;
 }`);

  // A sparse segmentation pass can return no boxes in a densely packed snip.
  // Try the native block mode before failing, with at most two full-image reads.
  template = replaceOnce(template, empty, `const usedBlockLayout=!lines.length;
  if(usedBlockLayout){
   v34Status('Checking the screenshot for tightly spaced text…');
   try{
    await worker.setParameters({tessedit_pageseg_mode:'6',tessedit_char_whitelist:''});
    ocr=await worker.recognize(canvas);
    words=v58OcrWords(ocr);
    lines=v58GroupLines(words);
   }finally{
    await worker.setParameters({tessedit_pageseg_mode:'11',tessedit_char_whitelist:''});
   }
   if(!lines.length)throw Error('No readable deal text found. Paste a clear Darwin window or a closer crop.');
  }`);
  return replaceOnce(template, secondPass,
    "if(!usedBlockLayout&&(!table||missing.length>=4)){\n   v34Status('Cross-checking missing table/fields");
}
