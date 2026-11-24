const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert/strict');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'});try{for(const mode of ['click','keyboard','file']){
 const c=await b.newContext({permissions:['clipboard-read','clipboard-write'],viewport:{width:1366,height:768}});
 const origin=process.env.MATRIX_ORIGIN||'http://127.0.0.1:4886';await c.route('**/*',r=>r.request().url().startsWith(origin+'/')||r.request().url().startsWith('blob:')?r.continue():r.abort());
 const p=await c.newPage();await p.goto(origin+'/candidate.html');const m=p.frameLocator('#vxControllerFrame');const chip=m.locator('#vxPasteScreenshot');await chip.waitFor();
 await p.evaluate(()=>{window.nCommits=0;const saved=VXDealSession.committed;VXDealSession.committed=function(...args){nCommits++;return saved.apply(this,args);}});
 if(mode==='file')await m.locator('#vxManagerScreenshotFile').setInputFiles(require('path').join(__dirname,'fictional-zero.png'));
 else{await p.evaluate(async text=>{const bytes=Uint8Array.from(atob(text),c=>c.charCodeAt(0));await navigator.clipboard.write([new ClipboardItem({'image/png':new Blob([bytes],{type:'image/png'})})]);},fs.readFileSync(require('path').join(__dirname,'fictional-zero.png'),'base64'));if(mode==='click')await chip.click();else{await chip.focus();await p.keyboard.press('Control+v');}}
 await p.waitForFunction(()=>nCommits===1,null,{timeout:100000});await p.waitForTimeout(1000);
 const snap=()=>p.evaluate(()=>({type:state.form.dealtype,amount:v34Deal.facts.cashAmount,due:v34Deal.facts.cashDue,selected:v34Deal.facts.productTotal,id:v34Deal.facts.darwinDealNumber,offers:v34Deal.products.filter(x=>x.source==='Darwin screenshot').map(x=>[x.name,x.price]),commits:nCommits}));
 const row=await snap();console.log(mode,JSON.stringify(row));assert.equal(row.type,'CASH');assert.equal(row.selected,0);assert.equal(row.id,'C-TEST-208');assert.equal(row.amount,28450);assert.equal(row.offers.length,5);
 if(mode==='click'){
  const btn=m.locator('#v38ShowSlides');await btn.evaluate(e=>e.click());const win=c.pages().find(page=>page!==p);assert.ok(win);await win.locator('[href*="mountain-stage-r51025.webp"]').first().waitFor({state:'visible',timeout:30000});
  await m.locator('#v38ShowMenu').evaluate(e=>e.click());await p.waitForFunction(()=>document.getElementById('v34PricingNote')?.textContent.includes('Original Darwin cash due: $28,450.00'));
  const target=await p.evaluate(()=>v34Deal.products.find(p=>p.name==='Tire & Wheel').id);const field=m.locator('[data-v38-edit=price][data-v38-id="'+target+'"]');await field.evaluate(e=>{e.value='475';e.dispatchEvent(new Event('change',{bubbles:true}));});
  const stored=await p.evaluate(async()=>{const ok=v49StoreSnapshot('C-TEST-208',false);if(!ok)return false;VXDealSession.newDeal();await v49Recall('C-TEST-208');return true;});console.log('recall',stored,JSON.stringify(await snap()));assert.equal(stored,true);assert.ok((await snap()).offers.some(([name,price])=>name==='Tire & Wheel'&&price===475));assert.equal((await snap()).selected,0);
 }
 await c.close();
}}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
