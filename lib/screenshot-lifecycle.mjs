// Shared by the native Manager and its owner preview. Keep screenshots, OCR
// text, filenames and customer identifiers out of the diagnostic record.
export const lifecycleScript = String.raw`
const vxScreenshotRead = (() => {
  let current = null, last = null, sequence = 0;
  const now = () => performance.now();
  const ms = value => Math.round(value);
  const epoch = () => globalThis.VXDealSession?.epoch;
  const heap = () => performance.memory?.usedJSHeapSize ?? null;
  const limit = 60000;
  const retired = new WeakSet();
  const workerLeases = new Set();
  const copy = data => data ? JSON.parse(JSON.stringify(data)) : null;
  globalThis.VXScreenReadDiagnostics = Object.freeze({latest: () => copy(current?.data ?? last)});
  function begin(file) {
    const capture = {start:now(), pending:new Set(), fault:null, expired:false, canvas:null, workMs:0,
      data:{sequence:++sequence, bytes:file.size, epoch:epoch(), width:null, height:null,
        canvasPixels:0, releasedCanvasPixels:0, workersCreated:0, workersRetired:0, workerLifetimesMs:[],
        stage:'dispatch', stages:{}, status:'reading', heapStart:heap()}};
    current = capture;
    return capture;
  }
  function check(capture) {
    if (!capture) return;
    if (capture.expired || capture.data.epoch !== epoch()) {
      const e = Error('Earlier screenshot ignored because its deal session ended.');
      e.vxStale = true;
      throw e;
    }
    if (capture.fault) throw capture.fault;
  }
  function release(worker) {
    if (!worker || retired.has(worker)) return;
    retired.add(worker);
    try { Promise.resolve(worker.terminate()).catch(() => {}); } catch {}
  }
  function retire(lease) {
    if (!workerLeases.delete(lease)) return;
    if (lease.worker) {
      release(lease.worker);
    } else {
      // Tesseract resolves createWorker only after the model has initialized.
      // A WASM startup stall can otherwise hide a still-running native thread.
      lease.thread?.terminate();
    }
    if (lease.capture && (lease.worker || lease.thread)) {
      lease.capture.data.workersRetired++;
      lease.capture.data.workerLifetimesMs.push({kind:lease.kind,ms:ms(now()-lease.start)});
    }
    lease.reset();
  }
  async function stage(capture, name, work, releaseLate) {
    check(capture);
    if (!capture) return work();
    const start = now();
    capture.data.stage = name;
    const metrics = capture.data.stages[name] ??= {calls:0, ms:0};
    metrics.calls++;
    let cancel, timer, closed = false;
    const guard = new Promise((_, reject) => {
      cancel = reject;
      timer = setTimeout(() => {
        const error = Error('The local screenshot reader stopped responding. Paste the screenshot again or choose the Darwin window.');
        error.vxReadTimeout = true;
        capture.fault = error;
        reject(error);
      }, Math.min(limit, Math.max(0, 120000 - capture.workMs)));
    });
    capture.pending.add(cancel);
    // Do not transfer a late bitmap or a late-starting worker to another deal.
    const result = Promise.resolve().then(work).then(value => {
      if (closed) { releaseLate?.(value); return; }
      try { check(capture); } catch (e) { releaseLate?.(value); throw e; }
      return value;
    });
    try { return await Promise.race([result, guard]); }
    finally {
      closed = true;
      clearTimeout(timer);
      const duration=ms(now()-start);
      metrics.ms += duration;capture.workMs += duration;
      capture.pending.delete(cancel);
    }
  }
  async function worker(kind, factory, reset) {
    const capture = current;
    const lease = {capture,kind,reset,start:now(),worker:null,thread:null};
    workerLeases.add(lease);
    // The pinned browser adapter constructs its dedicated Worker synchronously.
    // Track only that constructor call and URL. Restore the standard constructor
    // immediately, before any asynchronous code or other UI event can run.
    function startWorker() {
      const Native = globalThis.Worker;
      if (!capture || typeof Native !== 'function') return factory();
      const Tracked = new Proxy(Native, {construct(target,args) {
        const thread=Reflect.construct(target,args);
        if (String(args[0]) === new URL('/ocr/tesseract-5.1.1/worker.min.js',document.baseURI).href) {
          lease.thread=thread;capture.data.workersCreated++;
        }
        return thread;
      }});
      try { globalThis.Worker=Tracked; } catch { return factory(); }
      if (globalThis.Worker!==Tracked) return factory();
      try { return factory(); } finally { globalThis.Worker=Native; }
    }
    try {
      const raw = await stage(capture, kind+'Start', startWorker, release);
      if (!workerLeases.has(lease)) { release(raw); throw Error('Screenshot reader closed. Paste again.'); }
      lease.worker = raw;
      if (capture && !lease.thread) capture.data.workersCreated++;
      for (const method of ['setParameters','recognize']) {
        const original = raw[method];
        raw[method] = function(...args) {
          if (!workerLeases.has(lease)) return Promise.reject(Error('Local screenshot reader closed. Paste again.'));
          return stage(current, kind+(method==='recognize'?'Recognize':'Configure'), () => original.apply(this,args));
        };
      }
      return raw;
    } catch (e) { retire(lease); throw e; }
  }
  function transition(capture, name) {
    check(capture);
    capture.data.stage=name;
    capture.data.stages[name]={atMs:ms(now()-capture.start)};
  }
  function end(capture, status) {
    if (!capture || capture.expired) return;
    capture.expired=true;
    const stale=Error('Earlier screenshot ignored because its deal session ended.');stale.vxStale=true;
    for (const cancel of capture.pending) cancel(stale);
    for (const lease of [...workerLeases]) retire(lease);
    if (capture.canvas) {
      capture.data.releasedCanvasPixels=capture.canvas.width*capture.canvas.height;
      capture.canvas.width=0;
      capture.canvas.height=0;
      capture.canvas=null;
    }
    Object.assign(capture.data,{status, elapsedMs:ms(now()-capture.start),endEpoch:epoch(),heapEnd:heap()});
    last = capture.data;
    if (current===capture) current=null;
  }
  function cancelForDealChange() {
    if (!current || current.data.epoch===epoch()) return;
    const error = Error('Earlier screenshot ignored because another deal was started.');error.vxStale=true;
    for (const cancel of current.pending) cancel(error);
  }
  globalThis.addEventListener?.('pagehide', () => {
    if (current) end(current,'page-ended');
    else for (const lease of [...workerLeases]) retire(lease);
  });
  return {begin,stage,worker,check,end,transition,cancelForDealChange,get current(){return current;}};
})();
`;

function replaceOne(text, from, to) {
  if (text.split(from).length !== 2) throw Error('Unexpected native screenshot lifecycle anchor: ' + from.slice(0,80));
  return text.replace(from, () => to);
}

// Apply to a fully composed v49-compatible Manager. Smaller excerpts used to
// test unrelated native transforms do not contain this script.
export function installScreenshotLifecycle(html) {
  if (!html.includes('async function v59ReadFullScreenshot(file){')) return html;
  const start = html.indexOf('async function v59ReadFullScreenshot(file){');
  const end = html.indexOf('// VIN-only NHTSA decoding',start);
  if (end < 0) throw Error('Unexpected native screenshot dispatch boundary');
  let reader = html.slice(start,end);
  reader=replaceOne(reader,'async function v59ReadFullScreenshot(file){','async function v59ReadFullScreenshot(file,sourceBitmap,readAttempt){');
  reader=replaceOne(reader,' const vxCapture=VXDealSession.begin();',` const vxCapture=VXDealSession.begin();
 const diagnostic=readAttempt||vxScreenshotRead.begin(file);
 let outcome='failed';`);
  reader=replaceOne(reader,'  const worker=await v20GetWorker(),canvas=await v20ImageForOCR(file);',`  const canvas=await v20ImageForOCR(file,sourceBitmap);
  diagnostic.canvas=canvas;diagnostic.data.canvasPixels=canvas.width*canvas.height;
  vxScreenshotRead.check(diagnostic);
  const worker=await v20GetWorker();`);
  reader=replaceOne(reader,'  await VXDealSession.prepare(vxCapture,facts,fields,built.products);',`  vxScreenshotRead.transition(diagnostic,'prepare');
  await VXDealSession.prepare(vxCapture,facts,fields,built.products);
  vxScreenshotRead.transition(diagnostic,'commit');`);
  reader=replaceOne(reader,'  VXDealSession.committed(vxCapture);',"  VXDealSession.committed(vxCapture);outcome='committed';");
  reader=replaceOne(reader,"}catch(e){if(!e?.vxStale)console.error('V59 import failed',e);VXDealSession.failed(vxCapture,e);}",` }catch(e){
  outcome=e?.vxStale?'stale':e?.vxReadTimeout?'timeout':'failed';
  VXDealSession.failed(vxCapture,e);
 }`);
  reader=replaceOne(reader,' finally{v59QC.importBusy=false;'," finally{vxScreenshotRead.end(diagnostic,outcome);v59QC.importBusy=false;");
  const dispatch=reader.indexOf(' const vxImportEpoch=globalThis.VXDealSession?.epoch;');
  if(dispatch<0 || !reader.slice(dispatch).includes('return v20ReadScreenshot(file);'))throw Error('Unexpected full-frame dispatcher');
  reader=reader.slice(0,dispatch)+` const attempt=vxScreenshotRead.begin(file);
 let bitmap;
 try{
  if(file.size>48*1024*1024)throw Error('Screenshot exceeds 48 MiB. Capture the Darwin window or paste overlapping sections.');
  bitmap=await vxScreenshotRead.stage(attempt,'decode',()=>createImageBitmap(file),late=>late.close());
  attempt.data.width=bitmap.width;attempt.data.height=bitmap.height;
  if(bitmap.width>=600&&bitmap.height>=330)return await v34ReadFullScreenshot(file,bitmap,attempt);
  await v20ReadScreenshot(file,bitmap,attempt);
 }catch(e){
  VXDealSession.failed(null,e);
  vxScreenshotRead.end(attempt,e?.vxStale?'stale':e?.vxReadTimeout?'timeout':'failed');
 }finally{
  if(bitmap?.width)bitmap.close();
  if(!attempt.expired)vxScreenshotRead.end(attempt,'small-crop');
 }
};
`;
  html=html.slice(0,start)+reader+html.slice(end);
  html=replaceOne(html,'async function v20GetWorker(){',lifecycleScript+'\nasync function v20GetWorker(){');
  html=replaceOne(html,'   await v20LoadLibrary();\n   const ocrRoot=',"   await vxScreenshotRead.stage(vxScreenshotRead.current,'library',()=>v20LoadLibrary());\n   const ocrRoot=");
  html=replaceOne(html,"   const worker=await Tesseract.createWorker('eng',1,{","   const worker=await vxScreenshotRead.worker('primary',()=>Tesseract.createWorker('eng',1,{");
  html=replaceOne(html,"   }});\n   await worker.setParameters({tessedit_pageseg_mode:'6', preserve_interword_spaces:'1'});",`   }}),()=>{v20OcrPromise=null;v20OcrWorker=null;});
   await worker.setParameters({tessedit_pageseg_mode:'6', preserve_interword_spaces:'1'});`);
  html=replaceOne(html,'async function v20ImageForOCR(file){','async function v20ImageForOCR(file,sourceBitmap){');
  html=replaceOne(html,' const img=await createImageBitmap(file);\n try{\n  if(img.width<180',` const img=sourceBitmap||await vxScreenshotRead.stage(vxScreenshotRead.current,'decode',()=>createImageBitmap(file),late=>late.close());
 try{
  if(img.width<180`);

  const smallStart=html.indexOf('async function v20ReadScreenshot(file){');
  const smallEnd=html.indexOf('VXDealSession.finish(vxCapture);}',smallStart);
  if(smallStart<0 || smallEnd<0)throw Error('Unexpected small screenshot reader');
  const finish='VXDealSession.finish(vxCapture);}';
  let small=html.slice(smallStart,smallEnd+finish.length);
  small=replaceOne(small,'v20ReadScreenshot(file){','v20ReadScreenshot(file,sourceBitmap,readAttempt){');
  small=replaceOne(small,' const vxCapture=VXDealSession.begin();',` const vxCapture=VXDealSession.begin();
 const diagnostic=readAttempt||vxScreenshotRead.begin(file);
 let outcome='failed';`);
  small=replaceOne(small,'  const worker=await v20GetWorker();\n  const canvas=await v20ImageForOCR(file);',`  const canvas=await v20ImageForOCR(file,sourceBitmap);
  diagnostic.canvas=canvas;diagnostic.data.canvasPixels=canvas.width*canvas.height;
  const worker=await v20GetWorker();`);
  small=small.replaceAll('await VXDealSession.prepare(vxCapture,',"vxScreenshotRead.transition(diagnostic,'prepare');await VXDealSession.prepare(vxCapture,");
  // prepare() can perform a final original-pixel VIN reread, including in a
  // partial screenshot. Re-check the guard after that async step, before writes.
  small=small.replaceAll(';v21AdoptCatalog(v21ParseCatalog(full.data.text',";vxScreenshotRead.transition(diagnostic,'commit');v21AdoptCatalog(v21ParseCatalog(full.data.text");
  small=replaceOne(small,'  v20DisplayReview(fields);',"  vxScreenshotRead.transition(diagnostic,'commit');v20DisplayReview(fields);");
  small=small.replaceAll('VXDealSession.committed(vxCapture);',"VXDealSession.committed(vxCapture);outcome='committed';");
  small=small.replaceAll('VXDealSession.failed(vxCapture,e);',"outcome=e?.vxStale?'stale':e?.vxReadTimeout?'timeout':'failed';VXDealSession.failed(vxCapture,e);");
  small=replaceOne(small,'finally{v20Busy=false;',"finally{vxScreenshotRead.end(diagnostic,outcome);v20Busy=false;");
  html=html.slice(0,smallStart)+small+html.slice(smallEnd+finish.length);

  const catalogStart=html.indexOf('async function v21ReadCatalogScreenshot(file){');
  const catalogEnd=html.indexOf('function v21RenderCatalogSlide',catalogStart);
  if(catalogStart<0 || catalogEnd<0)throw Error('Unexpected catalog screenshot reader');
  let catalog=html.slice(catalogStart,catalogEnd);
  catalog=replaceOne(catalog,' const vxCapture=VXDealSession.begin();',` const vxCapture=VXDealSession.begin();
 const diagnostic=vxScreenshotRead.begin(file);let outcome='failed';`);
  catalog=replaceOne(catalog,'  const worker=await v20GetWorker();const canvas=await v20ImageForOCR(file);',`  const canvas=await v20ImageForOCR(file);
  diagnostic.canvas=canvas;diagnostic.data.canvasPixels=canvas.width*canvas.height;
  const worker=await v20GetWorker();`);
  catalog=replaceOne(catalog,'VXDealSession.assert(vxCapture);v21AdoptCatalog(found);',"vxScreenshotRead.transition(diagnostic,'commit');VXDealSession.assert(vxCapture);v21AdoptCatalog(found);outcome='committed';");
  catalog=replaceOne(catalog," }catch(e){if(!e?.vxStale)"," }catch(e){outcome=e?.vxStale?'stale':e?.vxReadTimeout?'timeout':'failed';if(!e?.vxStale)");
  catalog=replaceOne(catalog,'finally{v21CatalogBusy=false;','finally{vxScreenshotRead.end(diagnostic,outcome);v21CatalogBusy=false;');
  html=html.slice(0,catalogStart)+catalog+html.slice(catalogEnd);

  // This optional late-installed VIN engine is present in the full Manager.
  const fast="if(!fastWorkerPromise)fastWorkerPromise=Tesseract.createWorker('eng',1,{";
  if (html.includes(fast)) {
    html=replaceOne(html,'bitmap=await createImageBitmap(record.file);',"bitmap=await vxScreenshotRead.stage(vxScreenshotRead.current,'vinSourceDecode',()=>createImageBitmap(record.file),late=>late.close());");
    html=replaceOne(html,fast,"if(!fastWorkerPromise)fastWorkerPromise=vxScreenshotRead.worker('vin',()=>Tesseract.createWorker('eng',1,{");
    html=replaceOne(html,"cachePath:'vinoryx-vin-fast-v1',gzip:true\n  }).catch(()=>null);","cachePath:'vinoryx-vin-fast-v1',gzip:true\n  }),()=>{fastWorkerPromise=null;}).catch(()=>null);");
  }
  const epoch='epoch++;lastImport=null;refreshUndo();';
  if(html.split(epoch).length!==3)throw Error('Expected New deal and Recall epoch changes');
  return html.replaceAll(epoch,epoch+'vxScreenshotRead.cancelForDealChange();');
}
