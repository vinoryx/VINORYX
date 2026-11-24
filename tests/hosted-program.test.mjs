import { nativeScreenshotFixture } from './helpers/darwin-screenshot-fixture.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync, readdirSync } from 'node:fs';
import { randomBytes, webcrypto } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { DatabaseSync } from 'node:sqlite';
import { runInContext, createContext, Script } from 'node:vm';
import { composeHostedProgram, createHostedProgramLoader, hostedRelease, installDealerDirectorySource, installUsedCoverageMountHook } from '../lib/hosted-program.mjs';
import { accountNamespace, personalizedProgram } from '../lib/program.mjs';
import { portal } from '../lib/membership.mjs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const accountStorage = read('../lib/account-storage.js');
const storeDirectory = read('../lib/store-directory.js');
const queueManager = read('../lib/queue-manager.js');
const queueEmbedded = read('../lib/queue-embedded.js');
const managerTabs = read('../lib/manager-tabs.js');
const protectionDefaults = read('../lib/protection-defaults.js');
const productKnowledge = read('../lib/product-knowledge.js');
const maintenancePresentation = read('../lib/maintenance-presentation.js');
const protectionTaxRules = read('../lib/protection-tax-rules.js');
const protectionTax = read('../lib/protection-tax.js');
const vehicleWorkflow = read('../lib/vehicle-workflow.js');
const vinCapture = read('../lib/vin-capture.js');
const customerPersonalization = read('../lib/customer-personalization.js');
const group1Logo = read('../lib/group1-logo.js');
const dealershipBranding = read('../lib/dealership-branding.js');
const dealershipWorkflow = read('../lib/dealership-workflow.js');
const usedCoverage = read('../lib/used-coverage.js');
const vehiclePhoto = read('../lib/vehicle-photo.js');
const vehiclePhotoLibrary = read('../lib/vehicle-photo-library.js');
const vehiclePhotoResolver = read('../lib/vehicle-photo-resolver.js');
const vehiclePhotoBlend = read('../lib/vehicle-photo-blend.js');
const openingCover = read('../lib/opening-cover.js');
const presentationHeader = read('../lib/presentation-header.js');
const customerTheme = read('../lib/customer-theme.js');
const customerWindow = read('../lib/customer-window.js');
const controllerMain = read('../lib/controller-main.js');
const managerLayout = read('../lib/manager-layout.js');
const initialRead = 'let table=v59FindTable(lines,canvas.width,canvas.height),read=v58ExtractDeal(ocr,words,lines,table);';
const earlyVINRecovery = 'if(globalThis.VXVINCapture?.recoverRead)read=await VXVINCapture.recoverRead(worker,canvas,lines,read);';
const fullReaderFixture = 'async function fullReaderFixture(worker,canvas,ocr,words,lines){' + initialRead +
 'const missing=["vin","customer","term","apr","amountFinanced","darwinDealNumber"].filter(k=>v59Missing(read.facts?.[k]));' +
 'if(!table||missing.length>=4)await worker.recognize(canvas);return read;}';
const dealerCommitAnchor = 'const captured = captures.get(token);';
const dealerFixture = '<script id="vxDealerIdentityIntegration">function bundledDirectory() {return {stores:[],regions:{}};} function commitFixture(token){' + dealerCommitAnchor + 'return captured;} globalThis.nativeDirectoryAtBoot=bundledDirectory();globalThis.dealerLiteral="$& $1";</script>';
const saleFixture = '<script id="vxSaleDesignationIntegration">(function(){function mount(){globalThis.nativeSaleMounts=(globalThis.nativeSaleMounts||0)+1;if(globalThis.earlySaleReturn)return "early";globalThis.saleLiteral="$& $1";\n}\nconst render=v38RenderManager;v38RenderManager=function(){const result=render.apply(this,arguments);mount();return result;};globalThis.VXSaleDesignation={mount};})();</script>';
const darwinTotalsFixture = String.raw`const fixtureFinanceFields=[['payment',/current\s+payment|payment/i]];function fixtureFooter(table){return table.total.words.filter(w=>w.x>table.nameRight);}`;
const source = '<!doctype html><html><head><meta name="vinoryx-build" content="R5.10.9 / 2026-11-18"></head><body><main>Shared application</main>' +
 '<script id="firstShared">globalThis.one=true;const popupMarkup="</body></html>";function originalOpen(){v38Manager=window.open(\'\',\'Group1VFIManagerV38\',\'width=1080,height=850,resizable=yes,scrollbars=yes\');}</script>'+dealerFixture+'</body></html>' +
 '<script id="lastShared">globalThis.two="__VINORYX_ACCOUNT_NAMESPACE__";function hasDealFixture(){const realProduct=(v34Deal.products||[]).some(p=>!(p.vxOneCarePlaceholder===true&& !p.price));return realProduct;}' + darwinTotalsFixture + nativeScreenshotFixture + fullReaderFixture + '</script>' + saleFixture;
const options = {accountStorage, storeDirectory, queueManager, queueEmbedded, managerTabs, protectionDefaults, productKnowledge, maintenancePresentation, protectionTaxRules, protectionTax, vehicleWorkflow, vinCapture, customerPersonalization, group1Logo, dealershipBranding, dealershipWorkflow, usedCoverage, vehiclePhoto, vehiclePhotoLibrary, vehiclePhotoResolver, vehiclePhotoBlend, openingCover, presentationHeader, customerTheme, customerWindow, controllerMain, managerLayout};
const sharedAdditions = ['vxManagerTabsIntegration','vxProtectionDefaultsIntegration','vxProductKnowledgeIntegration','vxMaintenancePresentationIntegration','vxProtectionTaxRules','vxProtectionTaxIntegration','vxVehicleWorkflowIntegration','vxVinCaptureIntegration','vxCustomerPersonalizationIntegration','vxGroup1LogoIntegration','vxDealershipBrandingIntegration','vxDealershipWorkflowIntegration','vxUsedCoverageIntegration','vxVehiclePhotoIntegration','vxVehiclePhotoLibraryIntegration','vxBundledVehicleMedia','vxVehiclePhotoResolverIntegration','vxVehiclePhotoBlendIntegration','vxOpeningCoverIntegration','vxPresentationHeaderIntegration','vxCustomerThemeIntegration'];
const controllerAdditions = ['vxCustomerWindowIntegration','vxControllerMainIntegration','vxManagerLayoutIntegration','vxManagerWorkflow'];
const releaseIntegrations = [
 ['storeDirectory','store-directory','vxHostedStoreDirectory'],
 ['productKnowledge','product-knowledge','vxProductKnowledgeIntegration'],
 ['vinCapture','vin-capture','vxVinCaptureIntegration'],
 ['customerPersonalization','customer-personalization','vxCustomerPersonalizationIntegration'],
 ['maintenancePresentation','maintenance-presentation','vxMaintenancePresentationIntegration'],
 ['group1Logo','group1-logo','vxGroup1LogoIntegration'],
 ['dealershipBranding','dealership-branding','vxDealershipBrandingIntegration'],
 ['managerLayout','manager-layout','vxManagerLayoutIntegration'],
 ['dealershipWorkflow','dealership-workflow','vxDealershipWorkflowIntegration'],
 ['usedCoverage','used-coverage','vxUsedCoverageIntegration'],
 ['vehiclePhoto','vehicle-photo','vxVehiclePhotoIntegration'],
 ['vehiclePhotoLibrary','vehicle-photo-library','vxVehiclePhotoLibraryIntegration'],
 ['vehiclePhotoResolver','vehicle-photo-resolver','vxVehiclePhotoResolverIntegration'],
 ['vehiclePhotoBlend','vehicle-photo-blend','vxVehiclePhotoBlendIntegration'],
 ['openingCover','opening-cover','vxOpeningCoverIntegration'],
 ['presentationHeader','presentation-header','vxPresentationHeaderIntegration'],
 ['customerTheme','customer-theme','vxCustomerThemeIntegration'],
];

function scriptIds(html) {return [...html.matchAll(/<script\b[^>]*\bid="([^"]+)"/g)].map(m=>m[1]);}
const owner = {id:'hosted-owner-synthetic', email:'owner@example.test'};
const member = {id:'hosted-member-synthetic', email:'member@example.test'};
const stranger = {id:'hosted-stranger-synthetic', email:'stranger@example.test'};
function request(user, method='GET', path='/app') {
 const headers=new Headers();
 if(user){headers.set('oai-authenticated-user-id',user.id);headers.set('oai-authenticated-user-email',user.email);}
 return new Request('https://vinoryx.example.test'+path,{method,headers});
}
class D1 {
 constructor(){this.raw=new DatabaseSync(':memory:');for(const file of readdirSync(new URL('../drizzle/',import.meta.url)).filter(name=>/^\d+.*\.sql$/.test(name)).sort())this.raw.exec(read('../drizzle/'+file));}
 withSession(){return this;}
 prepare(sql){const db=this.raw;return {args:[],bind(...args){this.args=args;return this;},async first(){return db.prepare(sql).get(...this.args)||null;},async all(){return {results:db.prepare(sql).all(...this.args)};},runSync(){const result=db.prepare(sql).run(...this.args);return {success:true,meta:{changes:Number(result.changes)}};},async run(){return this.runSync();}};}
 async batch(statements){this.raw.exec('BEGIN IMMEDIATE');try{const results=statements.map(statement=>statement.runSync());this.raw.exec('COMMIT');return results;}catch(error){this.raw.exec('ROLLBACK');throw error;}}
 close(){this.raw.close();}
 grant(user,status='approved'){this.raw.prepare('INSERT INTO memberships(user_id,email,status,requested_at,updated_at) VALUES(?,?,?,?,?)').run(user.id,user.email,status,1,1);}
}
async function seal(plaintext){
 const bytes=randomBytes(32),iv=randomBytes(12),key=await webcrypto.subtle.importKey('raw',bytes,'AES-GCM',false,['encrypt']);
 const encrypted=await webcrypto.subtle.encrypt({name:'AES-GCM',iv},key,gzipSync(plaintext));
 return {secret:bytes.toString('base64'),sealed:Buffer.concat([iv,Buffer.from(encrypted)]).toString('base64')};
}
const fixture=await seal(source);
const loader=createHostedProgramLoader({...fixture,...options});
const environment=db=>({DB:db,OWNER_EMAIL:owner.email});

test('draft Manager wiring replaces only the protected workspace and attaches the Queue adapter to both authenticated roles',()=>{
 const legacyWorkspace='<script id="vxManagerWorkspaceIntegration">globalThis.legacyWorkspace=true;</script>';
 const template=source+legacyWorkspace;
 const managerWorkspace=read('../lib/manager-workspace.js'),workspaceTheme=read('../lib/workspace-theme.js'),queueCompactBridge=read('../lib/queue-compact-bridge.js');
 for(const owner of [false,true]){
  const baseline=composeHostedProgram(template,{...options,owner});
  const html=composeHostedProgram(template,{...options,owner,managerWorkspace,workspaceTheme,queueCompactBridge});
  assert.equal((html.match(/id="vxManagerWorkspaceIntegration"/g)||[]).length,1);
  assert.ok(html.includes(managerWorkspace));assert.doesNotMatch(html,/globalThis\.legacyWorkspace=true/);
  assert.ok(html.includes(workspaceTheme));assert.ok(html.includes(queueCompactBridge));
  for(const match of baseline.matchAll(/<script\b[^>]*\bid="([^"]+)"[^>]*>[\s\S]*?<\/script\s*>/g)){
   if(match[1]!=='vxManagerWorkspaceIntegration')assert.ok(html.includes(match[0]),match[1]+' keeps its exact existing source');
  }
  for(const module of ['vxMusicToolbarIntegration','vxProductAvailabilityIntegration'])assert.ok(!scriptIds(html).includes(module));
  assert.equal(hostedRelease,'R5.10.30-rc.10');
 }
 assert.throws(()=>composeHostedProgram(source,{...options,managerWorkspace}),/Expected one protected Manager workspace/);
 assert.throws(()=>composeHostedProgram(template+legacyWorkspace,{...options,managerWorkspace}),/Expected one protected Manager workspace/);
});

test('both protected roles render the reference menu over their native product sets',()=>{
 const route=read('../app/[[...page]]/route.ts');
 assert.doesNotMatch(route,/customerLanes/);
 for(const owner of [false,true]){
  const html=composeHostedProgram(source,{...options,owner,productAvailability:read('../lib/product-availability.js')});
  assert.ok(html.includes(customerTheme));
  const order=scriptIds(html).filter(id=>['vxCustomerThemeIntegration','vxProductAvailabilityIntegration','vxCustomerLanesIntegration','vxCustomerWindowIntegration'].includes(id));
  assert.deepEqual(order,['vxCustomerThemeIntegration','vxProductAvailabilityIntegration','vxCustomerWindowIntegration']);
  assert.throws(()=>composeHostedProgram(source+'<script id="vxCustomerLanesIntegration"></script>',{...options,owner}),/unexpected integration/);
 }
});

test('owner additions follow every shared module and precede the final real document close',()=>{
 const html=composeHostedProgram(source,{...options,owner:true});
 assert.deepEqual(scriptIds(html),['vxWorkspaceRole','vxHostedAccountStorage','vxHostedStoreDirectory','firstShared','vxDealerIdentityIntegration','lastShared','vxSaleDesignationIntegration',...sharedAdditions,'vxQueueEmbeddedIntegration','vxQueueAlertIntegration','vxOwnerWorkspaceReady',...controllerAdditions]);
 assert.ok(html.endsWith('</body>\n</html>\n'));
 assert.doesNotMatch(html, /id="vxManagerAudioIntegration"|id="vxManagerAudioMixer"/);
 assert.match(html,/const popupMarkup="<\/body><\/html>"/);
 assert.equal((html.match(/id="vxQueueEmbeddedIntegration"/g)||[]).length,1);
});
test('member composition retains the live Queue and account adapter without owner tools',()=>{
 const html=composeHostedProgram(source,{...options,owner:false});
 assert.deepEqual(scriptIds(html),['vxWorkspaceRole','vxHostedAccountStorage','vxHostedStoreDirectory','firstShared','vxDealerIdentityIntegration','lastShared','vxSaleDesignationIntegration',...sharedAdditions,'vxQueueEmbeddedIntegration','vxQueueAlertIntegration',...controllerAdditions]);
 assert.doesNotMatch(html,/id="vxOwnerWorkspaceReady"/); assert.match(html,/globalThis.VXWorkspaceRole="member"/);
});
test('the complete staff-free store directory is available to native identity at startup for both roles',()=>{
 for(const owner of [false,true]){
  const html=composeHostedProgram(source,{...options,owner}),context=createContext({});
  for(const id of ['vxHostedStoreDirectory','vxDealerIdentityIntegration']){
   const code=html.match(new RegExp('<script id="'+id+'">([\\s\\S]*?)<\\/script>'))?.[1];
   assert.ok(code,id);runInContext(code,context);
  }
  const directory=JSON.parse(JSON.stringify(context.nativeDirectoryAtBoot));
  assert.equal(directory.stores.length,context.VXStoreDirectory.count);
  assert.ok(directory.stores.length>=145);
  assert.equal(directory.stores.find(x=>x.id==='125').name,'Group 1 Chevrolet Spring');
  assert.equal(context.VXStoreDirectory.rows.find(x=>x.id==='125').name,'Sterling McCall Chevrolet','the native display name does not rewrite the supplied ledger');
  assert.equal(directory.regions['125'].value,'McCall');
  assert.equal(directory.stores.find(x=>x.id==='327').name,'Ira Ford Auburn');
  assert.equal(directory.regions['327'].value,'North East');
  assert.equal(directory.regions['263'].conflict,false);
  assert.equal(directory.regions['263'].value,'Southeast');
  for(const id of ['202','209','403']) assert.equal(directory.regions[id].value,'');
  assert.equal(directory.regions['607'].value,'North Texas');
  assert.ok(directory.stores.every(x=>Object.keys(x).sort().join(',')==='id,name'));
  assert.equal(context.dealerLiteral,'$& $1','native dollar tokens remain literal through source patching');
 }
});
test('directory startup hook refuses missing, duplicated or previously modified native anchors',()=>{
 assert.throws(()=>installDealerDirectorySource(source.replace(dealerFixture,'')),/Expected one protected dealership identity module/);
 assert.throws(()=>installDealerDirectorySource(source+dealerFixture),/Expected one protected dealership identity module/);
 assert.throws(()=>installDealerDirectorySource(source.replace('function bundledDirectory() {','function renamedDirectory() {')),/Expected one protected dealership directory reader/);
 assert.throws(()=>installDealerDirectorySource(source.replace(dealerCommitAnchor,'')),/Expected one protected dealership capture commit/);
 assert.throws(()=>installDealerDirectorySource(source.replace(dealerCommitAnchor,dealerCommitAnchor+dealerCommitAnchor)),/Expected one protected dealership capture commit/);
 assert.throws(()=>installDealerDirectorySource(source.replace(dealerCommitAnchor,'// vxHostedManualStoreCommit\n'+dealerCommitAnchor)),/Expected one protected dealership capture commit/);
 assert.throws(()=>installDealerDirectorySource(installDealerDirectorySource(source)),/Expected one protected dealership directory reader/);
});
test('sale mount completion reconciles captured callbacks and early returns without recursion or changing their result',()=>{
 for(const owner of [false,true]){
  const html=composeHostedProgram(source,{...options,owner});
  const script=html.match(/<script id="vxSaleDesignationIntegration">([\s\S]*?)<\/script>/)[1];
  const context=createContext({v38RenderManager:value=>'native:'+value});runInContext(script,context);
  const captured=context.v38RenderManager;let reconciles=0;
  context.VXUsedCoverage={mount(){reconciles++;if(context.recursiveSaleMount)context.VXSaleDesignation.mount();}};
  assert.equal(captured('later'),'native:later');assert.equal(reconciles,1);assert.equal(context.saleLiteral,'$& $1');
  context.earlySaleReturn=true;assert.equal(context.VXSaleDesignation.mount(),'early');assert.equal(reconciles,2);
  context.recursiveSaleMount=true;assert.equal(captured('recursive'),'native:recursive');assert.equal(reconciles,3,'completion hook cannot recurse');
  assert.equal(context.nativeSaleMounts,4,'native mount actions remain active');
 }
});
test('sale mount hook refuses missing, duplicate, changed and already patched native modules',()=>{
 assert.throws(()=>installUsedCoverageMountHook(source.replace(saleFixture,'')),/Expected one protected sale designation module/);
 assert.throws(()=>installUsedCoverageMountHook(source+saleFixture),/Expected one protected sale designation module/);
 assert.throws(()=>installUsedCoverageMountHook(source.replace('function mount(){','function renamedMount(){')),/Expected one protected sale designation mount/);
 assert.throws(()=>installUsedCoverageMountHook(source.replace('\n}\nconst render=v38RenderManager;','\n}\nconst render=renamedRender;')),/Expected one protected sale designation mount/);
 assert.throws(()=>installUsedCoverageMountHook(installUsedCoverageMountHook(source)),/Expected one protected sale designation mount/);
});
test('release modules are required and their exact sources reach both hosted roles',()=>{
 for(const owner of [false,true]){
  const html=composeHostedProgram(source,{...options,owner});
  for(const [key,,id] of releaseIntegrations){
   assert.equal(html.match(new RegExp('<script id="'+id+'">\\n([\\s\\S]*?)\\n<\\/script>'))?.[1],options[key],id);
   assert.throws(()=>composeHostedProgram(source,{...options,owner,[key]:undefined}),/Invalid hosted program integration/,key);
  }
 }
});
test('high resolution, tall and reduced-size screenshot imports use bounded canvases and the correct reader', () => {
 const html=composeHostedProgram(source,{...options,owner:false});
 const script=html.match(/<script id="lastShared">([\s\S]*?)<\/script>/)[1];
 const context=createContext({v34ReadFullScreenshot:()=>'deal'});
 runInContext(script,context);
 const img=(width,height,size)=>context.legacyImage({size},{width,height});
 const fullHD=img(1920,1080,500000);
 assert.equal(Math.round(1920*fullHD),3800);
 const wide=img(3440,1440,3440*1440*3+4096);
 assert.equal(Math.round(3440*wide),3800);
 const tall=img(900,5600,4000000);
 assert.ok(Math.round(5600*tall)<=4096);
 assert.ok(900*5600*tall*tall<=8*1024*1024);
 assert.throws(()=>img(10000,10000,1000000),/megapixels/);
 assert.throws(()=>img(3440,1440,49*1024*1024),/48 MiB/);
 for(const [width,height] of [[1920,1080],[3440,1140],[3440,1440],[683,384]]){
  assert.equal(context.dispatchFixture({width,height},{}),'deal');
 }
 assert.equal(context.dispatchFixture({width:960,height:120},{}),undefined);
});

test('a screenshot ending inside the monthly column keeps complete sell cells and excludes torn currency tokens',()=>{
 const html=composeHostedProgram(source,{...options,owner:false});
 const script=html.match(/<script id="lastShared">([\s\S]*?)<\/script>/)[1];
 const context=createContext({v59Finite:Number,v34Num:text=>Number(text.replace(/[$,]/g,''))});
 runInContext(script,context);
 for(const [printed,expected] of [
  ['$927.61 $31.',[927.61]], ['$1,500.00 $50.1',[1500]], ['$2,427.61 $81,',[2427.61]],
  ['$0 $125 $ 1,250.00 8.10',[0,125,1250,8.1]], ['$1,2',[]],
 ]) assert.deepEqual(Array.from(context.tokenFixture(printed)),expected);
 const clipped={text:'Mon',x0:3559,x1:3687};
 const bounds=()=>({priceRight:3690,monthLeft:3500,monthlyHeadingLeft:3520});
 const actual=context.tableFixture([clipped],3690,48,{price:{}},new Map([['price',{x1:3195}]]),bounds());
 assert.ok(actual.priceRight>3200&&actual.priceRight<3559);
 assert.equal(actual.monthLeft,null);
 const intact=context.tableFixture([{...clipped,text:'Monthly'}],3900,48,{price:{},month:{left:3550,right:3900}},
  new Map([['price',{x1:3195}]]),bounds());
 assert.equal(intact.monthLeft,3550);
});

test('an empty sparse OCR pass uses block layout once and restores sparse mode on failure',async()=>{
 const html=composeHostedProgram(source,{...options,owner:true});
 const script=html.match(/<script id="lastShared">([\s\S]*?)<\/script>/)[1];
 const modes=[],messages=[];
 const context=createContext({v34Status:text=>messages.push(text),v58OcrWords:text=>text,v58GroupLines:words=>words});
 runInContext(script,context);
 for(const scenario of ['readable','blank','error']){
  const worker={async recognize(){if(scenario==='error')throw new Error('OCR failed');return scenario==='blank'?[]:['Deal'];},
   async setParameters(params){modes.push(params.tessedit_pageseg_mode);}};
  const result=context.emptyFixture(worker,{},null,[],[],[1,2,3,4],null);
  if(scenario==='readable')await result;
  else await assert.rejects(result,scenario==='blank'?/No readable deal text/:/OCR failed/);
  assert.deepEqual(modes.splice(0),['6','11']);
  assert.deepEqual(messages.splice(0),['Checking the screenshot for tightly spaced text…']);
 }
});

test('early VIN recovery awaits the bounded read before the unchanged full-image retry decision',async()=>{
 for(const owner of [false,true]){
  const html=composeHostedProgram(source,{...options,owner});
  const script=html.match(/<script id="lastShared">([\s\S]*?)<\/script>/)[1];
  assert.equal(html.split(earlyVINRecovery).length,2);
  for(const scenario of ['recovered','unresolved','unavailable','missing-table']){
   let fullPasses=0,recoveries=0;
   const initial={facts:{customer:'Synthetic Buyer',darwinDealNumber:'SYNTHETIC'},fields:{}};
   const worker={async recognize(){fullPasses++;}},canvas={width:100,height:100},ocr={},words=[],lines=[];
   const context=createContext({worker,canvas,ocr,words,lines,
    v59FindTable:()=>scenario==='missing-table'?null:{},v58ExtractDeal:()=>initial,
    v59Missing:value=>value===null||value===undefined||value==='',
    VXVINCapture:scenario==='unavailable'?undefined:{async recoverRead(w,c,l,read){
     recoveries++;assert.equal(w,worker);assert.equal(c,canvas);assert.equal(l,lines);assert.equal(read,initial);
     await Promise.resolve();
     return scenario==='unresolved'?read:{...read,facts:{...read.facts,vin:'1HGCM82633A004352'}};
    }},
   });
   runInContext(script,context);
   const result=await runInContext('fullReaderFixture(worker,canvas,ocr,words,lines)',context);
   assert.equal(recoveries,scenario==='unavailable'?0:1,scenario);
   assert.equal(fullPasses,scenario==='recovered'?0:1,scenario);
   assert.equal(result.facts.vin,['recovered','missing-table'].includes(scenario)?'1HGCM82633A004352':undefined,scenario);
  }
 }
});
test('early VIN recovery refuses missing or duplicated native anchors and preinstalled hooks',()=>{
 assert.throws(()=>composeHostedProgram(source.replace(initialRead,''),{...options,owner:false}),/Expected one protected full-screen reader/);
 assert.throws(()=>composeHostedProgram(source.replace(initialRead,initialRead+initialRead),{...options,owner:false}),/Expected one protected full-screen reader/);
 assert.throws(()=>composeHostedProgram(source.replace(initialRead,initialRead+earlyVINRecovery),{...options,owner:false}),/unexpected VIN recovery hook/);
});
test('owner hub entry appears after Manager open and redraw without changing those actions',()=>{
 const html=composeHostedProgram(source,{...options,owner:true});
 const script=html.match(/<script id="vxOwnerWorkspaceReady">([\s\S]*?)<\/script>/)[1];
 const calls=[],link={textContent:'Manage invitations',setAttribute(name,value){this[name]=value;}};
 const manager={closed:false,document:{getElementById:id=>id==='vxWorkspaceInvitations'?link:null}};
 const context=createContext({
  v38Manager:null,
  v38OpenManager(value){calls.push(['open',this,value]);context.v38Manager=manager;return 'manager-open-result';},
  v38RenderManager(value){calls.push(['render',this,value]);link.textContent='Manage invitations';return 'manager-render-result';},
  VXManagerWorkspace:{mount(){calls.push(['workspace']);}},
  VXQueueAlertIntegration:{mount(){calls.push(['queue']);}},
 });
 runInContext(script,context);
 assert.deepEqual(calls.map(x=>x[0]),['workspace','queue']);
 context.receiver={name:'caller'};
 assert.equal(runInContext('v38OpenManager.call(receiver,42)',context),'manager-open-result');
 assert.equal(link.textContent,'Admin hub');assert.equal(link['aria-label'],'Open VINORYX admin hub');
 assert.equal(calls[2][1],context.receiver);assert.equal(calls[2][2],42);
 assert.equal(runInContext('v38RenderManager.call(receiver,43)',context),'manager-render-result');
 assert.equal(link.textContent,'Admin hub');assert.equal(calls[3][1],context.receiver);assert.equal(calls[3][2],43);
 manager.closed=true;assert.doesNotThrow(()=>runInContext('v38RenderManager()',context));
});
test('protected member base rejects duplicate integrations, rejected redesign, and wrong release before serving',()=>{
 for(const id of ['vxHostedAccountStorage','vxHostedStoreDirectory','vxQueueAlertIntegration','vxQueueEmbeddedIntegration','vxOwnerWorkspaceReady','vxWorkspacePolishIntegration','vxDealRecallIntegration',...sharedAdditions,'vxQueueEmbeddedIntegration','vxQueueAlertIntegration',...controllerAdditions]){
  assert.throws(()=>composeHostedProgram(source+'<script id="'+id+'">window.bad=true;</script>',{...options,owner:false}),/unexpected integration/);
 }
 assert.throws(()=>composeHostedProgram(source.replace('R5.10.9','R5.10.5'),{...options,owner:true}),/Unexpected protected program release/);
 assert.throws(()=>composeHostedProgram(source,{...options,owner:true,queueManager:'</script><script>alert(1)'}),/Invalid hosted program integration/);
});
test('portal denies anonymous, unapproved and revoked access without calling the decrypt loader',async()=>{
 const db=new D1();let called=0;const denyDecrypt=async()=>{called++;throw new Error('Must not decrypt');};denyDecrypt.available=()=>true;
 try {
  assert.equal((await portal(request(null),environment(db),denyDecrypt,'')).status,401);
  assert.equal((await portal(request(stranger),environment(db),denyDecrypt,'')).status,403);
  db.grant(member,'revoked');assert.equal((await portal(request(member),environment(db),denyDecrypt,'')).status,403);
  assert.equal(called,0);
 }finally{db.close();}
});
test('actual encrypted loader and portal produce role-correct, account-personalized responses',async()=>{
 const db=new D1();db.grant(member);
 try{
  const memberResponse=await portal(request(member),environment(db),loader,'');
  assert.equal(memberResponse.status,200);assert.match(memberResponse.headers.get('Cache-Control'),/no-store/);
  const memberHtml=await memberResponse.text();assert.match(memberHtml,new RegExp(await accountNamespace(member.id)));assert.doesNotMatch(memberHtml,/__VINORYX_ACCOUNT_NAMESPACE__|id="vxOwnerWorkspaceReady"/);assert.match(memberHtml,/id="vxQueueEmbeddedIntegration"/);
  const ownerResponse=await portal(request(owner),environment(db),loader,'');assert.equal(ownerResponse.status,200);
  const ownerHtml=await ownerResponse.text();assert.match(ownerHtml,/id="vxQueueEmbeddedIntegration"/);assert.match(ownerHtml,new RegExp(await accountNamespace(owner.id)));assert.doesNotMatch(ownerHtml,new RegExp(await accountNamespace(member.id)));
  assert.equal((await portal(request(member,'HEAD'),environment(db),loader,'')).status,204);
  assert.equal((await portal(request(member,'GET','/admin'),environment(db),loader,'')).status,403);
 }finally{db.close();}
});
test('missing release key fails closed and does not fall back to old key or source',async()=>{
 const db=new D1();db.grant(member);
 const missing=createHostedProgramLoader({...options,sealed:fixture.sealed});
 try{assert.equal(missing.available(),false);assert.equal((await portal(request(member),{...environment(db),PROGRAM_KEY:fixture.secret},missing,'')).status,503);}finally{db.close();}
});
function storageContext(namespace,map){
 const native={getItem:k=>map.has(k)?map.get(k):null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k),clear:()=>map.clear(),key:i=>[...map.keys()][i]??null,get length(){return map.size;}};
 const context=createContext({localStorage:native});
 runInContext(accountStorage.replaceAll('__VINORYX_ACCOUNT_NAMESPACE__',namespace),context);
 return context;
}
test('account adapter preserves existing scoped saves and isolates import, reload and clear',async()=>{
 const a=await accountNamespace(member.id),b=await accountNamespace(stranger.id),key='GROUP1_VFI_SAVED_DEALS_V50_1';
 const map=new Map([[key,'UNSCOPED_LEGACY_DATA'],['vinoryx.member.'+a+'.'+key,'ALICE_EXISTING'],['vinoryx.followups.v1:'+a,'FOLLOWUPS_EXISTING']]);
 const ca=storageContext(a,map),cb=storageContext(b,map);
 assert.equal(runInContext('localStorage.getItem("'+key+'")',ca),'ALICE_EXISTING');assert.equal(runInContext('localStorage.getItem("'+key+'")',cb),null);
 runInContext('localStorage.setItem("'+key+'", "BOB_IMPORTED")',cb);
 assert.equal(runInContext('localStorage.getItem("'+key+'")',storageContext(b,map)),'BOB_IMPORTED');
 assert.equal(runInContext('localStorage.getItem("'+key+'")',ca),'ALICE_EXISTING');
 runInContext('localStorage.clear()',ca);
 assert.equal(map.get('vinoryx.member.'+b+'.'+key),'BOB_IMPORTED');assert.equal(map.get(key),'UNSCOPED_LEGACY_DATA');assert.equal(map.get('vinoryx.followups.v1:'+a),'FOLLOWUPS_EXISTING');
 assert.equal(runInContext('globalThis.localStorage.getItem("vinoryx.followups.v1:'+a+'")',ca),'FOLLOWUPS_EXISTING');
});
test('account adapter refuses unresolved identities and propagates write failures',()=>{
 const unresolved=storageContext('__VINORYX_ACCOUNT_NAMESPACE__',new Map());assert.throws(()=>runInContext('localStorage.getItem("x")',unresolved),/Sign in again/);
 const bad=createContext({localStorage:{setItem(){throw new Error('quota');},getItem(){throw new Error('blocked');}}});runInContext(accountStorage.replaceAll('__VINORYX_ACCOUNT_NAMESPACE__','a'.repeat(64)),bad);
 assert.throws(()=>runInContext('localStorage.setItem("x","y")',bad),/quota/);
 assert.throws(()=>runInContext('localStorage.getItem("x")',bad),/blocked/);
});
test('production route binds the sealed asset and secret through the shared authorization portal',()=>{
 const route=read('../app/[[...page]]/route.ts');
 assert.match(route,/protected\/program-r5109\.sealed\?raw/);assert.match(route,/bindings\.PROGRAM_R5109_KEY/);
 assert.doesNotMatch(route,/enhanceReliability|workspacePolish|enhanceDealDetails|bindings\.PROGRAM_KEY\b|protected\/program\.sealed/);
 assert.doesNotMatch(route,/managerAudio|manager-audio/);
 assert.match(route,/portal\(request, bindings, getProgram, showcase\)/);
 for(const [key,file] of releaseIntegrations){
  assert.ok(route.includes('import '+key+' from "../../lib/'+file+'.js?raw";'),file);
  assert.match(route.match(/createHostedProgramLoader\(\{([\s\S]*?)\}\)/)?.[1]||'',new RegExp('\\b'+key+'\\b'),key);
 }
 assert.equal(hostedRelease,'R5.10.30-rc.10');
 for(const script of [managerTabs,customerWindow,controllerMain])assert.ok(script.includes("const release = '"+hostedRelease+"';"));
 assert.match(read('../lib/console.mjs'),/Download R5\.10\.9/);
});

if(process.env.VINORYX_CURRENT_BUILD){
 test('final standalone composes without duplicated shared fixes or member-only storage escape',async()=>{
  const full=readFileSync(process.env.VINORYX_CURRENT_BUILD,'utf8');
  const memberBase=full.replace(/<script\b[^>]*\bid="(?:vxQueueAlertIntegration|vxQueueEmbeddedIntegration)"[^>]*>[\s\S]*?<\/script\s*>\s*/gi,'');
  const memberHtml=composeHostedProgram(memberBase,{...options,owner:false}),ownerHtml=composeHostedProgram(memberBase,{...options,owner:true});
  const shared=scriptIds(memberBase);
  for(const id of shared){assert.equal(scriptIds(memberHtml).filter(x=>x===id).length,1,id);assert.equal(scriptIds(ownerHtml).filter(x=>x===id).length,1,id);}
  const freshOwner=await (await personalizedProgram(ownerHtml,owner.id)).text();
  for(const m of freshOwner.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi))if(!/application\/json/.test(m[1]))new Script(m[2]);
  // Shared follow-ups use their own explicit namespace, and must retain their
  // already-scoped native key instead of being double-prefixed by the adapter.
  for(const m of memberBase.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)){
   if(/(?:window|globalThis)\.localStorage\s*\./.test(m[2]))assert.match(m[1],/vxManagerWorkspaceIntegration/,m[1]);
  }
 });
}

test('the employee roster is fetched through the private directory gate for every role',()=>{
 const withRoster = source + '<script id="vxContactPages">globalThis.VX_CONTACT_PAGES=[{name:"Synthetic Restricted Person"}];</script>';
 for (const owner of [false, true]) {
   const html = composeHostedProgram(withRoster,{...options,owner});
   assert.doesNotMatch(html,/Synthetic Restricted Person/);
   assert.match(html,/globalThis.VX_CONTACT_PAGES=\[\];/);
 }
});

test('Darwin payment labels and the selling-price footer retain their own values',()=>{
 const html=composeHostedProgram(source,{...options,owner:false});
 const shared=html.match(/<script id="lastShared">([\s\S]*?)<\/script>/)[1];
 const context=createContext({});runInContext(shared,context);
 const matches=runInContext("['Total Payment','Current Payment','Payment'].map(label=>fixtureFinanceFields[0][1].exec(label)[0])",context);
 assert.deepEqual(Array.from(matches),['Total Payment','Current Payment','Payment']);
 const table={priceLeft:2400,priceRight:2850,total:{words:[{x:440,text:'$701.93'},{x:2600,text:'$2,427.61'},{x:3250,text:'$81.21'}]}};
 context.table=table;
 assert.deepEqual(Array.from(runInContext('fixtureFooter(table).map(w=>w.text)',context)),['$2,427.61']);
 table.priceLeft=null;
 assert.equal(runInContext('fixtureFooter(table).length',context),0);
});

test('both authenticated roles compare the captured payment after the final product-selection and pricing hooks are installed',()=>{
 const capturedPayment=read('../lib/captured-payment.js'),productAvailability=read('../lib/product-availability.js');
 const route=read('../app/[[...page]]/route.ts');
 assert.ok(route.includes('import capturedPayment from "../../lib/captured-payment.js?raw";'));
 assert.match(route.match(/createHostedProgramLoader\(\{([\s\S]*?)\}\)/)?.[1]||'',/\bcapturedPayment\b/);
 for(const owner of [false,true]){
  const html=composeHostedProgram(source,{...options,owner,productAvailability,capturedPayment});
  const ids=scriptIds(html);
  assert.equal(ids.filter(id=>id==='vxCapturedPaymentIntegration').length,1);
  assert.ok(ids.indexOf('vxCapturedPaymentIntegration')>ids.indexOf('vxProductAvailabilityIntegration'));
  assert.ok(html.includes('<script id="vxCapturedPaymentIntegration">\n'+capturedPayment+'\n</script>'));
 }
});
