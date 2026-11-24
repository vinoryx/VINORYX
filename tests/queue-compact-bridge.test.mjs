import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
import {Document} from './helpers/admin-dom.cjs';

const source=readFileSync(new URL('../lib/queue-compact-bridge.js',import.meta.url),'utf8');
function fixture(){
  const doc=new Document(),observers=[],calls=[],frame={contentDocument:doc};
  doc.documentElement=doc.createElement('html');
  doc.body.innerHTML='<header class="topbar">Queue Alert</header><main><strong id="statusText">Not watching</strong><p id="statusDetail">Choose your Zoom screen.</p><span id="statusDot" class="status-dot"></span><span id="captureHealth">Not connected</span><span id="change">—</span><button id="arm">Start watching</button><button id="stop">Stop capture</button><button id="silenceChime">Silence ring</button><input id="topic"><canvas id="preview"></canvas><input id="threshold"></main><video id="source"></video>';
  doc.getElementById('topic').value='private-existing-topic';doc.getElementById('threshold').value='18';
  doc.getElementById('arm').disabled=true;doc.getElementById('stop').disabled=true;
  for(const id of ['arm','stop','silenceChime'])doc.getElementById(id).addEventListener('click',()=>calls.push(id));
  const originals=[...doc.body.querySelectorAll('*')];
  class MutationObserver{constructor(callback){this.callback=callback;this.targets=[];observers.push(this);}observe(target){this.targets.push(target);}disconnect(){this.disconnected=true;}}
  frame.contentWindow={MutationObserver};
  const context=createContext({});runInContext(source,context);
  let expanded=0;
  const api=context.VXQueueCompactBridge.mount(frame,()=>expanded++);
  return {doc,frame,context,api,observers,calls,originals,get expanded(){return expanded;}};
}

test('compact and theme changes retain every native Queue node, source, pairing input and handler without starting capture',()=>{
  const f=fixture(),video=f.doc.getElementById('source'),sourceSession={active:true};video.stream=sourceSession;
  f.api.setCompact(true);f.api.setTheme('light');f.api.setCompact(false);f.api.setCompact(true);
  assert.equal(f.doc.body.classList.contains('vx-queue-compact'),true);
  assert.equal(f.doc.documentElement.dataset.vxQueueTheme,'light');
  assert.equal(f.doc.getElementById('source'),video);assert.equal(video.stream,sourceSession);
  for(const node of f.originals)assert.ok(node.isConnected);
  assert.equal(f.doc.getElementById('topic').value,'private-existing-topic');
  assert.equal(f.doc.getElementById('threshold').value,'18');
  assert.deepEqual(f.calls,[]);
  assert.equal(f.context.VXQueueCompactBridge.mount(f.frame),f.api);
  assert.equal(f.doc.querySelectorAll('#vxQueueCompactPanel').length,1);
  assert.equal(f.doc.querySelectorAll('#vxQueueCompactStyles').length,1);
  assert.ok(f.observers[0].targets.every(node=>!['topic','source','preview','threshold'].includes(node.id)),'the presentation observer reads only public monitor status and button availability');
});

test('compact actions delegate only explicit clicks to enabled native controls and track native status',()=>{
  const f=fixture(),arm=f.doc.querySelector('[data-vx-queue-native="arm"]');
  assert.equal(arm.disabled,true);arm.click();assert.deepEqual(f.calls,[]);
  f.doc.getElementById('arm').disabled=false;f.doc.getElementById('arm').textContent='Pause watching';
  f.doc.getElementById('statusText').textContent='Watching';f.doc.getElementById('statusDot').className='status-dot live';
  f.doc.getElementById('captureHealth').textContent='Live';f.doc.getElementById('change').textContent='3%';
  f.observers[0].callback();
  assert.equal(arm.disabled,false);assert.equal(arm.textContent,'Pause watching');
  assert.equal(f.doc.querySelector('#vxQueueCompactPanel strong').textContent,'Watching');
  assert.equal(f.doc.querySelector('#vxQueueCompactPanel .status-dot').className,'status-dot live');
  arm.click();assert.deepEqual(f.calls,['arm']);
  const stop=f.doc.querySelector('[data-vx-queue-native="stop"]');stop.click();assert.deepEqual(f.calls,['arm']);
  f.doc.getElementById('stop').disabled=false;f.api.refresh();stop.click();
  f.doc.querySelector('[data-vx-queue-native="silenceChime"]').click();
  assert.deepEqual(f.calls,['arm','stop','silenceChime']);
  f.doc.getElementById('vxQueueCompactRestore').click();assert.equal(f.expanded,1);
  assert.equal(f.doc.getElementById('topic').value,'private-existing-topic');
});

test('an inaccessible or unsupported frame stays unmodified for the full native Queue fallback',()=>{
  const context=createContext({});runInContext(source,context);
  const foreign={get contentDocument(){throw new Error('Cross-origin');}};
  assert.equal(context.VXQueueCompactBridge.mount(foreign),null);
  const doc=new Document(),frame={contentDocument:doc,contentWindow:{}};
  assert.equal(context.VXQueueCompactBridge.mount(frame),null);
  assert.equal(doc.querySelector('#vxQueueCompactPanel'),null);
  assert.equal(doc.querySelector('#vxQueueCompactStyles'),null);
});
