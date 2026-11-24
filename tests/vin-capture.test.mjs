import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {Document} from './helpers/admin-dom.cjs';

const source = process.env.VINORYX_CURRENT_BUILD ? await readFile(process.env.VINORYX_CURRENT_BUILD,'utf8') : null;
const workflow = await readFile(new URL('../lib/vehicle-workflow.js',import.meta.url),'utf8');
const captureAddon = await readFile(new URL('../lib/vin-capture.js',import.meta.url),'utf8');
const nativeTest = (name, fn) => test(name,{skip:!source},fn);
const deferred = () => {let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};};
function section(from,to) {
  const start=source.indexOf(from),end=source.indexOf(to,start+from.length);
  assert.ok(start>=0&&end>start,`Actual embedded function is available: ${from}`);
  return source.slice(start,end);
}

// Generated check-digit fixtures, not VINs copied from a customer's screenshot.
function syntheticVIN(serial) {
  const vin='1ABCD5340TA'+String(serial).padStart(6,'0');
  const weights=[8,7,6,5,4,3,2,10,0,9,8,7,6,5,4,3,2];
  const trans={A:1,B:2,C:3,D:4,E:5,F:6,G:7,H:8,J:1,K:2,L:3,M:4,N:5,P:7,R:9,S:2,T:3,U:4,V:5,W:6,X:7,Y:8,Z:9};
  const remainder=[...vin].reduce((n,c,i)=>n+(trans[c]??Number(c))*weights[i],0)%11;
  return vin.slice(0,8)+(remainder===10?'X':remainder)+vin.slice(9);
}
const VIN=syntheticVIN(1),OTHER=syntheticVIN(2),WRONG=VIN.slice(0,5)+'S'+VIN.slice(6);
function word(text,x,y=100,width=String(text).length*7){return {text,x0:x,x1:x+width,y0:y-6,y1:y+6,x:x+width/2,y,confidence:96};}
function line(...words){return {words,text:words.map(w=>w.text).join(' '),y:words[0]?.y||0,x0:words[0]?.x0||0,x1:words.at(-1)?.x1||0};}
function panel(vin=WRONG,{left=100,lane=420,top=100,heading='Purchased vehicle',stock='TEST-001'}={}){
  const rows=[];
  if(heading){let x=left;rows.push(line(...heading.split(' ').map(text=>{const w=word(text,x,top);x=w.x1+7;return w;})));}
  rows.push(line(word('Vehicle',left,top+30),word('2026',lane,top+30),word('Example',lane+38,top+30),word('Sedan',lane+95,top+30)));
  if(stock)rows.push(line(word('Stock',left,top+45),word(stock,lane,top+45)));
  rows.push(line(word('VIN',left,top+65),...(vin?[word(vin,lane,top+65)]:[])));
  rows.push(line(word('Miles',left,top+90),word('12',lane,top+90)));
  return rows;
}
const ocr = (text='',lines=[]) => ({data:{text,words:lines.flatMap(row=>row.words).map(w=>({text:w.text,confidence:w.confidence,bbox:{x0:w.x0,x1:w.x1,y0:w.y0,y1:w.y1}}))}});

function setup(options={}) {
  const doc=new Document(),create=doc.createElement.bind(doc);
  const sourcePixels=[160,200,230,255,220,230,240,173];
  const calls={bitmaps:[],canvases:[],draws:[],rasterEvents:[],parameters:[],recognitions:[],events:[],prepared:[],committed:0,getWorker:0,
    fastLoads:[],fastParameters:[],fastRecognitions:[]};
  let epoch=1,serial=0,active=null,context,retryIndex=0;
  const fullReadings=new WeakMap();
  function canvas(){
    const value={width:0,height:0,kind:'canvas',id:calls.canvases.length,pixels:new Uint8ClampedArray(sourcePixels.length)};
    // Separate pixel planes model getImageData's copy semantics. A grayscale
    // edit must be put back before the enlargement can read those pixels.
    const drawing={
      fillRect(){value.pixels.fill(255);},
      drawImage(...args){
        const sourcePixels=Array.from(args[0].pixels);
        const event={type:'draw',canvas:value,args,sourcePixels};
        calls.draws.push(event);calls.rasterEvents.push(event);value.draw=args;
        value.pixels=new Uint8ClampedArray(sourcePixels);
      },
      getImageData(){calls.rasterEvents.push({type:'read',canvas:value});return {data:new Uint8ClampedArray(value.pixels),width:value.width,height:value.height};},
      putImageData(image){value.pixels=new Uint8ClampedArray(image.data);calls.rasterEvents.push({type:'put',canvas:value,pixels:Array.from(value.pixels)});},
    };
    value.getContext=()=>drawing;
    calls.canvases.push(value);return value;
  }
  doc.createElement=(name,...rest)=>name==='canvas'?canvas():create(name,...rest);
  const session={
    get epoch(){return epoch;},
    begin(){active={epoch,id:++serial};return active;},
    assert(token){if(token!==active||token.epoch!==epoch)throw Object.assign(Error('Stale import'),{vxStale:true});},
    async prepare(token,facts,fields){this.assert(token);if(options.prepareFailure)throw Error('Native prepare failed');token.identity={...facts,...fields};calls.prepared.push({token,facts:{...facts},fields:{...fields}});return 'same';},
    committed(token){this.assert(token);calls.committed++;return token.identity;},
    finish(token){if(active===token)active=null;},mark(){},
  };
  const worker={
    async setParameters(parameters){calls.parameters.push({...parameters});calls.events.push('parameters:'+parameters.tessedit_pageseg_mode);if(options.parameterFailure&&calls.parameters.length===1)throw Error('Parameters failed');},
    async recognize(input){
      const full=fullReadings.has(input),entry={input,full,index:full?null:retryIndex++};calls.recognitions.push(entry);calls.events.push('recognize:start');
      let result;
      try{
        if(full)result=fullReadings.get(input);
        else if(options.recognize)result=await options.recognize(entry,context);
        else result=ocr(options.results?.[entry.index]??WRONG);
        return result;
      }finally{calls.events.push('recognize:end');}
    },
  };
  const independent={
    async setParameters(parameters){calls.fastParameters.push({...parameters});},
    async recognize(input){
      const entry={input,index:calls.fastRecognitions.length};calls.fastRecognitions.push(entry);
      if(options.fallback?.recognize)return options.fallback.recognize(entry,context);
      return ocr(options.fallback?.results?.[entry.index]??WRONG);
    },
  };
  context=vm.createContext({
    console,document:doc,Uint8ClampedArray,
    state:{form:{}},v34Deal:{facts:{}},v38Manager:null,v59QC:{importBusy:false},v20Busy:false,v49Restoring:false,
    VXDealSession:session,VXDarwinAnchors:{blueInk:()=>options.blue!==false},
    async createImageBitmap(file){
      const bitmap={kind:'bitmap',width:file.width,height:file.height,pixels:new Uint8ClampedArray(sourcePixels),closed:0,close(){this.closed++;}};
      calls.bitmaps.push(bitmap);
      if(options.decode)await options.decode(bitmap,calls.bitmaps.length,context);
      return bitmap;
    },
    async v20GetWorker(){calls.getWorker++;if(options.getWorker)await options.getWorker(calls.getWorker,context);return worker;},
    vx57PurchasedVehicle(){return {year:'2026',make:'Example',model:'Sedan'};},
    v38RenderManager(){},v38OpenManager(){},v38RenderMenu(){},v49ScheduleSave(){},v46ScheduleVisibleSlides(){},
    ...(options.fallback?{
      location:{origin:options.fallback.origin??'https://vinoryx.test'},
      Tesseract:{async createWorker(language,engine,config){
        calls.fastLoads.push({language,engine,options:{...config}});
        if(options.fallback.create)await options.fallback.create(context);
        return independent;
      }},
    }:{}),
  });
  vm.runInContext(`
    ${section('const V35_VIN_WEIGHTS=', 'function v35NormalizeVIN(')}
    ${section('function v58OcrWords(result){','function v58ReadSections(')}
    ${section('function vxExactScreenshotVIN(raw) {','// A marked row can keep its price')}
    ${section('async function v20ImageForOCR(file){','// V26: split snips locally;')}
  `,context);
  vm.runInContext(workflow,context);
  vm.runInContext(captureAddon,context);
  return {context,api:context.VXVINCapture,workflow:context.VXVehicleWorkflow,session,worker,independent,calls,
    bump(){epoch++;},
    async image(file={size:1000,width:7600,height:3000}){return context.v20ImageForOCR(file);},
    async read(canvas,lines=panel()){fullReadings.set(canvas,ocr(lines.map(r=>r.text).join('\n'),lines));return (await context.v20GetWorker()).recognize(canvas);},
  };
}

nativeTest('recovery maps the VIN cell to the original bitmap and closes both image decodes',async()=>{
  const f=setup({results:[VIN]}),token=f.session.begin(),canvas=await f.image({size:1000,width:7601,height:3001}),lines=panel();
  assert.equal(canvas.width,3800);assert.equal(canvas.height,1500);
  const cell=f.workflow.vehicleRows(lines).find(r=>r.role==='purchased');
  const rect=f.api.bounds(canvas,lines,cell);
  const result=await f.api.retryVIN(await f.context.v20GetWorker(),canvas,lines);
  assert.equal(result,VIN);
  assert.equal(f.calls.bitmaps.length,2);
  assert.deepEqual(f.calls.bitmaps.map(b=>b.closed),[1,1]);
  const bitmap=f.calls.bitmaps[1],native=f.calls.draws.find(draw=>draw.args[0]===bitmap);
  assert.equal(native.args[0],bitmap);
  const sx=bitmap.width/canvas.width,sy=bitmap.height/canvas.height;
  assert.notEqual(sx,sy,'Rounding can give the two axes different actual scales');
  const left=Math.floor(rect.x*sx),top=Math.floor(rect.y*sy);
  const width=Math.ceil((rect.x+rect.width)*sx)-left,height=Math.ceil((rect.y+rect.height)*sy)-top;
  assert.deepEqual(native.args.slice(1),[left,top,width,height,0,0,width,height]);
  assert.ok(native.args.slice(1).every(Number.isInteger),'The original read stays on integer source pixels');
  const enlarged=f.calls.draws.find(draw=>draw.args[0]===native.canvas);
  assert.deepEqual(enlarged.args.slice(1,7),[0,0,width,height,20,20]);
  assert.ok(enlarged.canvas.width<canvas.width,'Only a local VIN cell is recognized');
  assert.deepEqual(f.calls.parameters.at(-1),{tessedit_pageseg_mode:'11',tessedit_char_whitelist:''});
  f.session.finish(token);
});

nativeTest('native pixels become grayscale before integer enlargement and retain their alpha',async()=>{
  const f=setup({results:[VIN]}),canvas=await f.image({size:1000,width:1900,height:800});
  assert.equal(await f.api.retryVIN(f.worker,canvas,panel()),VIN);
  const bitmap=f.calls.bitmaps[1],native=f.calls.draws.find(draw=>draw.args[0]===bitmap);
  const enlarged=f.calls.draws.find(draw=>draw.args[0]===native.canvas);
  assert.deepEqual(native.sourcePixels,[160,200,230,255,220,230,240,173]);
  assert.deepEqual(enlarged.sourcePixels,[191,191,191,255,228,228,228,173]);
  assert.deepEqual(Array.from(bitmap.pixels),native.sourcePixels,'The original bitmap stays untouched');
  const write=f.calls.rasterEvents.find(event=>event.type==='put'&&event.canvas===native.canvas);
  assert.ok(f.calls.rasterEvents.indexOf(write)<f.calls.rasterEvents.indexOf(enlarged));
  assert.deepEqual(enlarged.args.slice(5),[20,20,native.canvas.width*5,native.canvas.height*5]);
  assert.equal(enlarged.canvas.width,native.canvas.width*5+40);
  assert.equal(enlarged.canvas.height,native.canvas.height*5+40);
  assert.equal(f.calls.recognitions[0].input,enlarged.canvas);
});

nativeTest('an exact purchased VIN remains the fast path with no recovery OCR or image decode',async()=>{
  const f=setup(),canvas=await f.image(),before=f.calls.bitmaps.length;
  assert.equal(await f.api.retryVIN(f.worker,canvas,panel(VIN)),VIN);
  assert.equal(f.calls.bitmaps.length,before);
  assert.equal(f.calls.recognitions.length,0);
  assert.equal(f.calls.parameters.length,0);
  assert.equal(f.api.checked('VIN: '+VIN),VIN);
});

nativeTest('absent, ambiguous and trade-only vehicle cells cannot be recovered as purchased',async()=>{
  const f=setup({results:[VIN]}),canvas=await f.image();
  const left=panel(WRONG),right=panel(WRONG,{left:1000,lane:1320});
  const ambiguous=left.map((row,i)=>line(...row.words,...right[i].words));
  for(const lines of [[],[line(word(WRONG,200,100))],panel(WRONG,{heading:'Trade vehicle'}),ambiguous])
    assert.equal(await f.api.retryVIN(f.worker,canvas,lines),'');
  assert.equal(f.calls.recognitions.length,0);
  assert.equal(f.calls.bitmaps.length,1);
});

nativeTest('a separate Trade heading does not block the ordinary Vehicle / Stock / VIN panel',async()=>{
  const f=setup({results:[VIN]}),canvas=await f.image(),lines=panel(WRONG,{heading:''});
  lines.unshift(line(word('Trade',1600,70)));
  const rows=f.workflow.vehicleRows(lines);
  assert.equal(rows.filter(r=>r.role==='ordinary').length,1);
  assert.equal(await f.api.retryVIN(f.worker,canvas,lines),VIN);
  assert.equal(f.calls.recognitions.length,1);
});

nativeTest('legal S/5 mistakes are never guessed into a checksum-valid VIN',async()=>{
  const f=setup({results:[WRONG,WRONG,WRONG]}),canvas=await f.image();
  assert.equal(f.api.checked(WRONG),'');
  assert.equal(f.api.checked(VIN),VIN);
  assert.equal(await f.api.retryVIN(f.worker,canvas,panel(WRONG)),'');
  assert.equal(f.calls.recognitions.length,3);
  assert.equal(f.api.checked(VIN.replace(/0/g,'O')),VIN,'Only characters forbidden in VINs receive native repair');
});

nativeTest('retry variants run sequentially on the shared worker and always restore parameters',async()=>{
  let concurrent=0,peak=0;
  const f=setup({recognize:async()=>{concurrent++;peak=Math.max(peak,concurrent);await Promise.resolve();concurrent--;return ocr(WRONG);}});
  const canvas=await f.image(),worker=await f.context.v20GetWorker();
  assert.equal(await f.context.v20GetWorker(),worker);
  await f.api.retryVIN(worker,canvas,panel());
  assert.equal(peak,1);
  assert.deepEqual(f.calls.parameters.map(p=>p.tessedit_pageseg_mode),['7','7','13','11']);
  assert.deepEqual(f.calls.events,[
    'parameters:7','recognize:start','recognize:end',
    'parameters:7','recognize:start','recognize:end',
    'parameters:13','recognize:start','recognize:end','parameters:11',
  ]);
  assert.ok(f.calls.parameters.slice(0,-1).every(p=>p.tessedit_char_whitelist==='ABCDEFGHJKLMNPRSTUVWXYZ0123456789'));
  assert.ok(f.calls.parameters.slice(0,-1).every(p=>!/[IOQ]/.test(p.tessedit_char_whitelist)));
});

nativeTest('concurrent and later duplicate requests cannot retry a failed canvas again',async()=>{
  const f=setup(),canvas=await f.image(),lines=panel();
  const first=f.api.retryVIN(f.worker,canvas,lines),duplicate=f.api.retryVIN(f.worker,canvas,lines);
  assert.equal(await duplicate,'');assert.equal(await first,'');
  assert.equal(f.calls.recognitions.length,3);
  assert.equal(await f.api.retryVIN(f.worker,canvas,lines),'');
  assert.equal(f.calls.recognitions.length,3);
  assert.equal(f.calls.bitmaps.length,2);
});

nativeTest('conflicting valid text and positioned OCR candidates remain unresolved',async()=>{
  const f=setup({recognize:async()=>ocr(VIN,[line(word(OTHER,30,30))])}),canvas=await f.image();
  assert.equal(await f.api.retryVIN(f.worker,canvas,panel()),'');
  assert.equal(f.calls.recognitions.length,3);
});

nativeTest('small-image prepare and catalog committed route receive the same purchased VIN record',async()=>{
  const f=setup({results:[VIN]}),token=f.session.begin(),canvas=await f.image({size:1000,width:600,height:280});
  await f.read(canvas,panel());
  const facts={},fields={};
  assert.equal(await f.session.prepare(token,facts,fields,[]),'same');
  assert.equal(fields.vin,VIN);assert.equal(facts.vin,VIN);assert.equal(token.identity.vin,VIN);
  assert.equal(fields.year,'2026');assert.equal(fields.model,'Sedan');
  assert.equal(f.calls.recognitions.filter(r=>r.full).length,1);
  assert.equal(f.calls.recognitions.filter(r=>!r.full).length,1);
  f.context.state.form={};f.context.v34Deal.facts={};
  f.session.committed(token);
  assert.equal(f.context.state.form.vin,VIN);assert.equal(f.context.v34Deal.facts.vin,VIN);
  assert.equal(f.context.state.form.model,'Sedan');assert.equal(f.calls.committed,1);
  f.session.finish(token);
  const next=f.session.begin(),nextFacts={},nextFields={};
  await f.session.prepare(next,nextFacts,nextFields,[]);
  assert.equal(nextFields.vin,undefined);
});

nativeTest('full-image retry and repeated layout reads do not add another prepare retry',async()=>{
  const f=setup(),token=f.session.begin(),canvas=await f.image();
  await f.read(canvas);await f.read(canvas);
  assert.equal(await f.api.retryVIN(await f.context.v20GetWorker(),canvas,panel()),'');
  const before=f.calls.recognitions.length,fields={vin:WRONG},facts={vin:WRONG};
  await f.session.prepare(token,facts,fields,[]);
  assert.equal(f.calls.recognitions.length,before);
  assert.equal(f.calls.recognitions.filter(r=>!r.full).length,3);
  assert.equal(fields.vin,undefined);assert.equal(facts.vin,undefined);
});

nativeTest('a recognized trade VIN is excluded from the purchased record on prepare',async()=>{
  const tradeVIN=Array.from({length:100},(_,i)=>syntheticVIN(i+2)).find(v=>v[8]===VIN[8]);
  assert.ok(tradeVIN);assert.notEqual(tradeVIN,VIN);
  const f=setup({results:[tradeVIN]}),token=f.session.begin(),canvas=await f.image();
  const left=panel(WRONG),right=panel(tradeVIN,{left:1000,lane:1320,heading:'Trade vehicle'});
  await f.read(canvas,left.map((row,i)=>line(...row.words,...right[i].words)));
  const facts={},fields={};await f.session.prepare(token,facts,fields,[]);
  assert.equal(fields.vin,undefined);assert.equal(facts.vin,undefined);
  assert.match(facts.vxVINCaptureReview,/Trade-in VIN/);
});

nativeTest('epoch changes during original-bitmap decoding discard the result and close the bitmap',async()=>{
  const gate=deferred(),started=deferred();
  const f=setup({results:[VIN],decode:async(_,number)=>{if(number===2){started.resolve();await gate.promise;}}});
  const token=f.session.begin(),canvas=await f.image();
  const pending=f.api.retryVIN(f.worker,canvas,panel());
  await started.promise;f.bump();gate.resolve();
  assert.equal(await pending,'');
  assert.deepEqual(f.calls.bitmaps.map(b=>b.closed),[1,1]);
  assert.equal(f.calls.recognitions.length,0);
  assert.deepEqual(f.calls.parameters.at(-1),{tessedit_pageseg_mode:'11',tessedit_char_whitelist:''});
  assert.throws(()=>f.session.assert(token),/Stale/);
});

nativeTest('a token change during crop recognition cannot remember an earlier vehicle',async()=>{
  const gate=deferred(),started=deferred();
  const f=setup({recognize:async()=>{started.resolve();await gate.promise;return ocr(VIN);}});
  f.session.begin();const canvas=await f.image();
  const pending=f.api.retryVIN(await f.context.v20GetWorker(),canvas,panel());
  await started.promise;const next=f.session.begin();gate.resolve();
  assert.equal(await pending,'');
  const facts={},fields={};await f.session.prepare(next,facts,fields,[]);
  assert.equal(fields.vin,undefined);assert.equal(facts.vin,undefined);
  assert.deepEqual(f.calls.bitmaps.map(b=>b.closed),[1,1]);
});

nativeTest('a canvas owned by a completed token cannot enter a later same-epoch import',async()=>{
  const f=setup({results:[VIN]}),old=f.session.begin(),canvas=await f.image();
  f.session.finish(old);const next=f.session.begin();
  assert.equal(await f.api.retryVIN(f.worker,canvas,panel()),'');
  assert.equal(await f.api.retryVIN(f.worker,canvas,panel(VIN)),'','The fast path also respects canvas ownership');
  assert.equal(f.calls.recognitions.length,0);
  const facts={},fields={};await f.session.prepare(next,facts,fields,[]);
  assert.equal(fields.vin,undefined);assert.equal(facts.vin,undefined);
});

nativeTest('a token change while prepare obtains its worker cannot contaminate the next import',async()=>{
  const gate=deferred(),started=deferred();
  const f=setup({results:[VIN],getWorker:async(number)=>{if(number===2){started.resolve();await gate.promise;}}});
  const old=f.session.begin(),canvas=await f.image();await f.read(canvas);
  const preparing=f.session.prepare(old,{},{});
  await started.promise;const next=f.session.begin();gate.resolve();
  await assert.rejects(preparing,/Stale/);
  const facts={},fields={};await f.session.prepare(next,facts,fields,[]);
  assert.equal(fields.vin,undefined);assert.equal(facts.vin,undefined);
  assert.equal(f.calls.recognitions.filter(r=>!r.full).length,0,'The stale import must be checked before crop OCR');
});

nativeTest('worker and bitmap failures preserve an unresolved VIN and restore OCR settings',async()=>{
  for(const mode of ['recognition','parameters','decode']){
    const f=setup({
      recognize:mode==='recognition'?async()=>{throw Error('OCR failed');}:undefined,
      parameterFailure:mode==='parameters',
      decode:mode==='decode'?async(_,number)=>{if(number===2)throw Error('Bitmap decode failed');}:undefined,
    });
    const canvas=await f.image();
    assert.equal(await f.api.retryVIN(f.worker,canvas,panel()),'',mode);
    assert.deepEqual(f.calls.parameters.at(-1),{tessedit_pageseg_mode:'11',tessedit_char_whitelist:''},mode);
    if(mode!=='decode')assert.deepEqual(f.calls.bitmaps.map(b=>b.closed),[1,1],mode);
    assert.equal(await f.api.retryVIN(f.worker,canvas,panel()),'',mode);
  }
});

nativeTest('native prepare failures remain visible after bounded local recovery',async()=>{
  const f=setup({results:[VIN],prepareFailure:true}),token=f.session.begin(),canvas=await f.image();
  await f.read(canvas);
  await assert.rejects(f.session.prepare(token,{},{}),/Native prepare failed/);
  assert.deepEqual(f.calls.bitmaps.map(b=>b.closed),[1,1]);
  assert.deepEqual(f.calls.parameters.at(-1),{tessedit_pageseg_mode:'11',tessedit_char_whitelist:''});
});

function withSummary({primary=WRONG,summary=VIN,stock=VIN.slice(-6),left=1600,top=500,header=true,tradeHeading=null,extra=[]}={}){
  const lines=panel(primary,{stock});
  if(tradeHeading!==null)lines.push(line(word('Trade',left,tradeHeading)));
  if(header)lines.push(line(word('2026',left,top-30),word('Example',left+40,top-30),word('Sedan',left+100,top-30)));
  lines.push(line(word(summary,left,top)),...extra);
  return lines.sort((a,b)=>a.y-b.y);
}
function purchasedCell(f,lines){return f.workflow.vehicleRows(lines).find(r=>r.role==='purchased'||r.role==='ordinary');}

nativeTest('a unique summary VIN anchored by printed stock receives its own bounded reread',async()=>{
  const f=setup({results:[WRONG,WRONG,WRONG,VIN]}),token=f.session.begin(),canvas=await f.image(),lines=withSummary();
  const secondary=f.api.summaryCell(lines,purchasedCell(f,lines));
  assert.ok(secondary);assert.equal(secondary.value.text,VIN);
  assert.equal(await f.api.retryVIN(f.worker,canvas,lines),VIN);
  assert.equal(f.calls.recognitions.length,4);
  const crops=f.calls.draws.filter(draw=>draw.args.length===9&&draw.args[0].kind==='bitmap');
  assert.ok(crops[3].args[1]>crops[0].args[1],'The fourth read uses the independently printed summary cell');
  assert.equal(f.calls.bitmaps.length,2,'Both regions reuse a single decoded original');
  assert.deepEqual(f.calls.bitmaps.map(b=>b.closed),[1,1]);
  const facts={},fields={};await f.session.prepare(token,facts,fields,[]);
  assert.equal(fields.vin,VIN);assert.equal(facts.vin,VIN);
});

nativeTest('summary fallback requires a printed matching stock, nearby year and exactly one eligible cell',()=>{
  const f=setup();
  const repeated=[line(word('2026',2300,470)),line(word(VIN,2300,500))];
  const distant=withSummary();distant.find(row=>row.words[0].text==='2026'&&row.words[0].x0===1600).y=300;
  const manyDifferences='ZZZ'+WRONG.slice(3);
  for(const [label,lines]of [
    ['missing stock',withSummary({stock:''})],['wrong stock',withSummary({stock:'987654'})],
    ['long non-suffix stock',withSummary({stock:'ORDER-000001'})],['missing year',withSummary({header:false})],
    ['distant year',distant],['two summaries',withSummary({extra:repeated})],
    ['too many different characters',withSummary({summary:manyDifferences})],
    ['missing primary VIN',withSummary({primary:''})],
  ])assert.equal(!!f.api.summaryCell(lines,purchasedCell(f,lines)),false,label);
});

nativeTest('summary values under nearby or distant Trade headings are never purchased candidates',()=>{
  const f=setup();
  for(const [summary,tradeHeading]of [[VIN,460],[WRONG,460],[WRONG,300]]){
    const lines=withSummary({summary,tradeHeading});
    assert.equal(!!f.api.summaryCell(lines,purchasedCell(f,lines)),false,`trade heading ${tradeHeading}, summary ${summary}`);
  }
});

nativeTest('without an independent model, a valid initial summary still requires rereading and stays at six',async()=>{
  const f=setup(),canvas=await f.image(),lines=withSummary();
  assert.equal(await f.api.retryVIN(f.worker,canvas,lines),'');
  assert.equal(f.calls.recognitions.length,6);
  assert.equal(await f.api.retryVIN(f.worker,canvas,lines),'');
  assert.equal(f.calls.recognitions.length,6);
});

nativeTest('an independently reread summary must retain the full eight-character printed stock suffix',async()=>{
  // T and L share VIN transliteration value 3, so this different year code has
  // a valid checksum and the same final six digits. The printed eight-character
  // stock must still reject it as a different vehicle.
  const different=VIN.slice(0,9)+'L'+VIN.slice(10);
  const f=setup({results:[WRONG,WRONG,WRONG,different,different,different]}),canvas=await f.image(),lines=withSummary({stock:VIN.slice(-8)});
  assert.equal(f.api.checked(different),different);
  assert.ok(f.api.summaryCell(lines,purchasedCell(f,lines)));
  assert.equal(await f.api.retryVIN(f.worker,canvas,lines),'');
  assert.equal(f.calls.recognitions.length,6);
});

nativeTest('neither VIN region may accept a different check digit from the printed primary VIN',async()=>{
  for(const summary of [false,true]){
    const f=setup(),check=f.context.v35CheckDigit(WRONG);
    const falseValid=WRONG.slice(0,8)+check+WRONG.slice(9);
    assert.equal(f.api.checked(falseValid),falseValid,'The dangerous alternate is independently checksum-valid');
    assert.notEqual(falseValid[8],WRONG[8]);
    f.worker.recognize=async input=>{f.calls.recognitions.push({input,full:false});return ocr(falseValid);};
    const canvas=await f.image(),lines=summary?withSummary():panel();
    assert.equal(await f.api.retryVIN(f.worker,canvas,lines),'',summary?'summary path':'primary path');
    assert.equal(f.calls.recognitions.length,summary?6:3);
  }
});

nativeTest('the independent model stays unloaded for valid VINs and successful main-worker recovery',async()=>{
  const f=setup({results:[VIN],fallback:{results:[OTHER]}}),direct=await f.image();
  assert.equal(await f.api.retryVIN(f.worker,direct,panel(VIN)),VIN);
  assert.equal(f.calls.fastLoads.length,0);assert.equal(f.calls.recognitions.length,0);
  const repaired=await f.image();
  assert.equal(await f.api.retryVIN(f.worker,repaired,panel()),VIN);
  assert.equal(f.calls.recognitions.length,1);
  assert.equal(f.calls.fastLoads.length,0);assert.equal(f.calls.fastRecognitions.length,0);
});

nativeTest('the independent model initializes once with an isolated same-origin cache and at most two tiny reads per capture',async()=>{
  const f=setup({fallback:{}});
  for(let i=0;i<2;i++){
    const token=f.session.begin(),canvas=await f.image();
    const before=f.calls.fastRecognitions.length;
    assert.equal(await f.api.retryVIN(f.worker,canvas,panel()),'');
    assert.equal(f.calls.fastRecognitions.length-before,2);
    assert.equal(await f.api.retryVIN(f.worker,canvas,panel()),'');
    assert.equal(f.calls.fastRecognitions.length-before,2);
    f.session.finish(token);
  }
  assert.deepEqual(f.calls.fastLoads,[{language:'eng',engine:1,options:{
    workerPath:'https://vinoryx.test/ocr/tesseract-5.1.1/worker.min.js',
    corePath:'https://vinoryx.test/ocr/tesseract-5.1.1/',workerBlobURL:false,
    langPath:'https://vinoryx.test/ocr/vin-fast-v1',cachePath:'vinoryx-vin-fast-v1',gzip:true,
  }}]);
  assert.equal(f.calls.recognitions.length,6);
  assert.equal(f.calls.fastRecognitions.length,4);
  assert.ok(f.calls.fastRecognitions.every(({input})=>input.width<1000&&input.height<200&&input.draw[0].kind==='canvas'));
  assert.ok(f.calls.fastParameters.every(p=>p.tessedit_pageseg_mode==='7'&&p.tessedit_char_whitelist==='ABCDEFGHJKLMNPRSTUVWXYZ0123456789'));
  assert.deepEqual(f.calls.bitmaps.map(b=>b.closed),[1,1,1,1]);
  assert.deepEqual(f.calls.parameters.at(-1),{tessedit_pageseg_mode:'11',tessedit_char_whitelist:''});
});

nativeTest('independent summary OCR reaches native prepare and committed without another full-image read',async()=>{
  const f=setup({fallback:{results:[VIN]}}),token=f.session.begin(),canvas=await f.image(),lines=withSummary();
  await f.read(canvas,lines);
  const facts={},fields={};await f.session.prepare(token,facts,fields,[]);
  assert.equal(fields.vin,VIN);assert.equal(facts.vin,VIN);assert.equal(token.identity.vin,VIN);
  assert.equal(f.calls.recognitions.filter(r=>r.full).length,1);
  assert.equal(f.calls.recognitions.filter(r=>!r.full).length,6);
  assert.equal(f.calls.fastLoads.length,1);assert.equal(f.calls.fastRecognitions.length,1);
  const independentCrop=f.calls.fastRecognitions[0].input;
  const native=independentCrop.draw[0],source=native.draw;
  const secondary=f.api.summaryCell(lines,purchasedCell(f,lines)),rect=f.api.bounds(canvas,lines,secondary);
  assert.equal(source[0],f.calls.bitmaps[1]);
  assert.equal(source[1],Math.floor(rect.x*f.calls.bitmaps[1].width/canvas.width),'Independent OCR uses the corroborated summary cell');
  assert.ok(independentCrop.width<canvas.width);
  f.context.state.form={};f.context.v34Deal.facts={};f.session.committed(token);
  assert.equal(f.context.state.form.vin,VIN);assert.equal(f.context.v34Deal.facts.vin,VIN);
  assert.deepEqual(f.calls.bitmaps.map(b=>b.closed),[1,1]);
});

nativeTest('independent model results must retain the primary check digit and complete summary stock suffix',async()=>{
  for(const mode of ['check digit','stock suffix']){
    const f=setup({fallback:{}});
    const falseVIN=mode==='check digit'
      ? WRONG.slice(0,8)+f.context.v35CheckDigit(WRONG)+WRONG.slice(9)
      : VIN.slice(0,9)+'L'+VIN.slice(10);
    assert.equal(f.api.checked(falseVIN),falseVIN,'The rejected alternate has a valid checksum');
    f.independent.recognize=async input=>{f.calls.fastRecognitions.push({input});return ocr(falseVIN);};
    const canvas=await f.image(),lines=mode==='check digit'?panel():withSummary({stock:VIN.slice(-8)});
    assert.equal(await f.api.retryVIN(f.worker,canvas,lines),'',mode);
    assert.equal(f.calls.recognitions.length,mode==='check digit'?3:6,mode);
    assert.equal(f.calls.fastRecognitions.length,2,mode);
    assert.equal(f.calls.fastLoads.length,1,mode);
    assert.deepEqual(f.calls.bitmaps.map(b=>b.closed),[1,1],mode);
  }
});

nativeTest('model-load rejection stays blank and does not repeatedly reload the failed model',async()=>{
  const f=setup({fallback:{create:async()=>{throw Error('Model unavailable');}}});
  for(let i=0;i<2;i++)assert.equal(await f.api.retryVIN(f.worker,await f.image(),panel()),'');
  assert.equal(f.calls.fastLoads.length,1);
  assert.equal(f.calls.fastRecognitions.length,0);
  assert.equal(f.calls.fastParameters.length,0);
  assert.deepEqual(f.calls.bitmaps.map(b=>b.closed),[1,1,1,1]);
  assert.deepEqual(f.calls.parameters.at(-1),{tessedit_pageseg_mode:'11',tessedit_char_whitelist:''});
});

nativeTest('non-HTTP contexts never initialize the hosted independent model',async()=>{
  const f=setup({fallback:{origin:'null'}}),canvas=await f.image();
  assert.equal(await f.api.retryVIN(f.worker,canvas,panel()),'');
  assert.equal(f.calls.fastLoads.length,0);assert.equal(f.calls.fastRecognitions.length,0);
});

nativeTest('epoch or token changes while the independent model loads cannot remember an earlier VIN',async()=>{
  for(const mode of ['epoch','token']){
    const gate=deferred(),started=deferred();
    const f=setup({fallback:{results:[VIN],create:async()=>{started.resolve();await gate.promise;}}});
    f.session.begin();const canvas=await f.image(),pending=f.api.retryVIN(f.worker,canvas,panel());
    await started.promise;if(mode==='epoch')f.bump();const next=f.session.begin();gate.resolve();
    assert.equal(await pending,'',mode);
    assert.equal(f.calls.fastLoads.length,1);assert.equal(f.calls.fastRecognitions.length,0,mode);
    assert.equal(f.calls.fastParameters.length,0,mode);
    const facts={},fields={};await f.session.prepare(next,facts,fields,[]);
    assert.equal(fields.vin,undefined,mode);assert.equal(facts.vin,undefined,mode);
    assert.deepEqual(f.calls.bitmaps.map(b=>b.closed),[1,1],mode);
  }
});

nativeTest('a late independent OCR completion cannot apply its VIN after the token changes',async()=>{
  const gate=deferred(),started=deferred();
  const f=setup({fallback:{recognize:async()=>{started.resolve();await gate.promise;return ocr(VIN);}}});
  f.session.begin();const canvas=await f.image(),pending=f.api.retryVIN(f.worker,canvas,panel());
  await started.promise;const next=f.session.begin();gate.resolve();
  assert.equal(await pending,'');assert.equal(f.calls.fastRecognitions.length,1);
  const facts={},fields={};await f.session.prepare(next,facts,fields,[]);
  assert.equal(fields.vin,undefined);assert.equal(facts.vin,undefined);
  assert.deepEqual(f.calls.bitmaps.map(b=>b.closed),[1,1]);
});
