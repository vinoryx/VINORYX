import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {Document,Event} from './helpers/admin-dom.cjs';

const script=readFileSync(new URL('../public/iphone-app.js',import.meta.url),'utf8');
const css=readFileSync(new URL('../public/iphone-app.css',import.meta.url),'utf8');

function fixture({width=390,height=844,screenWidth=390,screenHeight=844,touch=true,standalone=false,manager=true,installGuide=false}={}) {
  const timers=[],observers=[];let renderCalls=0,focusCalls=0,openCalls=0,classWrites=0;
  class Observer {
    constructor(callback){this.callback=callback;observers.push(this);}
    observe(target,options){this.target=target;this.options=options;}
    disconnect(){this.target=null;}
  }
  function doc() {
    const d=new Document();d.documentElement=d;d.readyState='complete';
    const create=d.createElement.bind(d);
    d.createElement=tag=>{
      const n=create(tag);
      for(const key of ['name','content','href','rel','target'])Object.defineProperty(n,key,{get(){return this.getAttribute(key)||'';},set(value){this.setAttribute(key,String(value));},configurable:true});
      if(tag==='iframe') {
        const inner=doc();n.contentDocument=inner;n.contentWindow={document:inner,focus(){focusCalls++;},addEventListener(){}};inner.defaultView=n.contentWindow;
      }
      return n;
    };
    let classes='';
    Object.defineProperty(d,'className',{get:()=>classes,set(value){classes=String(value);classWrites++;for(const observer of observers)if(observer.target===d&&observer.options.attributes)observer.callback([{type:'attributes',attributeName:'class',target:d}]);}});
    return d;
  }
  const document=doc(),listeners=new Map();
  const host=document.createElement('main');host.id='vxControllerHost';document.body.append(host);
  let frame=null,managerDoc=null;
  function addManager() {
    frame=document.createElement('iframe');frame.id='vxControllerFrame';host.append(frame);managerDoc=frame.contentDocument;
    managerDoc.body.className='vx-private vx-deal-desk vx-manager-organized vx-product-lane';managerDoc.className='vx-meeting-fixed';
    managerDoc.body.innerHTML='<header><div id="vxManagerTopline"></div></header><main class="vx-commercial-layout"><input id="preservedField" value="Manual deal edit"></main>';
    managerDoc.getElementById('preservedField').value='Manual deal edit';return frame;
  }
  if(manager)addManager();
  const installed=document.createElement('p');installed.id='vxInstalledStatus';installed.hidden=true;document.body.append(installed);
  if (installGuide) {
    const button=document.createElement('button');
    button.id='vxPromptInstall';
    button.hidden=true;
    document.body.append(button);
  }
  const window={document,innerWidth:width,innerHeight:height,screen:{width:screenWidth,height:screenHeight},navigator:{maxTouchPoints:touch?5:0,standalone},
    matchMedia(query){return {matches:query.includes('max-width')?this.innerWidth<=760:query.includes('pointer')?touch:query.includes('display-mode')?standalone:false};},
    requestAnimationFrame(callback){timers.push(callback);return timers.length;},setTimeout(callback){timers.push(callback);return timers.length;},
    addEventListener(type,callback){if(!listeners.has(type))listeners.set(type,[]);listeners.get(type).push(callback);},
    open(){openCalls++;throw new Error('Phone layout must not open windows');},
  };
  document.defaultView=window;
  const context=vm.createContext({window,document,navigator:window.navigator,MutationObserver:Observer,console,v38RenderManager(){renderCalls++;},v38OpenManager(){renderCalls++;}});
  vm.runInContext(script,context);
  function flush(){let turns=0;while(timers.length){assert.ok(turns++<15,'phone mount must settle without an observer loop');for(const fn of timers.splice(0))fn();}}
  flush();
  return {api:context.VXIPhoneApp,context,document,window,host,frame:()=>frame,managerDoc:()=>managerDoc,flush,addManager,
    calls:()=>({renderCalls,focusCalls,openCalls,classWrites}),
    emit(type,event){for(const fn of listeners.get(type)||[])fn(event);},
    resize(w,h){window.innerWidth=w;window.innerHeight=h;for(const fn of listeners.get('resize')||[])fn();flush();},
  };
}

test('phone manager mounts touch stylesheet and install link, suspends fixed scrolling and leaves field values intact',()=>{
  const f=fixture(),doc=f.managerDoc();
  assert.ok(doc.classList.contains('vx-phone-active'));assert.ok(!doc.classList.contains('vx-meeting-fixed'));
  assert.equal(doc.getElementById('vxIPhoneManagerCss').href,'/iphone-app.css?v=20261120-iphone-1');
  assert.equal(doc.getElementById('vxIPhoneInstallLink').href,'/install');assert.equal(doc.getElementById('vxIPhoneInstallLink').target,'_top');
  assert.equal(doc.getElementById('preservedField').value,'Manual deal edit');
  const before=f.calls().classWrites;for(let i=0;i<20;i++)f.api.mount();f.flush();assert.equal(f.calls().classWrites,before,'idempotent mount makes no class writes');
});

test('late manager creation and native re-render restore mobile additions without replacing native fields',()=>{
  const f=fixture({manager:false});f.addManager();f.context.v38RenderManager();f.flush();
  const doc=f.managerDoc(),field=doc.getElementById('preservedField');assert.ok(doc.getElementById('vxIPhoneManagerCss'));
  doc.getElementById('vxIPhoneManagerCss').remove();doc.getElementById('vxIPhoneInstallLink').remove();f.context.v38RenderManager();f.flush();
  assert.equal(f.calls().renderCalls,2);assert.equal(doc.querySelectorAll('#vxIPhoneManagerCss').length,1);assert.equal(doc.querySelectorAll('#vxIPhoneInstallLink').length,1);assert.equal(doc.getElementById('preservedField'),field);
});

test('desktop keeps fixed layout and popup eligibility, narrow phone stays embedded after rotation',()=>{
  const desktop=fixture({width:1440,height:900,screenWidth:1920,screenHeight:1080,touch:false});
  assert.equal(desktop.api.shouldUseEmbeddedCustomer(),false);assert.ok(desktop.managerDoc().classList.contains('vx-meeting-fixed'));assert.ok(!desktop.managerDoc().classList.contains('vx-phone-active'));
  const phone=fixture();phone.resize(844,390);assert.equal(phone.api.shouldUseEmbeddedCustomer(),true);assert.ok(phone.managerDoc().classList.contains('vx-phone-active'));
  const tablet=fixture({width:1024,height:768,screenWidth:1024,screenHeight:768,touch:true});assert.equal(tablet.api.shouldUseEmbeddedCustomer(),false);assert.ok(tablet.managerDoc().classList.contains('vx-meeting-fixed'));
});

test('temporarily narrow desktop restores its prior fixed layout when widened',()=>{
  const f=fixture({width:600,height:900,screenWidth:1920,screenHeight:1080,touch:false});
  assert.ok(!f.managerDoc().classList.contains('vx-meeting-fixed'));assert.equal(f.api.shouldUseEmbeddedCustomer(),false);
  f.resize(1440,900);assert.ok(f.managerDoc().classList.contains('vx-meeting-fixed'));assert.ok(!f.managerDoc().classList.contains('vx-phone-active'));
});

test('embedded overlay owns visible controls, reuses one iframe and restores Manager on Back',()=>{
  const f=fixture(),actions=[];let handle;
  handle=f.api.openCustomerSurface({onNext:()=>actions.push('next'),onPrevious:()=>actions.push('previous'),onMenu:()=>actions.push('menu'),onBack:()=>handle.close()});f.flush();
  assert.ok(handle.window);assert.equal(handle.isOpen(),true);assert.equal(f.frame().hidden,true);assert.equal(f.frame().inert,true);
  for(const id of ['vxIPhonePresentationNext','vxIPhonePresentationPrevious','vxIPhonePresentationMenu'])f.document.getElementById(id).click();
  assert.deepEqual(actions,['next','previous','menu']);assert.equal(f.api.openCustomerSurface(),handle);assert.equal(f.document.querySelectorAll('#vxIPhoneCustomerFrame').length,1);
  f.document.getElementById('vxIPhonePresentationBack').click();assert.equal(handle.isOpen(),false);assert.equal(f.frame().hidden,false);assert.equal(f.frame().getAttribute('aria-hidden'),null);assert.equal(f.calls().openCalls,0);
  assert.equal(f.managerDoc().getElementById('preservedField').value,'Manual deal edit');
});

test('preparing a phone presentation leaves Manager usable until the current projection is ready',()=>{
  const f=fixture();const handle=f.api.openCustomerSurface({deferShow:true});f.flush();
  assert.equal(handle.isOpen(),true);assert.equal(f.document.getElementById('vxIPhonePresentation').hidden,true);assert.equal(f.frame().hidden,false);
  f.managerDoc().getElementById('preservedField').value='Edit while screenshot imports';
  handle.show();f.flush();assert.equal(f.document.getElementById('vxIPhonePresentation').hidden,false);assert.equal(f.frame().hidden,true);
  handle.close();assert.equal(f.frame().hidden,false);assert.equal(f.managerDoc().getElementById('preservedField').value,'Edit while screenshot imports');
});

test('install guide status detects standalone mode and phone styles include safe area and readable controls',()=>{
  const f=fixture({standalone:true});assert.equal(f.document.getElementById('vxInstalledStatus').hidden,false);
  assert.match(css,/safe-area-inset-bottom/);assert.match(css,/100dvh/);assert.match(css,/font-size: 16px !important/);assert.match(css,/min-height: 44px !important/);
  assert.match(css,/@media \(max-width: 760px\), \(max-height: 760px\) and \(pointer: coarse\)/);
});


test('native install prompt is offered by the browser, consumed once per gesture, and optional', async () => {
  const guide = fixture({manager:false, installGuide:true});
  const button = guide.document.getElementById('vxPromptInstall');
  const status = guide.document.getElementById('vxInstalledStatus');
  assert.equal(button.hidden, true);
  let prompts = 0, prevented = 0;
  const offer = {preventDefault(){ prevented++; }, async prompt(){ prompts++; }};
  guide.emit('beforeinstallprompt', offer);
  assert.equal(prevented, 1);
  assert.equal(button.hidden, false);
  assert.equal(prompts, 0);
  button.click();
  button.click();
  await Promise.resolve();
  assert.equal(prompts, 1);
  assert.equal(button.hidden, true);
  assert.equal(status.hidden, true, 'no success claim before browser confirmation');
  guide.emit('beforeinstallprompt', {preventDefault(){}, async prompt(){ throw Error('policy'); }});
  button.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.match(status.textContent, /instructions below/);
  guide.emit('appinstalled');
  assert.match(status.textContent, /VINORYX is installed/);
  assert.equal(status.hidden, false);
  fixture().emit('beforeinstallprompt', offer);
  fixture({standalone:true, installGuide:true}).emit('beforeinstallprompt', offer);
  assert.equal(prevented, 1, 'other pages and the standalone app leave browser install behavior alone');
});
