import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRuntime,createStream,paint,deferred,settle} from './helpers/queue-runtime.mjs';

const existingTopic='queue-existing-iphone-pairing-123456789';
function runtime(t,options){const h=createRuntime(options);t.after(()=>h.dispose());return h;}

test('full app initializes, preserves pairing and legacy settings, and persists both themes',t=>{
 const storage={'queue-alert-topic-v1':existingTopic,'queue-alert-area-v2':'prior-area','queue-alert-participant-area-v1':'prior-participant','queue-alert-ringer-v3':JSON.stringify({enabled:false,level:37})};
 const h=runtime(t,{storage});assert.equal(h.nodes.get('topic').value,existingTopic);assert.equal(h.nodes.get('chime').checked,false);assert.equal(h.nodes.get('ringLevel').value,37);
 for(const[key,value]of Object.entries(storage))assert.equal(h.storage.get(key),value);
 assert.equal(h.writes.some(([key])=>key==='queue-alert-topic-v1'),false,'valid existing pairing is never rotated');
 assert.equal(h.document.body.dataset.theme,'dark');h.nodes.get('themeToggle').click();assert.equal(h.document.body.dataset.theme,'light');assert.equal(JSON.parse(h.storage.get('queue-alert-settings-v4')).theme,'light');
 h.nodes.get('themeToggle').click();assert.equal(h.document.body.dataset.theme,'dark');assert.equal(h.api.state().stream,null);assert.equal(h.api.session.armed,false);
});

test('cancelled screen picker reports ambiguity and permits an immediate retry',async t=>{
 const h=runtime(t);h.getDisplayMedia=async()=>{throw{name:'NotAllowedError'};};assert.equal(await h.api.connect(),false);assert.equal(h.api.state().connecting,false);assert.equal(h.api.state().stream,null);
 assert.match(h.nodes.get('captureProblem').textContent,/cancelled.*denied.*policy/);assert.equal(h.nodes.get('captureProblem').hidden,false);
 h.getDisplayMedia=async()=>h.nextStream;assert.equal(await h.api.connect(),true);assert.equal(h.mediaCalls.length,2);assert.equal(h.nodes.get('captureProblem').hidden,true);
});

test('known policy block does not request capture or damage an existing source',async t=>{
 const h=runtime(t,{depth:2});const stream=await h.connectAndStart();const crop=structuredClone(h.api.picker.current);h.policy=false;
 const priorCalls=h.mediaCalls.length;assert.equal(await h.api.connect(),false);assert.equal(h.mediaCalls.length,priorCalls);assert.equal(h.api.state().stream,stream);assert.deepEqual(h.api.picker.current,crop);assert.equal(h.api.session.armed,true);
 assert.match(h.nodes.get('captureProblem').textContent,/permissions policy/);assert.match(h.nodes.get('captureProblem').textContent,/separate Queue monitor/);
});

test('cancelled replacement preserves the active source, crop, and next activity',async t=>{
 const h=runtime(t);const stream=await h.connectAndStart();const crop=structuredClone(h.api.picker.current);h.getDisplayMedia=async()=>{throw{name:'NotAllowedError'};};
 assert.equal(await h.api.connect(),false);assert.equal(h.api.state().stream,stream);assert.equal(stream.track.stops,0);assert.deepEqual(h.api.picker.current,crop);assert.equal(h.api.session.armed,true);assert.match(h.nodes.get('captureProblem').textContent,/existing source and area remain selected/);
 paint(stream,10,10);h.runFrame();await settle();assert.equal(h.api.session.sequence,1);assert.equal(h.phoneCalls.length,1);
});

test('a replacement that cannot play is discarded without losing the current monitor',async t=>{
 const h=runtime(t);const original=await h.connectAndStart(),replacement=createStream();h.getDisplayMedia=async()=>replacement;h.playVideo=async video=>{if(video.id!=='source')throw{name:'NotReadableError'};};
 assert.equal(await h.api.connect(),false);assert.equal(h.api.state().stream,original);assert.equal(h.source.srcObject,original);assert.equal(original.track.stops,0);assert.equal(replacement.track.stops,1);assert.equal(h.api.session.armed,true);assert.match(h.nodes.get('captureProblem').textContent,/operating-system/);
});

test('Stop during pending source selection cannot install the late chosen capture',async t=>{
 const h=runtime(t);await h.connectAndStart();const pending=deferred(),replacement=createStream();h.getDisplayMedia=()=>pending.promise;
 const connecting=h.api.connect();h.api.stop();pending.resolve(replacement);assert.equal(await connecting,false);assert.equal(replacement.track.stops,1);assert.equal(h.api.state().stream,null);assert.equal(h.source.srcObject,null);assert.equal(h.api.session.armed,false);assert.equal(h.api.picker.current,null);assert.equal(h.api.state().connecting,false);
});

test('Stop during asynchronous preview playback cannot revive capture or leave a stale error',async t=>{
 const h=runtime(t);await h.connectAndStart();const staged=deferred(),replacement=createStream();h.getDisplayMedia=async()=>replacement;h.playVideo=video=>video.id==='source'?Promise.resolve():staged.promise;
 const connecting=h.api.connect();await settle();h.api.stop();staged.resolve();assert.equal(await connecting,false);assert.equal(replacement.track.stops,1);assert.equal(h.source.srcObject,null);assert.equal(h.api.state().stream,null);assert.equal(h.api.session.armed,false);assert.equal(h.nodes.get('captureProblem').hidden,true);
});

test('Start prepares audio from the direct gesture and watching needs no phone verification',async t=>{
 const h=runtime(t);await h.api.connect();h.apply();const starting=h.api.start();assert.equal(h.audioCalls[0],'prepare');assert.equal(h.ownerCalls.length,1);await starting;
 assert.equal(h.api.session.armed,true);assert.equal(h.api.state().phoneVerified,false);assert.equal(h.phoneCalls.length,0);
 paint(h.nextStream,10,10);h.runFrame();await settle();assert.equal(h.api.session.sequence,1);assert.equal(h.audioCalls.filter(x=>Array.isArray(x)&&x[0]==='ring').length,1);assert.equal(h.phoneCalls.length,1);
 h.api.acknowledge();assert.equal(h.api.session.armed,true);paint(h.nextStream,20,10);h.runFrame();await settle();assert.equal(h.api.session.sequence,2);assert.equal(h.phoneCalls.length,2);
});

test('stalled frames retain armed intent and recover when a live frame resumes',async t=>{
 const h=runtime(t);const stream=await h.connectAndStart();h.runFrame(11000,{newTimestamp:false,frameCallback:false});assert.equal(h.api.session.armed,true);assert.equal(h.api.session.health,'recovering');assert.equal(h.api.session.sequence,0);
 paint(stream,10,10);h.runFrame();await settle();assert.equal(h.api.session.armed,true);assert.equal(h.api.session.health,'watching');assert.equal(h.api.session.sequence,1);
 h.document.hidden=true;h.document.emit('visibilitychange');assert.equal(h.api.safeState().health,'background-limited');assert.equal(h.api.session.armed,true);h.document.hidden=false;h.document.emit('visibilitychange');assert.equal(h.api.session.armed,true);
});

test('ended capture keeps intent armed and a replacement requires an explicit area Apply',async t=>{
 const h=runtime(t);const stream=await h.connectAndStart();stream.track.readyState='ended';stream.track.emit('ended');assert.equal(h.api.session.armed,true);assert.equal(h.api.state().stream,null);assert.equal(h.api.session.health,'needs-source');
 h.nextStream=createStream();assert.equal(await h.api.connect(),true);assert.equal(h.api.picker.current,null);paint(h.nextStream,10,10);h.runFrame();assert.equal(h.api.session.sequence,0);assert.equal(h.api.session.health,'needs-area');
 assert.equal(h.apply(),true);h.runFrame();assert.equal(h.api.session.sequence,0,'applying an area sets a fresh reference');paint(h.nextStream,20,10);h.runFrame();await settle();assert.equal(h.api.session.sequence,1);
});

test('crop edit cancellation retains the reference and dimensions changes require reconfirmation',async t=>{
 const h=runtime(t);const stream=await h.connectAndStart(),original=structuredClone(h.api.picker.current);
 h.api.picker.propose({x:4,y:4,width:20,height:20});h.api.picker.cancel();assert.deepEqual(h.api.picker.current,original);assert.equal(h.api.session.armed,true);
 stream.width=80;stream.height=40;stream.frame=new Uint8ClampedArray(80*40*4);h.runFrame();assert.equal(h.api.session.health,'needs-area');assert.equal(h.api.session.armed,true);assert.equal(h.api.session.sequence,0);
 h.apply({x:4,y:4,width:24,height:24});h.runFrame();assert.equal(h.api.session.sequence,0);paint(stream,10,10);h.runFrame();await settle();assert.equal(h.api.session.sequence,1);
});

test('phone uncertainty and phone tests do not halt capture or count as detected activity',async t=>{
 const h=runtime(t);h.phone=async()=>{throw Object.assign(Error('Synthetic unknown receipt'),{code:'uncertain'});};const stream=await h.connectAndStart();h.api.testPhone();await settle();assert.equal(h.api.session.sequence,0);assert.equal(h.phoneCalls.length,1);
 paint(stream,10,10);h.runFrame();await settle();assert.equal(h.api.session.armed,true);assert.equal(h.api.session.sequence,1);assert.equal(h.phoneCalls.length,2);assert.equal(h.api.dispatcher.records.get(h.api.session.lastEvent.id).phone,'unconfirmed');
 h.runFrame(1000);await settle();assert.equal(h.phoneCalls.length,2,'uncertain acceptance must not duplicate a phone notification');paint(stream,20,10);h.runFrame();await settle();assert.equal(h.phoneCalls.length,3);assert.equal(h.api.session.sequence,2);
 const event=h.events.find(event=>event.type==='vinoryx-queue-event');assert.deepEqual(Object.keys(event.detail).sort(),['detectedAt','id','test']);
});

test('embedded commands accept same-origin parent and manager grandparent, rejecting other senders',async t=>{
 const h=runtime(t,{depth:2});await h.connectAndStart();const other={};h.message(other,{type:'vinoryx-queue-theme',theme:'light'});h.message(h.grandparent,{type:'vinoryx-queue-theme',theme:'light'},'https://untrusted.example');assert.equal(h.document.body.dataset.theme,'dark');
 h.message(h.parent,{type:'vinoryx-queue-theme',theme:'light'});assert.equal(h.document.body.dataset.theme,'light');h.message(h.grandparent,{type:'vinoryx-queue-theme',theme:'dark'});assert.equal(h.document.body.dataset.theme,'dark');
 h.message(h.grandparent,{type:'vinoryx-queue-compact',compact:true});assert.equal(h.document.body.classList.contains('compact'),true);assert.equal(h.api.session.armed,true);h.message(h.parent,{type:'vinoryx-queue-compact',compact:false});assert.equal(h.document.body.classList.contains('compact'),false);
 h.message(h.grandparent,{type:'vinoryx-queue-acknowledge'});assert.equal(h.api.session.armed,true);h.message(other,{type:'vinoryx-queue-stop'});assert.equal(h.api.session.armed,true);h.message(h.grandparent,{type:'vinoryx-queue-stop'});assert.equal(h.api.session.armed,false);assert.equal(h.api.state().stream,null);
});

test('standalone page ignores workspace postMessage control even from itself',async t=>{
 const h=runtime(t);await h.connectAndStart();h.message(h.window,{type:'vinoryx-queue-stop'});h.message(h.window,{type:'vinoryx-queue-theme',theme:'light'});assert.equal(h.api.session.armed,true);assert.equal(h.document.body.dataset.theme,'dark');
});

test('capture diagnostics distinguish known causes without claiming a denial was definitely cancellation',t=>{
 const h=runtime(t);assert.match(h.api.captureErrorMessage({name:'InvalidStateError'}),/focused/);assert.match(h.api.captureErrorMessage({name:'NotReadableError'}),/operating-system/);assert.match(h.api.captureErrorMessage({name:'NotAllowedError'},true),/cancelled.*denied.*policy/);assert.match(h.api.captureErrorMessage({name:'NotAllowedError'},true),/separate monitor/);assert.match(h.api.captureErrorMessage({name:'SecurityError'}),/policy/);assert.match(h.api.captureErrorMessage({message:'empty'}),/readable video frame/);assert.equal(h.api.captureErrorMessage({message:'private-data.example'}).includes('private-data'),false);
});

test('capture help explicitly excludes feedback overlap and crop suggestions do not imply recognition',t=>{
 const html=fs.readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');assert.match(html,/Crop guidance/);assert.match(html,/Keep the Queue Alert window and its preview outside your selected area/);
 const h=runtime(t);h.nodes.get('watchMode').value='participant';h.nodes.get('watchMode').emit('change');assert.match(h.nodes.get('modeHelp').textContent,/not participant recognition/);h.nodes.get('watchMode').value='popup';h.nodes.get('watchMode').emit('change');assert.match(h.nodes.get('modeHelp').textContent,/does not filter other activity/);
});
