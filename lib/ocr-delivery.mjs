// Current and archived hosted editions share a sealed Manager template. Only
// apply this transform when the pinned engine declaration is present.
export function installLocalOcrEngine(template) {
  const remote = "const V20_OCR_CDN = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';";
  const worker = "const worker=await Tesseract.createWorker('eng',1,{logger:";
  if (!template.includes(remote) && !template.includes(worker)) return template;
  if (template.split(remote).length !== 2 || template.split(worker).length !== 2) {
    throw new Error('Expected one supported hosted OCR engine and worker');
  }
  return template
    .replace(remote, "const V20_OCR_CDN = '/ocr/tesseract-5.1.1/tesseract.min.js';")
    .replace(worker, `const ocrRoot=new URL('/ocr/tesseract-5.1.1/',document.baseURI).href;
   const worker=await Tesseract.createWorker('eng',1,{
     workerPath:ocrRoot+'worker.min.js',corePath:ocrRoot,langPath:ocrRoot,workerBlobURL:false,logger:`);
}
