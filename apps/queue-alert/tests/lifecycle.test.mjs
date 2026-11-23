// Reconciles lifecycle coverage introduced by published a3faf39 with the current
// ActivitySession application. Browser/output boundaries are isolated; no sends.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRuntime,createStream,paint,deferred,settle} from './helpers/queue-runtime.mjs';
import {Gate,learnEmptyView} from '../dist/detector.mjs';
import {WatchSession} from '../dist/watch-session.mjs';

function runtime(t,options){const h=createRuntime(options);t.after(()=>h.dispose());return h;}
async function activity(h,stream,x=10){paint(stream,x,10);h.runFrame();await settle();return h.api.session.lastEvent;}

// Current behavior: a retained reference groups unchanged frames. No empty-view
// latch or two-timestamp rearm prerequisite is reintroduced by these tests.
test('hidden healthy capture and acknowledgement preserve monitoring without repeating unchanged content',async t=>{
 const h=runtime(t);const stream=await h.connectAndStart();h.document.hidden=true;h.document.emit('visibilitychange');
 await activity(h,stream);assert.equal(h.api.session.armed,true);assert.equal(h.api.session.sequence,1);assert.equal(h.api.safeState().health,'background-limited');
 h.nodes.get('silenceChime').click();for(let i=0;i<12;i++)h.runFrame();await settle();assert.equal(h.api.session.sequence,1);assert.equal(h.phoneCalls.length,1);
 await activity(h,stream,20);assert.equal(h.api.session.sequence,2);assert.equal(h.phoneCalls.length,2);h.document.hidden=false;h.document.emit('visibilitychange');assert.equal(h.api.session.armed,true);
});

test('muted capture retains its reference and resumes without duplicating the same content',async t=>{
 const h=runtime(t);const stream=await h.connectAndStart();await activity(h,stream);const expected=stream.frame.slice();
 stream.track.muted=true;stream.track.emit('mute');stream.frame.fill(0);h.runFrame(500);assert.equal(h.api.session.armed,true);assert.equal(h.api.session.health,'recovering');assert.equal(h.api.session.sequence,1);
 stream.frame=expected;stream.track.muted=false;stream.track.emit('unmute');h.runFrame();await settle();assert.equal(h.api.session.sequence,1);assert.equal(h.api.session.health,'watching');
 await activity(h,stream,20);assert.equal(h.api.session.sequence,2);assert.equal(h.phoneCalls.length,2);
});

test('scan gaps and stalled frame clocks do not disarm; an ended source waits for explicit reconnect and Apply',async t=>{
 const h=runtime(t);const stream=await h.connectAndStart();h.runFrame(4000);assert.equal(h.api.session.armed,true);assert.ok(h.api.state().diagnosticEntries.some(item=>/execution resumed/.test(item.message)));
 h.runFrame(11000,{newTimestamp:false,frameCallback:false});assert.equal(h.api.session.health,'recovering');assert.equal(h.api.session.armed,true);
 h.runFrame();assert.equal(h.api.session.health,'watching');stream.track.readyState='ended';stream.track.emit('ended');assert.equal(h.api.state().stream,null);assert.equal(h.api.session.armed,true);assert.equal(h.api.session.health,'needs-source');
 h.nextStream=createStream();await h.api.connect();assert.equal(h.api.picker.current,null);await activity(h,h.nextStream);assert.equal(h.api.session.sequence,0,'reconnect cannot silently accept a new crop');
 h.apply();h.runFrame();assert.equal(h.api.session.sequence,0);await activity(h,h.nextStream,20);assert.equal(h.api.session.sequence,1);
});

test('repeated execution-gap diagnostics stay bounded and do not become activity or outage phone alerts',async t=>{
 const h=runtime(t);await h.connectAndStart();for(let i=0;i<300;i++)h.runFrame(4000);await settle();
 assert.equal(h.api.session.armed,true);assert.equal(h.api.session.sequence,0);assert.equal(h.phoneCalls.length,0);assert.ok(h.api.state().diagnosticEntries.length<=250);assert.ok(h.nodes.get('log').children.length<=40);
});

test('phone failure preserves deliberate output choices and prior human test confirmation',async t=>{
 for(const pc of [true,false]){
  const h=runtime(t,{storage:{'queue-alert-settings-v4':JSON.stringify({pc,phone:true})}});h.api.testPhone();await settle();h.nodes.get('phoneConfirmed').checked=true;h.nodes.get('phoneConfirmed').emit('change');assert.equal(h.api.state().phoneVerified,true);
  let attempts=0;h.phone=async()=>{if(++attempts===1)throw Object.assign(Error('Synthetic unknown receipt'),{code:'uncertain'});return{accepted:true,receiptId:'later-real-event'};};const stream=await h.connectAndStart();await activity(h,stream);
  assert.equal(h.api.session.armed,true);assert.equal(h.api.state().settings.pc,pc);assert.equal(h.api.state().settings.phone,true);assert.equal(h.api.state().phoneVerified,true);
  await activity(h,stream,20);assert.equal(attempts,2);assert.equal(h.api.session.armed,true);assert.equal(h.api.state().phoneVerified,true);
 }
});

test('a PC audio exception cannot prevent independent phone delivery or a later activity',async t=>{
 const h=runtime(t);const stream=await h.connectAndStart();h.context.startCallRing=()=>{throw Error('Synthetic audio context failure');};const first=await activity(h,stream);
 assert.equal(h.api.dispatcher.records.get(first.id).pc,'failed');assert.equal(h.api.dispatcher.records.get(first.id).phone,'accepted');assert.equal(h.phoneCalls.length,1);assert.equal(h.api.session.armed,true);
 await activity(h,stream,20);assert.equal(h.phoneCalls.length,2);assert.equal(h.api.session.sequence,2);
});

test('offline activity cannot replay after freshness expires; later online activity still sends',async t=>{
 const h=runtime(t);const stream=await h.connectAndStart();h.navigator.onLine=false;h.window.emit('offline');const old=await activity(h,stream);assert.equal(h.phoneCalls.length,0);assert.equal(h.api.session.armed,true);assert.equal(h.api.state().settings.phone,true);
 h.now+=13000;h.navigator.onLine=true;h.window.emit('online');await settle();assert.equal(h.phoneCalls.length,0);assert.equal(h.api.dispatcher.records.get(old.id).phone,'expired');
 await activity(h,stream,20);assert.equal(h.phoneCalls.length,1);assert.equal(h.api.session.sequence,2);
});

test('a still-fresh failed offline output may retry once with the original event identity',async t=>{
 const h=runtime(t);const stream=await h.connectAndStart();h.navigator.onLine=false;h.window.emit('offline');const event=await activity(h,stream);
 h.now+=1000;h.navigator.onLine=true;h.window.emit('online');await settle();assert.equal(h.phoneCalls.length,1);assert.equal(h.phoneCalls[0][2].eventId,event.id);assert.equal(h.api.dispatcher.records.get(event.id).phone,'accepted');
 h.runFrame(1000);await settle();assert.equal(h.phoneCalls.length,1);assert.equal(h.api.session.sequence,1);
});

test('an older uncertain phone result cannot overwrite feedback for a newer accepted event',async t=>{
 const h=runtime(t),old=deferred();let attempts=0;h.phone=()=>++attempts===1?old.promise:Promise.resolve({accepted:true,receiptId:'newer'});const stream=await h.connectAndStart();await activity(h,stream);await activity(h,stream,20);
 const before={phone:h.nodes.get('phoneState').textContent,delivery:h.nodes.get('deliveryState').textContent};old.reject(Object.assign(Error('Old unknown receipt'),{code:'uncertain'}));await settle();
 assert.equal(h.nodes.get('phoneState').textContent,before.phone);assert.equal(h.nodes.get('deliveryState').textContent,before.delivery);assert.equal(h.api.session.armed,true);
});

for(const transition of ['pairing','route','session','offline','stop'])test(`late success or uncertainty cannot overwrite current phone feedback after ${transition}`,async t=>{
 for(const outcome of ['accepted','uncertain']){
  const h=runtime(t),pending=deferred();h.phone=()=>pending.promise;const stream=await h.connectAndStart();await activity(h,stream);
  if(transition==='pairing'){h.nodes.get('topic').value='queue-new-pairing-1234567890';h.nodes.get('topic').emit('change');}
  if(transition==='route'){h.nodes.get('phoneRoute').value='ios-native';h.nodes.get('phoneRoute').emit('change');}
  if(transition==='session'){await h.api.start();await settle();await h.api.start();}
  if(transition==='offline'){h.navigator.onLine=false;h.window.emit('offline');}
  if(transition==='stop')h.api.stop();
  const before={phone:h.nodes.get('phoneState').textContent,delivery:h.nodes.get('deliveryState').textContent};
  if(outcome==='accepted')pending.resolve({accepted:true,receiptId:'old-context'});else pending.reject(Object.assign(Error('Old context unknown receipt'),{code:'uncertain'}));await settle();
  assert.equal(h.nodes.get('phoneState').textContent,before.phone,outcome);assert.equal(h.nodes.get('deliveryState').textContent,before.delivery,outcome);
  assert.equal(h.api.session.armed,transition!=='stop');if(transition==='stop')assert.equal(h.api.state().stream,null);
 }
});

// Published compatibility API retained deliberately. These do not describe the
// ActivitySession app's no-empty-reset behavior.
test('[Legacy compatibility] Gate interrupt preserves a latch and discards partial match/clear evidence',()=>{
 const gate=new Gate({holdMs:600,clearMs:1200,cooldownMs:0,maxGapMs:2000});assert.equal(gate.tick(true,false,0),false);assert.equal(gate.tick(true,false,400),false);gate.interrupt();assert.equal(gate.tick(true,false,700),false);assert.equal(gate.tick(true,false,1299),false);assert.equal(gate.tick(true,false,1300),true);
 gate.tick(false,true,1500);gate.tick(false,true,1700);gate.interrupt();assert.equal(gate.latched,true);gate.tick(false,true,1800);gate.tick(false,true,2999);assert.equal(gate.latched,true);gate.tick(false,true,3000);assert.equal(gate.latched,false);
});

function legacyFrames(){const empty=new Uint8ClampedArray(48*24*4);for(let i=0;i<empty.length;i+=4)empty.set([20,20,20,255],i);const avatar=empty.slice();for(let y=4;y<22;y++)for(let x=12;x<36;x++)avatar.set([170,130,100,255],(y*48+x)*4);return{empty,avatar,baseline:learnEmptyView([empty,empty,empty,empty])};}

test('[Legacy compatibility] WatchSession interrupt retains an accepted offer but restarts observed reminder time',()=>{
 const{empty,avatar,baseline}=legacyFrames(),session=new WatchSession();session.start({mode:'auto',localOnly:false,phoneVerified:true,online:true,captureReady:true,baseline,initialFrame:empty,reminder:true});let call;for(let now=100;now<=700;now+=200)call=session.sample(avatar,now)||call;assert.equal(call.kind,'call');session.accepted(call.id);session.interrupt();
 assert.equal(session.active,true);assert.equal(session.waitingForClear,true);assert.equal(session.offer.id,call.id);assert.equal(session.offer.accepted,true);assert.equal(session.offer.since,null);
 for(let now=50000;now<56000;now+=200)assert.equal(session.sample(avatar,now),null);const reminder=session.sample(avatar,56000);assert.equal(reminder.kind,'reminder');assert.equal(reminder.id,call.id);
 session.stop();assert.doesNotThrow(()=>session.interrupt());assert.equal(session.active,false);
});

test('[Legacy compatibility] unobserved time cannot complete an earlier partial clear before a second arrival',()=>{
 const{empty,avatar,baseline}=legacyFrames(),session=new WatchSession();session.start({mode:'auto',localOnly:true,phoneVerified:true,online:true,captureReady:true,baseline,initialFrame:empty});let first;for(let now=100;now<=700;now+=200)first=session.sample(avatar,now)||first;
 session.sample(empty,1000);session.sample(empty,1600);session.interrupt();session.sample(empty,20000);session.sample(empty,21000);assert.equal(session.waitingForClear,true);session.sample(empty,21200);assert.equal(session.waitingForClear,false);
 assert.equal(session.sample(avatar,23000),null);assert.equal(session.sample(avatar,23400),null);const next=session.sample(avatar,23600);assert.equal(next.kind,'call');assert.notEqual(next.id,first.id);
});
