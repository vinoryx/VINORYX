import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRuntime,paint,deferred,settle} from './helpers/queue-runtime.mjs';

const token='A'.repeat(30),user='B'.repeat(30),topic='queue-preserved-existing-topic-123456';
function runtime(t,options={}){const h=createRuntime({storage:{'queue-alert-topic-v1':topic},pushoverEndpoint:'/app/queue/pushover',...options});t.after(()=>h.dispose());return h;}
function configure(h){h.nodes.get('phoneProvider').value='pushover';h.nodes.get('phoneProvider').emit('change');h.nodes.get('pushoverToken').value=token;h.nodes.get('pushoverUser').value=user;h.nodes.get('pushoverDevice').value='work_iphone';h.nodes.get('phoneSound').value='vinoryx_queue';h.nodes.get('savePushover').click();}

test('unique sound setup uses session keys, leaves ntfy pairing intact, and sends the chosen sound',async t=>{
 const h=runtime(t);configure(h);assert.equal(h.api.state().settings.phoneProvider,'pushover');assert.equal(h.storage.get('queue-alert-topic-v1'),topic);assert.equal(h.sessionStorage.size,1);assert.equal(h.storage.has('queue-alert-pushover-private-v1'),false);
 h.api.testPhone();await settle();assert.equal(h.phoneCalls.length,0);assert.equal(h.pushoverCalls.length,1);assert.equal(h.pushoverCalls[0][0],'/app/queue/pushover');const payload=h.pushoverCalls[0][1];assert.equal(payload.sound,'vinoryx_queue');assert.equal(payload.token,token);assert.equal(payload.user,user);assert.equal(payload.device,'work_iphone');assert.equal(payload.kind,'test');
 assert.match(h.nodes.get('testResult').textContent,/accepted by Pushover/);assert.equal(h.nodes.get('phoneConfirmed').disabled,false);h.nodes.get('phoneConfirmed').checked=true;h.nodes.get('phoneConfirmed').emit('change');assert.equal(h.api.state().phoneVerified,true);
 assert.equal(JSON.stringify(h.api.safeState()).includes(token),false);assert.equal(JSON.stringify(h.api.state().diagnosticEntries).includes(token),false);assert.equal(JSON.stringify(h.api.state().settings).includes(user),false);assert.equal(JSON.stringify([...h.api.dispatcher.records.values()]).includes(token),false);
});

test('sound changes invalidate the locked-phone confirmation without stopping capture',async t=>{
 const h=runtime(t);configure(h);const stream=await h.connectAndStart();h.api.testPhone();await settle();h.nodes.get('phoneConfirmed').checked=true;h.nodes.get('phoneConfirmed').emit('change');assert.equal(h.api.state().phoneVerified,true);
 h.nodes.get('phoneSound').value='incoming';h.nodes.get('phoneSound').emit('change');assert.equal(h.api.state().phoneVerified,false);assert.equal(h.nodes.get('phoneConfirmed').disabled,true);assert.equal(h.api.session.armed,true);
 paint(stream,10,10);h.runFrame();await settle();assert.equal(h.pushoverCalls.at(-1)[1].sound,'incoming');assert.equal(h.pushoverCalls.at(-1)[1].kind,'call');assert.equal(h.api.session.armed,true);
});

test('changing provider discards pending old phone output and ignores its late result',async t=>{
 const h=runtime(t);configure(h);const pending=deferred();h.pushover=()=>pending.promise;const stream=await h.connectAndStart();paint(stream,10,10);h.runFrame();assert.equal(h.pushoverCalls.length,1);
 h.nodes.get('phoneProvider').value='ntfy';h.nodes.get('phoneProvider').emit('change');const status=h.nodes.get('phoneState').textContent;pending.resolve({accepted:true,receiptId:'old-provider'});await settle();assert.equal(h.nodes.get('phoneState').textContent,status);assert.equal(h.api.session.armed,true);
 paint(stream,20,10);h.runFrame();await settle();assert.equal(h.phoneCalls.length,1);assert.equal(h.phoneCalls[0][0],topic);assert.equal(h.pushoverCalls.length,1);
});

test('Forget keys removes both storage choices while preserving ntfy and monitoring',async t=>{
 const h=runtime(t);configure(h);await h.connectAndStart();h.nodes.get('rememberPushover').checked=true;h.nodes.get('savePushover').click();assert.equal(h.sessionStorage.size,0);assert.equal(h.storage.has('queue-alert-pushover-private-v1'),true);
 h.nodes.get('forgetPushover').click();assert.equal(h.sessionStorage.size,0);assert.equal(h.storage.has('queue-alert-pushover-private-v1'),false);assert.equal(h.nodes.get('pushoverToken').value,'');assert.equal(h.storage.get('queue-alert-topic-v1'),topic);assert.equal(h.api.session.armed,true);
 h.api.testPhone();assert.equal(h.pushoverCalls.length,0);assert.match(h.nodes.get('testResult').textContent,/application token/);
});

test('sound list loads without sending a notification and ignores a stale token response',async t=>{
 const h=runtime(t);configure(h);const pending=deferred();h.pushover=()=>pending.promise;h.nodes.get('loadPhoneSounds').click();assert.equal(h.pushoverCalls.length,1);assert.equal(h.pushoverCalls[0][1].operation,'sounds');
 h.nodes.get('pushoverToken').value='C'.repeat(30);h.nodes.get('pushoverToken').emit('input');pending.resolve({sounds:{oldtone:'Old account tone'}});await settle();assert.equal(h.nodes.get('phoneSound').children.some(node=>node.value==='oldtone'),false);assert.equal(h.nodes.get('loadPhoneSounds').disabled,false);
 h.pushover=async()=>({sounds:{vinoryx_queue:'VINORYX Queue',incoming:'Incoming'}});h.nodes.get('loadPhoneSounds').click();await settle();assert.equal(h.nodes.get('phoneSound').children.some(node=>node.value==='vinoryx_queue'&&node.textContent==='VINORYX Queue'),true);assert.equal(h.phoneCalls.length,0);
});

test('uncertain Pushover result does not retry or stop later activity',async t=>{
 const h=runtime(t);configure(h);h.pushover=async()=>{throw Object.assign(Error('Synthetic uncertain delivery'),{code:'uncertain',retryable:false});};const stream=await h.connectAndStart();paint(stream,10,10);h.runFrame();await settle();h.runFrame(1500);await settle();assert.equal(h.pushoverCalls.length,1);assert.equal(h.api.session.armed,true);paint(stream,20,10);h.runFrame();await settle();assert.equal(h.pushoverCalls.length,2);
});

test('standalone preserves ntfy and offers a hosted link without enabling an unsupported provider',async t=>{
 const h=runtime(t,{pushoverEndpoint:''});assert.equal(h.nodes.get('pushoverProviderOption').disabled,true);assert.equal(h.nodes.get('pushoverFields').hidden,true);assert.equal(h.nodes.get('pushoverUnavailable').hidden,false);assert.equal(h.nodes.get('pushoverSetup').hidden,false);
 h.nodes.get('phoneProvider').value='pushover';h.nodes.get('phoneProvider').emit('change');assert.equal(h.api.state().settings.phoneProvider,'ntfy');assert.equal(h.nodes.get('phoneProvider').value,'ntfy');h.api.testPhone();await settle();assert.equal(h.pushoverCalls.length,0);assert.equal(h.phoneCalls.length,1);assert.equal(h.phoneCalls[0][0],topic);
});

test('original tone is a small MP3 with an explicit click-only preview and download',()=>{
 const sound=fs.readFileSync(new URL('../dist/queue-alert-sound.mp3',import.meta.url));assert.ok(sound.length>1000&&sound.length<500000);assert.equal(sound.subarray(0,3).toString(),'ID3');
 const html=fs.readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');assert.match(html,/<audio[^>]+controls[^>]+preload="none"/);assert.doesNotMatch(html,/<audio[^>]+autoplay/);assert.match(html,/download="VINORYX-Queue.mp3"/);assert.match(html,/Your Custom Sounds/);assert.match(html,/vinoryx_queue/);
});
