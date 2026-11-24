import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
import {Document,Event} from './helpers/admin-dom.cjs';

const source=readFileSync(new URL('../lib/manager-audio.js',import.meta.url),'utf8');

function fixture(){
  const engine=new Document(),doc=new Document(),queue=new Document(),calls=[],background=[];
  doc.body.className='vx-private vx-deal-desk';
  doc.body.innerHTML='<header><div class="bar"><button id="v38ShowSlides">Launch presentation</button></div></header><main><iframe id="vxWorkspaceQueueFrame"></iframe><section id="vxCustomerInformation"></section></main>';
  queue.body.innerHTML='<button id="testChime">Test PC ring</button><button id="silenceChime">Silence ring</button><input id="topic"><video id="source"></video>';
  queue.getElementById('topic').value='keep-original-phone-pairing';
  const frame=doc.getElementById('vxWorkspaceQueueFrame');frame.contentDocument=queue;frame.contentWindow={document:queue};
  for(const id of ['testChime','silenceChime'])queue.getElementById(id).addEventListener('click',()=>calls.push(id));
  const addMedia=(host,id,{stream=false,muted=false}={})=>{
    const node=host.createElement('audio');node.id=id;node.setAttribute('src','/media/'+id+'.mp3');node.paused=true;node.ended=false;node.muted=muted;node.volume=.7;
    node.play=()=>{calls.push('play:'+id);node.paused=false;node.dispatchEvent(new Event('play',{bubbles:true}));return Promise.resolve();};
    node.pause=()=>{calls.push('pause:'+id);node.paused=true;node.dispatchEvent(new Event('pause',{bubbles:true}));};
    if(stream)node.srcObject={active:true,getTracks(){throw new Error('Live tracks must not be accessed');}};
    host.body.append(node);return node;
  };
  const own=[addMedia(engine,'clip'),addMedia(engine,'muted-clip',{muted:true})];
  const call=addMedia(doc,'zoom-call',{stream:true}),ring=addMedia(queue,'native-ring');
  const capture=queue.getElementById('source'),stream={active:true};capture.srcObject=stream;capture.muted=false;
  const nativeRender=()=> 'native-render',nativeOpen=()=> 'native-open';
  class Observer{constructor(){background.push('observer');}observe(){background.push('observe');}}
  const schedule=name=>(...args)=>{background.push(name);return 1;};
  for(const host of [engine,doc,queue])for(const node of [host,...host.querySelectorAll('*')]){
    const add=node.addEventListener.bind(node);node.addEventListener=(...args)=>{background.push('listener:'+args[0]);return add(...args);};
  }
  const context=createContext({document:engine,v38Manager:{document:doc,closed:false},MutationObserver:Observer,ResizeObserver:Observer,
    requestAnimationFrame:schedule('frame'),setTimeout:schedule('timeout'),setInterval:schedule('interval'),
    addEventListener:schedule('global-listener'),v38RenderManager:nativeRender,v38OpenManager:nativeOpen});
  const keys=Object.keys(context).sort(),nodes=[...doc.querySelectorAll('*')];
  runInContext(source,context);
  return {doc,engine,queue,frame,context,calls,background,own,call,ring,capture,stream,nativeRender,nativeOpen,keys,nodes};
}

test('retired audio extension installs no controls, media listeners, observers or timers',()=>{
  const f=fixture();
  assert.equal(f.doc.getElementById('vxManagerAudio'),null);
  assert.equal(f.doc.getElementById('vxManagerAudioStyles'),null);
  assert.equal(f.doc.getElementById('vxManagerAudioMixer'),null);
  assert.equal(f.context.VXManagerAudio,undefined);
  assert.deepEqual(Object.keys(f.context).sort(),f.keys);
  assert.deepEqual(f.doc.querySelectorAll('*'),f.nodes);
  assert.deepEqual(f.background,[]);
  assert.deepEqual(f.calls,[]);
  assert.equal(f.context.v38RenderManager,f.nativeRender);
  assert.equal(f.context.v38OpenManager,f.nativeOpen);
});

test('removing the toolbar leaves file playback, live calls, Queue alerts, capture and phone pairing untouched',()=>{
  const f=fixture();
  assert.deepEqual(f.own.map(node=>node.muted),[false,true]);
  assert.equal(f.call.muted,false);assert.equal(f.ring.muted,false);
  for(const node of [...f.own,f.call,f.ring]){
    for(const type of ['play','pause','volumechange','loadedmetadata','emptied','ended'])node.dispatchEvent(new Event(type,{bubbles:true}));
    assert.equal(node.volume,.7);assert.equal(node.paused,true);
  }
  assert.deepEqual(f.background,[]);assert.deepEqual(f.calls,[]);
  f.queue.getElementById('testChime').click();f.queue.getElementById('silenceChime').click();
  assert.deepEqual(f.calls,['testChime','silenceChime']);
  assert.equal(f.ring.muted,false);
  assert.equal(f.capture.srcObject,f.stream);assert.equal(f.capture.muted,false);
  assert.equal(f.queue.getElementById('topic').value,'keep-original-phone-pairing');
  assert.equal(f.doc.getElementById('vxWorkspaceQueueFrame'),f.frame);
});

test('legacy callers can evaluate the retired source repeatedly without wrapping Manager or acquiring media',()=>{
  const f=fixture();
  f.own[0].srcObject={active:true};
  for(let i=0;i<3;i++)runInContext(source,f.context);
  assert.equal(f.context.v38RenderManager(), 'native-render');
  assert.equal(f.context.v38OpenManager(), 'native-open');
  assert.equal(f.context.v38RenderManager,f.nativeRender);assert.equal(f.context.v38OpenManager,f.nativeOpen);
  assert.equal(f.own[0].muted,false);assert.equal(f.call.muted,false);
  assert.deepEqual(f.background,[]);assert.deepEqual(f.calls,[]);
  assert.deepEqual(f.doc.querySelectorAll('*'),f.nodes);
});
