import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
import {Document,Event} from './helpers/admin-dom.cjs';

const source=readFileSync(new URL('../lib/manager-workspace.js',import.meta.url),'utf8');
const plain=value=>JSON.parse(JSON.stringify(value));
class CustomEvent extends Event{constructor(type,options={}){super(type,options);this.detail=options.detail;}}
function events(){const listeners=new Map();return {
  addEventListener(type,fn){if(!listeners.has(type))listeners.set(type,new Set());listeners.get(type).add(fn);},
  removeEventListener(type,fn){listeners.get(type)?.delete(fn);},
  dispatchEvent(event){for(const fn of listeners.get(event.type)||[])fn(event);return true;},
};}
function fixture({owner=true,queue=owner,hash=''}={}){
  const doc=new Document(),root=new Document(),messages=[],frames=[],clicks=[],jumps=[],writes=[],storage=new Map();
  const location={protocol:'https:',origin:'https://vinoryx.test',href:'https://vinoryx.test/app'+hash,hash};
  const make=doc.createElement.bind(doc);
  doc.createElement=tag=>{
    const node=make(tag);
    if(tag==='iframe'){
      let html='';node.sourceWrites=0;node.detachments=0;
      Object.defineProperty(node,'srcdoc',{get:()=>html,set:value=>{html=value;node.sourceWrites++;}});
      const remove=node.remove.bind(node);node.remove=()=>{if(node.isConnected)node.detachments++;remove();};
      node.contentWindow={session:{armed:false,source:'retained-source',crop:{x:50,y:60,w:200,h:100}},postMessage(data,origin){messages.push({data:plain(data),origin,frame:node});}};
      frames.push(node);
    }
    return node;
  };
  doc.body.className='vx-private vx-deal-desk vx-manager-organized';
  doc.body.dataset.vxTheme='dark';
  doc.body.innerHTML='<aside id="vxCameraSpace"><div class="vx-meeting-tile">External Zoom window</div></aside><header><div id="vxManagerTopline"><div id="vxDealDeskIdentity"><h1>Manager Controls</h1></div></div><div class="bar"><input id="v49DealNumber"><button id="vxChooseScreenshot">Choose file</button><button id="vxNewDeal">New deal</button><button id="vxPasteScreenshot">Paste screenshot</button><button id="v38ShowSlides">Launch presentation</button><button id="v38ShowMenu">Show menu</button><button id="vxOpenVfiHub">VFI Hub</button><button id="vxOpenDealCoach">F&I Deal Coach</button></div></header><div id="v46ManagerPayments"><input id="paymentDraft"></div><main class="vx-commercial-layout"><nav id="vxManagerSectionNav" aria-label="Jump to deal section"></nav><section id="v59MondayProducts"><input id="nativeProductPrice"></section><section id="vxCustomerControls"><input id="buyerDraft"></section></main>';
  const originals=doc.querySelectorAll('input,button');
  for(const node of originals)node.addEventListener('click',()=>clicks.push(node));
  doc.getElementById('buyerDraft').value='Unsaved buyer';doc.getElementById('nativeProductPrice').value='249';
  const win={...events(),document:doc,CustomEvent,Event,closed:false,setInterval(){return 1;},clearInterval(){},setTimeout(){return 1;},clearTimeout(){}};doc.defaultView=win;
  const state={form:{customer:'Alex Morgan',year:'2027',make:'Chevrolet',model:'Corvette',darwinDealNumber:'512',vin:'current-vin'}};
  const deal={products:[{id:'onecare',price:249}],facts:{...state.form}};
  const context=createContext({...events(),document:root,console,TextEncoder,URL,Blob,CustomEvent,Event,location,state,v34Deal:deal,v38Manager:win,
    localStorage:{getItem:key=>storage.get(key)||null,setItem(key,value){storage.set(key,value);writes.push(key);}},
    VXDealSession:{epoch:1},VXWorkspaceTheme:{get(){return doc.body.dataset.vxTheme;}},
    VXQueueCompactBridge:{mount(frame){return {setTheme(theme){messages.push({data:{type:'vinoryx-queue-theme',theme},origin:location.origin,frame});},setCompact(compact){messages.push({data:{type:'vinoryx-queue-compact',compact},origin:location.origin,frame});}};}},
    VXManagerLayout:{jump(document,id){assert.equal(document,doc);jumps.push(id);return !!doc.getElementById(id);}},
    v38RenderManager(){return 'native-render';},v38OpenManager(){return win;},
  });
  let payloadReads=0;const embedded={html(){payloadReads++;return '<!doctype html><body>Current Queue runtime</body>';}};
  context.VXWorkspaceRole = owner ? 'owner' : 'member';
  if(queue)context.VXQueueEmbedded=embedded;
  const before=plain({state,deal});runInContext(source,context);
  const api=context.VXManagerWorkspace;
  const send=(data,{origin=location.origin,source=frames[0]?.contentWindow}={})=>win.dispatchEvent({type:'message',data,origin,source});
  return {doc,context,api,win,location,messages,frames,clicks,jumps,writes,storage,state,deal,before,originals,embedded,
    get payloadReads(){return payloadReads;},get home(){return doc.getElementById('vxManagerHome');},get workspace(){return doc.getElementById('vxManagerWorkspace');},
    send,load(){frames[0].dispatchEvent(new Event('load'));},hash(value){location.hash=value;context.dispatchEvent(new Event('hashchange'));},
  };
}

test('Manager Home mounts one idle compact Queue in the work area and preserves the native controller and Zoom reservation',()=>{
  const f=fixture(),frame=f.frames[0];f.load();
  assert.equal(f.home.parentElement.tagName,'MAIN');
  assert.equal(f.workspace.parentElement,f.home);
  assert.equal(frame.closest('#vxManagerHome'),f.home);
  assert.equal(f.doc.getElementById('vxCameraSpace').parentElement,f.doc.body);
  assert.equal(f.doc.getElementById('vxCameraSpace').textContent,'External Zoom window');
  assert.equal(f.workspace.hidden,false);assert.equal(f.workspace.classList.contains('vx-minimized'),true);
  assert.equal(f.doc.getElementById('vxManagerHomeTitle').textContent,'Alex Morgan');
  assert.equal(f.doc.getElementById('vxGoToDealLabel').textContent,'Deal actions');
  assert.equal(f.doc.getElementById('vxGoToDeal').parentElement.id,'vxManagerSectionNav');
  assert.equal(f.home.querySelector('.vx-home-summary'),null);
  assert.equal(f.doc.getElementById('vxHomeDealContext').textContent,'2027 Chevrolet Corvette · Deal 512');
  assert.equal(f.doc.getElementById('vxManagerWorkspaceToolbar').parentElement.id,'vxHomeTools');
  assert.equal(f.frames.length,1);assert.equal(f.payloadReads,1);assert.equal(frame.sourceWrites,1);
  assert.equal(frame.contentWindow.session.armed,false);
  assert.deepEqual([...new Set(f.messages.map(x=>x.data.type))].sort(),['vinoryx-queue-compact','vinoryx-queue-theme']);
  assert.equal(f.clicks.length,0,'mounting Home never clicks capture, launch or deal actions');
  assert.deepEqual(plain({state:f.state,deal:f.deal}),f.before);
  for(const node of f.originals)assert.ok(node.isConnected,node.id+' remains mounted');
  assert.equal(f.doc.getElementById('buyerDraft').value,'Unsaved buyer');
});

test('Queue expand, compact, follow-ups, theme changes and native deal redraws preserve the same live iframe and source',()=>{
  const f=fixture(),frame=f.frames[0],session=frame.contentWindow.session;session.armed=true;
  f.api.openQueueWindow();assert.equal(f.home.classList.contains('vx-home-expanded'),true);
  assert.equal(f.workspace.classList.contains('vx-minimized'),false);
  f.doc.getElementById('vxWorkspaceClose').click();assert.equal(f.workspace.classList.contains('vx-minimized'),true);
  f.api.openQueue();f.doc.getElementById('vxWorkspaceFollowups').click();
  assert.equal(f.doc.getElementById('vxWorkspaceFollowupsPanel').hidden,false);
  assert.equal(f.doc.getElementById('vxWorkspaceQueuePanel').hidden,false,'live monitor remains visible above follow-ups');
  assert.equal(f.workspace.classList.contains('vx-followups-active'),true);
  f.doc.getElementById('vxFollowupTitle').value='Draft for previous deal';
  f.state.form={...f.state.form,customer:'Next Buyer',vin:'next-vin'};f.context.VXDealSession.epoch++;
  assert.equal(f.context.v38RenderManager(),'native-render');
  assert.equal(f.doc.getElementById('vxFollowupTitle').value,'','existing deal-bound draft reset is preserved');
  assert.equal(f.doc.getElementById('vxManagerHomeTitle').textContent,'Next Buyer');
  f.doc.body.dataset.vxTheme='light';f.context.dispatchEvent(new CustomEvent('vinoryx-theme-change',{detail:{theme:'light'}}));
  f.api.openHome();for(let i=0;i<4;i++)f.context.v38RenderManager();runInContext(source,f.context);
  assert.equal(f.frames.length,1);assert.equal(f.payloadReads,1);assert.equal(frame.sourceWrites,1);assert.equal(frame.detachments,0);
  assert.equal(f.doc.getElementById('vxWorkspaceQueueFrame'),frame);assert.equal(frame.contentWindow.session,session);
  assert.equal(session.armed,true);assert.deepEqual(session.crop,{x:50,y:60,w:200,h:100});
  assert.equal(f.doc.getElementById('nativeProductPrice').value,'249');
  assert.ok(f.messages.some(x=>x.data.type==='vinoryx-queue-theme'&&x.data.theme==='light'));
  assert.equal(f.messages.some(x=>x.data.type==='vinoryx-queue-stop'),false);
});

test('initial #queue and later Home/Queue hash navigation open the same inline editor without reopening it during ordinary redraws',()=>{
  const f=fixture({hash:'#queue'}),frame=f.frames[0];
  assert.equal(f.workspace.classList.contains('vx-minimized'),false);
  assert.ok(f.jumps.includes('vxManagerHome'));
  f.doc.getElementById('vxWorkspaceClose').click();f.context.v38RenderManager();
  assert.equal(f.workspace.classList.contains('vx-minimized'),true,'a retained hash does not override a deliberate compact choice');
  f.hash('#home');assert.equal(f.workspace.classList.contains('vx-minimized'),true);
  f.hash('#queue');assert.equal(f.workspace.classList.contains('vx-minimized'),false);
  f.send({type:'vinoryx-queue-compact',compact:true});assert.equal(f.home.classList.contains('vx-home-expanded'),false);
  f.send({type:'vinoryx-queue-compact',compact:false});assert.equal(f.home.classList.contains('vx-home-expanded'),true);
  assert.equal(f.frames.length,1);assert.equal(frame.sourceWrites,1);assert.equal(frame.detachments,0);
});

test('Home action buttons use the retained native handlers and respect disabled actions',()=>{
  const f=fixture();
  const tools=f.doc.getElementById('vxGoToDeal');
  for(const id of ['vxNewDeal','vxChooseScreenshot','vxPasteScreenshot','v38ShowSlides','vxOpenVfiHub','vxOpenDealCoach']){
    tools.querySelector('[data-vx-home-action="'+id+'"]').click();
    assert.equal(f.clicks.at(-1),f.doc.getElementById(id),id+' delegates to its native control');
  }
  tools.querySelector('[data-vx-home-action="v59MondayProducts"]').click();assert.equal(f.jumps.at(-1),'v59MondayProducts');
  const count=f.clicks.length;f.doc.getElementById('v38ShowSlides').disabled=true;f.api.mount();
  const launch=tools.querySelector('[data-vx-home-action="v38ShowSlides"]');assert.equal(launch.disabled,true);launch.click();assert.equal(f.clicks.length,count);
  assert.deepEqual(plain({state:f.state,deal:f.deal}),f.before);
});

test('blank and recalled deals share one Go To disclosure with operable file, recall and workspace controls',()=>{
  const f=fixture({owner:false,queue:true}),tools=f.doc.getElementById('vxGoToDeal');
  const summary=tools.querySelector('summary'),frame=f.frames[0];
  f.state.form={};f.deal.facts={};f.deal.products=[];
  f.context.v38RenderManager();
  assert.equal(summary.textContent,'Ready for your next deal');
  assert.match(tools.querySelector('#vxHomeDealContext').textContent,/Paste a screenshot/);
  tools.open=true;tools.querySelector('[data-vx-home-action="v49DealNumber"]').click();
  assert.equal(f.doc.activeElement,f.doc.getElementById('v49DealNumber'));
  assert.equal(tools.open,false);
  tools.open=true;tools.dispatchEvent(new Event('keydown',{key:'Escape'}));
  assert.equal(tools.open,false);assert.equal(f.doc.activeElement,summary);
  const nav=tools.parentElement;nav.remove();
  const nextNav=f.doc.createElement('nav');nextNav.id='vxManagerSectionNav';f.doc.querySelector('main').prepend(nextNav);
  f.state.form={customer:'Another buyer'};f.context.v38RenderManager();
  assert.equal(f.doc.querySelectorAll('#vxGoToDeal').length,1);
  assert.equal(tools.parentElement,nextNav);assert.equal(summary.textContent,'Deal actions');
  assert.equal(tools.querySelector('#vxManagerHomeTitle').textContent,'Another buyer');
  assert.equal(tools.querySelector('#vxWorkspaceInvitations'),null);
  assert.equal(f.doc.getElementById('vxWorkspaceQueueFrame'),frame);
});

test('closing follow-ups returns keyboard focus to its visible Go To control',()=>{
  const f=fixture({owner:false,queue:false}),tools=f.doc.getElementById('vxGoToDeal');
  tools.open=true;f.doc.getElementById('vxWorkspaceFollowups').click();
  assert.equal(tools.open,false);assert.equal(f.workspace.hidden,false);
  f.doc.getElementById('vxWorkspaceClose').click();
  assert.equal(f.workspace.hidden,true);assert.equal(f.doc.activeElement,tools.querySelector('summary'));
});

test('standalone Queue is only a closed capture-block fallback inside the built-in editor',()=>{
  const f=fixture(),link=f.doc.querySelector('.vx-workspace-fallback'),disclosure=link.closest('details');
  assert.equal(disclosure.id,'vxWorkspaceQueueFallback');assert.equal(disclosure.open,false);
  assert.match(disclosure.querySelector('summary').textContent,/Screen sharing blocked in Home/);
  assert.equal(link.getAttribute('href'),'/app/queue');
  assert.equal(link.closest('#vxWorkspaceQueuePanel'),f.doc.getElementById('vxWorkspaceQueuePanel'));
  assert.equal(f.doc.getElementById('vxManagerWorkspaceToolbar').querySelector('a[href="/app/queue"]'),null);
});

test('members retain Home and Follow-ups without Queue; a late owner payload mounts once and honors the pending Queue hash',()=>{
  const f=fixture({owner:false,hash:'#queue'});
  assert.ok(f.home);assert.equal(f.frames.length,0);assert.equal(f.payloadReads,0);
  assert.equal(f.doc.getElementById('vxWorkspaceQueue'),null);assert.equal(f.workspace.hidden,true);
  f.doc.getElementById('vxWorkspaceFollowups').click();assert.equal(f.doc.getElementById('vxWorkspaceFollowupsPanel').hidden,false);
  f.doc.getElementById('vxFollowupTitle').value='Customer follow-up';f.doc.getElementById('vxFollowupWhen').value='2027-01-12T10:30';
  f.doc.getElementById('vxFollowupForm').dispatchEvent(new Event('submit'));
  const saved=JSON.parse(f.storage.get(f.api.storageKey('local-owner')));assert.equal(saved.items[0].title,'Customer follow-up');
  f.context.VXQueueEmbedded=f.embedded;f.api.mount();f.api.mount();
  assert.equal(f.frames.length,1);assert.equal(f.payloadReads,1);assert.equal(f.workspace.classList.contains('vx-minimized'),false);
});

test('only messages from the retained same-origin monitor can change Home Queue presentation or alert status',()=>{
  const f=fixture();
  f.send({type:'vinoryx-queue-compact',compact:false},{source:{}});
  f.send({type:'vinoryx-queue-status',state:'alert'},{origin:'https://untrusted.test'});
  assert.equal(f.workspace.classList.contains('vx-minimized'),true);
  assert.equal(f.doc.getElementById('vxWorkspaceQueueStatus').textContent,'Queue Alert · Ready for setup');
  f.send({type:'vinoryx-queue-status',state:'watching',detail:{armed:true}});
  assert.equal(f.doc.getElementById('vxWorkspaceQueueStatus').textContent,'Queue Alert · Watching');
  assert.match(f.doc.getElementById('vxWorkspaceToolbarStatus').textContent,/Watching/);
});

test('embedded Queue access for an invited manager does not expose the owner hub', () => {
  const member = fixture({owner:false, queue:true});
  assert.ok(member.doc.getElementById('vxWorkspaceQueue'));
  assert.equal(member.frames.length, 1);
  assert.equal(member.doc.getElementById('vxWorkspaceInvitations'), null);
  member.api.openQueue();
  member.api.openHome();
  assert.equal(member.doc.getElementById('vxWorkspaceInvitations'), null);
  const owner = fixture({owner:true, queue:false});
  assert.ok(owner.doc.getElementById('vxWorkspaceInvitations'));
  assert.equal(owner.doc.getElementById('vxWorkspaceQueue'), null);
});
