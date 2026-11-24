import {ActivitySession,isBlankSurface} from './activity-session.mjs';
import {AlertDispatcher} from './dispatch.mjs';
import {MonitorOwner} from './owner-lock.mjs';
import {CropEditor,validCrop} from './crop-editor.mjs';
import {sendNotification} from './delivery.mjs';
import {renderPairingCode} from './pairing.mjs';
import {PushoverSounds,loadPushoverConfig,savePushoverConfig,clearPushoverConfig,validatePushoverConfig,requestPushover} from './phone-sound.mjs';
import {prepareChime,startCallRing,previewChime,stopChime,audioHealth} from './chime.mjs';

const $=id=>document.getElementById(id), settingsKey='queue-alert-settings-v4', topicKey='queue-alert-topic-v1', cropKey='queue-alert-current-area-v4';
const receiptKey='queue-alert-phone-receipt-v1';
const topicPattern=/^[A-Za-z0-9_-]{16,64}$/, source=$('source'), sampleCanvas=document.createElement('canvas');
const pixels=sampleCanvas.getContext('2d',{willReadFrequently:true}), session=new ActivitySession();
const owner=new MonitorOwner({name:'queue-alert-monitor-v2:'+String(globalThis.VXQueueAccount||'standalone')});
let stream=null,connecting=false,sourceTransition=false,captureEpoch=0,starting=false,startEpoch=0,areaEpoch=-1,activeDimensions=null,startProblem='';
let wakeLock=null,wakePending=false,wakeState='Released',ringEventId=null,ringEndsAt=0,lastTick=performance.now(),lastFrameCount=null,lastFrameAt=0,frameCallbackId=null;
let presentedFrame=0, consumedFrame=0;
let processed=0,longestGap=0,startedAt=null,phoneVerified=false,testedTopic=null,phoneTestId=null,testTimer=null,deliveryStatus='None detected',lastDeliverySequence=0,captureProblem='',diagnosticEntries=[];
let deliveryContextEpoch=0,phoneConfigRevision=0,soundLoadEpoch=0,lastPhoneReceipt=null;
const pushoverEndpoint=globalThis.VXQueuePushoverEndpoint==='/app/queue/pushover'?globalThis.VXQueuePushoverEndpoint:'';
let pushoverConfig=loadPushoverConfig(),pushoverSoundCatalog={...PushoverSounds};
const privatePhoneRoutes=new Map();
const deliveryContexts=new WeakMap();
let settings={pc:true,phone:true,volume:85,sound:'clear',speak:false,phrase:'Queue activity. Please check Zoom.',wake:true,sensitivity:'high',phoneTitle:'Queue Alert · Check Zoom',phoneMessage:'The selected queue area changed. Please check Zoom.',phoneRoute:'unknown',phoneProvider:'ntfy',theme:'dark'};
try{const saved=JSON.parse(localStorage.getItem(settingsKey)||'null');if(saved&&typeof saved==='object')Object.assign(settings,saved);else{const old=JSON.parse(localStorage.getItem('queue-alert-ringer-v3')||'null');if(old&&typeof old==='object'){if(typeof old.enabled==='boolean')settings.pc=old.enabled;const volume = old.volume ?? old.level; if (Number.isFinite(volume)) settings.volume = Math.max(0, Math.min(100, volume));}}}catch{}
function storeSettings(){try{localStorage.setItem(settingsKey,JSON.stringify(settings));}catch{}}
function log(message,extra={}){
 const entry={at:new Date().toISOString(),message,...extra};diagnosticEntries.push(entry);if(diagnosticEntries.length>250)diagnosticEntries.shift();
 const li=document.createElement('li'),time=document.createElement('time'),copy=document.createElement('span');time.textContent=new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit',second:'2-digit'});copy.textContent=message;li.append(time,copy);$('log').prepend(li);while($('log').children.length>40)$('log').lastChild.remove();
}
function notifyParent(type,detail={}){if(window.parent!==window)window.parent.postMessage({type,...detail},location.origin==='null'?'*':location.origin);}
function monitorHealth(frameAge){
 if(!session.armed)return session.health;
 if(!owner.owned)return 'needs-owner';
 if(!stream)return 'needs-source';
 if(!captureReady()||!validActiveArea()||captureProblem||frameAge===null||frameAge>10000)return 'recovering';
 if(session.settling||session.health!=='watching')return session.settling?'settling':'recovering';
 return document.hidden?'background-limited':'watching';
}
function safeState(){
 const track=stream?.getVideoTracks()[0];
 const frameAge=stream&&lastFrameAt?Date.now()-lastFrameAt:null;
 return {...session.state(),health:monitorHealth(frameAge),capture:!!stream,sourceLive:track?.readyState==='live'&&!track.muted,frameAge,wake:wakeState,pc:settings.pc,phone:settings.phone,audio:audioHealth(),phoneVerified,delivery:deliveryStatus};
}
function announce(){const state=safeState();window.dispatchEvent(new CustomEvent('queue-status',{detail:state}));notifyParent('vinoryx-queue-status',{state:state.health,detail:state});}
function topic(){return $('topic').value.trim();}
function phoneProviderLabel(event){return (event?.phoneProvider||settings.phoneProvider)==='pushover'?'Pushover':'ntfy';}
function phoneContextCurrent(event){return (event.phoneRevision===undefined||event.phoneRevision===phoneConfigRevision)&&(!event.phoneProvider||event.phoneProvider===settings.phoneProvider)&&(event.phoneProvider==='pushover'||event.topic===topic());}
function preparePhoneEvent(event){
 const prepared={...event,phoneProvider:settings.phoneProvider==='pushover'?'pushover':'ntfy',phoneRevision:phoneConfigRevision};
 if(prepared.phoneProvider==='pushover'){prepared.topic='';privatePhoneRoutes.set(prepared.id,{...pushoverConfig});while(privatePhoneRoutes.size>200)privatePhoneRoutes.delete(privatePhoneRoutes.keys().next().value);}
 else prepared.topic=topic();
 return prepared;
}
function receiptStore() {
 return settings.phoneProvider==='pushover'&&!pushoverConfig.remember?sessionStorage:localStorage;
}
async function receiptRoute() {
 if(!crypto.subtle)return null;
 const route=settings.phoneProvider==='pushover'
  ? ['pushover',pushoverConfig.user,pushoverConfig.token,pushoverConfig.device,pushoverConfig.sound]
  : ['ntfy',topic(),settings.phoneRoute];
 if(route[0]==='pushover'?validatePushoverConfig(pushoverConfig):!topicPattern.test(topic()))return null;
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(route)));
 return Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('');
}
function clearPhoneReceipt(){
 lastPhoneReceipt=null;
 try{receiptStore().removeItem(receiptKey);}catch{}
}
async function readPhoneReceipt(){
 const revision=phoneConfigRevision;
 try{
  const saved=JSON.parse(receiptStore().getItem(receiptKey));
  if(!Number.isFinite(saved?.at)||saved.at<=0||saved.at>Date.now())return;
  const route=await receiptRoute();
  if(route&&route===saved.route&&revision===phoneConfigRevision&&lastPhoneReceipt===null){
   lastPhoneReceipt=saved.at;updateStatus();
  }
 }catch{}
}
async function rememberPhoneReceipt(at,testId,revision){
 try{
  const route=await receiptRoute();
  if(route&&phoneVerified&&phoneTestId===testId&&phoneConfigRevision===revision){
   receiptStore().setItem(receiptKey,JSON.stringify({route,at}));
  }
 }catch{}
}
function resetPhoneVerification(message){
 deliveryContextEpoch++;phoneConfigRevision++;soundLoadEpoch++;clearPhoneReceipt();phoneVerified=false;testedTopic=null;phoneTestId=null;dispatcher.mutePending('phone');privatePhoneRoutes.clear();
 if(testTimer){clearInterval(testTimer);testTimer=null;$('delayedPhone').textContent='Test in 10 seconds';}
 $('phoneConfirmed').checked=false;$('phoneConfirmed').disabled=true;$('phoneState').textContent=message;$('loadPhoneSounds').disabled=false;
 updateStatus();
}
function inputPushoverConfig(){return {token:$('pushoverToken').value.trim(),user:$('pushoverUser').value.trim(),device:$('pushoverDevice').value.trim(),sound:$('phoneSound').value,remember:$('rememberPushover').checked};}
function fillPhoneSounds(chosen=pushoverConfig.sound){
 const select=$('phoneSound');select.replaceChildren();const values={...PushoverSounds,...pushoverSoundCatalog};
 if(chosen&&!Object.hasOwn(values,chosen))values[chosen]='Saved custom sound · '+chosen;
 for(const[value,label]of Object.entries(values)){const option=document.createElement('option');option.value=value;option.textContent=label;select.append(option);}select.value=chosen;
}
function updatePhoneProvider(){
 const custom=settings.phoneProvider==='pushover';$('phoneProvider').value=custom?'pushover':'ntfy';$('pushoverSetup').hidden=!custom&&!!pushoverEndpoint;$('pairDetails').hidden=custom;$('pushoverProviderOption').disabled=!pushoverEndpoint;
 $('pushoverUnavailable').hidden=!!pushoverEndpoint;$('pushoverFields').hidden=!pushoverEndpoint;
 $('phoneProviderHelp').textContent=custom?'Pushover sends this alert with your selected iPhone sound. Service acceptance is separate from hearing it on your locked phone.':'Your existing ntfy pairing is kept. A custom iPhone tone requires the optional Pushover route.';
}
function savePhoneSetup(){
 const value=inputPushoverConfig(),problem=validatePushoverConfig(value);if(problem){$('phoneSetupStatus').textContent=problem;return false;}
 try{pushoverConfig=savePushoverConfig(value);resetPhoneVerification('Sound setup changed · test phone');$('phoneSetupStatus').textContent='Phone setup saved'+(value.remember?' on this private browser.':' for this browser session.')+' Send a locked-phone test.';return true;}
 catch{$('phoneSetupStatus').textContent='Browser storage is unavailable. The setup was not saved.';return false;}
}
async function loadPhoneSounds(){
 const value=inputPushoverConfig(),problem=validatePushoverConfig(value,{soundsOnly:true});if(problem){$('phoneSetupStatus').textContent=problem;return;}
 const ticket=++soundLoadEpoch;$('loadPhoneSounds').disabled=true;$('phoneSetupStatus').textContent='Loading the sounds in your Pushover account…';
 try{const result=await requestPushover(pushoverEndpoint,{operation:'sounds',token:value.token});if(ticket!==soundLoadEpoch||value.token!==$('pushoverToken').value.trim())return;pushoverSoundCatalog={...PushoverSounds,...result.sounds};fillPhoneSounds(value.sound);$('phoneSetupStatus').textContent='Sounds loaded. Choose your tone, then Save phone setup.';}
 catch(error){if(ticket===soundLoadEpoch)$('phoneSetupStatus').textContent=error.message;}
 finally{if(ticket===soundLoadEpoch)$('loadPhoneSounds').disabled=false;}
}
function loadTopic(){let value;try{value=localStorage.getItem(topicKey);}catch{}if(topicPattern.test(value||''))return value;value='queue-'+Array.from(crypto.getRandomValues(new Uint8Array(18)),b=>b.toString(16).padStart(2,'0')).join('');try{localStorage.setItem(topicKey,value);}catch{}return value;}
function updatePairing(){const valid=topicPattern.test(topic());if(valid)$('subscribe').href='https://ntfy.sh/'+topic();else $('subscribe').removeAttribute('href');if(valid&&$('pairDetails').open){try{renderPairingCode($('pairCode'),topic());}catch{$('testResult').textContent='Use the topic field for manual pairing.';}}}
function describeArea(area){return area?`${Math.round(area.width)} × ${Math.round(area.height)} px · X ${Math.round(area.x)}, Y ${Math.round(area.y)}`:'No active area';}
function updateCrop(){
 $('currentArea').textContent=describeArea(picker.current)+(picker.current&&areaEpoch!==captureEpoch?' · confirm for this source':'');
 $('proposedArea').textContent=picker.proposed?describeArea(picker.proposed):'No pending edit';
 $('applyArea').disabled=!validCrop(picker.proposed,picker.width,picker.height)||!stream;$('cancelArea').disabled=!picker.proposed;$('resetArea').disabled=!stream;
 const a=picker.proposed||picker.current;for(const [id,key]of [['cropX','x'],['cropY','y'],['cropWidth','width'],['cropHeight','height']])if(document.activeElement!==$(id))$(id).value=a?Math.round(a[key]):'';
 updateStatus();
}
const picker=new CropEditor({canvas:$('preview'),viewport:$('previewViewport'),onChange:updateCrop,onApply(area,{remember}){
 activeDimensions={width:source.videoWidth,height:source.videoHeight};areaEpoch=captureEpoch;captureProblem='';
 session.discardReference();
 if(remember)try{localStorage.setItem(cropKey,JSON.stringify({area,width:picker.width,height:picker.height}));}catch{}
}});
function captureReady(){const track=stream?.getVideoTracks()[0];return !sourceTransition&&!!track&&track.readyState==='live'&&!track.muted&&!source.paused&&source.readyState>=2&&source.videoWidth>0&&source.videoHeight>0;}
function validActiveArea(){return areaEpoch===captureEpoch&&activeDimensions?.width===source.videoWidth&&activeDimensions?.height===source.videoHeight&&validCrop(picker.current,source.videoWidth,source.videoHeight);}
function readSample(){
 if(!captureReady()||!validActiveArea())return null;const a=picker.current;
 // Analyze source pixels without shrinking a small icon into the background.
 const width=Math.max(4,Math.round(a.width)),height=Math.max(4,Math.round(a.height));
 if(sampleCanvas.width!==width||sampleCanvas.height!==height){sampleCanvas.width=width;sampleCanvas.height=height;}
 pixels.drawImage(source,a.x,a.y,a.width,a.height,0,0,width,height);return {data:pixels.getImageData(0,0,width,height).data,width};
}
function setSourceArea(width,height,area){
 picker.configure(width,height);
 picker.propose(area||{x:0,y:0,width,height});
 picker.apply({remember:false});
}
function updateStatus(){
 if(!picker)return;
 const st=safeState();let title,detail;
 if(st.armed){
  if(st.health==='needs-owner'){title='Armed · monitor unavailable';detail='Another window may own monitoring. Restore this window or pause the other monitor.';}
  else if(st.health==='needs-source'){title='Armed · reconnect capture';detail='Select the queue window to resume monitoring.';}
  else if(st.health==='recovering'){title='Armed · waiting for live capture';detail=captureProblem||'Watching resumes when fresh, readable frames return.';}
  else if(st.health==='settling'){title='Preparing to watch';detail='Waiting for the shared queue to settle. Alerts start automatically when it is ready.';}
  else if(st.health==='background-limited'){title='Armed · background limited';detail='Return to the controller or compact monitor. Browser suspension can interrupt detection.';}
  else{title='Watching';detail=ringEventId?'Queue activity detected. Acknowledge the sound when ready.':'Watching the shared queue for screen changes.';}
 }else{title=startProblem?'Cannot start':st.health==='paused'?'Paused':'Stopped';detail=startProblem||(stream?'Choose Resume watching to continue.':'Start watching and share your queue window.');}
 $('statusText').textContent=title;$('statusDetail').textContent=detail;$('statusDot').className='status-dot '+(title==='Watching'?'live':st.armed?'warn':'');
 $('arm').textContent=st.armed?(stream?'Pause watching':'Reconnect screen'):stream?'Resume watching':'Start watching';$('arm').disabled=starting||connecting;$('stop').disabled=!stream&&!st.armed&&!connecting;
 $('watchActions').dataset.capturing=String(st.armed&&!!stream);
 $('pauseWatch').disabled=!st.armed;
 $('stopCapture').disabled=$('stop').disabled;
 $('quickPcState').textContent=!settings.pc||!settings.volume?'Muted':st.audio==='running'?'Sound ready':'Ready after Start or Test';
 $('quickPhoneState').textContent=!settings.phone?'Off':!navigator.onLine?'Offline':lastPhoneReceipt?'Last test confirmed':'Test needed';
 $('lastPhoneReceipt').hidden=!lastPhoneReceipt;
 $('lastPhoneReceipt').textContent=lastPhoneReceipt?'Last locked-phone test confirmed '+new Date(lastPhoneReceipt).toLocaleString()+'.':'';
 $('connect').textContent='Change shared window';$('connect').hidden=!stream;$('connect').disabled=starting||connecting;
 $('empty').hidden=!!stream;$('modeBadge').textContent=st.armed?(session.settling?'Preparing':'Armed'):stream?'Screen connected':'Not connected';
 $('eventCount').textContent=String(session.sequence);$('compactEvents').textContent=session.sequence+' changes';$('compactCapture').textContent=stream?'Capture connected':'No capture';
 $('captureHealth').textContent=captureProblem||(!stream?'Not connected':captureReady()?'Live source':'Temporarily unavailable');
 $('audioState').textContent=settings.pc?(audioHealth()==='running'?'Ready':audioHealth()==='suspended'?'Needs sound test':'Start or test to enable'):'Muted by you';
 $('wakeState').textContent=wakeState;$('deliveryState').textContent=deliveryStatus;document.title=(st.armed?'Armed · ':'')+'Queue Alert';
 $('diagnostics').textContent=`Processed ${processed.toLocaleString()} samples. Longest execution gap ${(longestGap/1000).toFixed(2)} s. Current capture ${source.videoWidth||0} × ${source.videoHeight||0}. Session ${startedAt?Math.floor((Date.now()-startedAt)/60000):0} min. Phone receipt is manually confirmed; no screen pixels are logged.`;
 announce();
}
function speechPhrase(){try{if(!settings.speak||!settings.phrase.trim()||!window.speechSynthesis)return;const voice=new SpeechSynthesisUtterance(settings.phrase.slice(0,160));voice.volume=Math.max(0,Math.min(1,settings.volume/100));speechSynthesis.speak(voice);}catch{log('Optional spoken phrase unavailable; the PC tone and watcher continue.');}}
function acknowledge(){stopChime();if(settings.speak)window.speechSynthesis?.cancel();ringEventId=null;ringEndsAt=0;$('ringFeedback').textContent='Current sound acknowledged. Monitoring and future alerts continue.';updateStatus();}
const dispatcher=new AlertDispatcher({
 pc(event){if(!settings.pc)return true;if(audioHealth()!=='running')throw Object.assign(new Error('PC audio needs a click on Test PC sound.'),{retryable:true});if(ringEventId&&Date.now()<ringEndsAt){ringEventId=event.id;return {accepted:true};}if(!startCallRing(settings.volume,settings.sound))return false;ringEventId=event.id;ringEndsAt=Date.now()+15000;speechPhrase();return {accepted:true};},
 async phone(event){if(!navigator.onLine)throw Object.assign(new Error('Offline. A fresh alert can retry when the connection returns.'),{retryable:true});if(event.phoneProvider==='pushover'){const config=privatePhoneRoutes.get(event.id);const problem=validatePushoverConfig(config);if(problem)throw Object.assign(new Error(problem),{code:'rejected'});return requestPushover(pushoverEndpoint,{operation:'notify',...config,remember:undefined,kind:event.test?'test':'call',testCode:event.testCode,eventId:event.id,title:event.title,message:event.message});}return sendNotification(event.topic,event.test?'test':'call',{testCode:event.testCode,eventId:event.id,title:event.title,message:event.message});},
 changed(record){
  const {event}=record;let context=deliveryContexts.get(record);
  if(!context){context={session:startEpoch,phone:deliveryContextEpoch,attempt:record.attempts.phone};deliveryContexts.set(record,context);}
  // A deliberate fresh retry starts in the current network context. Completion
  // of an older in-flight attempt cannot change newer session/pairing feedback.
  if(record.phone==='sending'&&record.attempts.phone>context.attempt&&!record.cancelled&&!record.cancelledOutputs?.includes('phone')&&context.session===startEpoch&&phoneContextCurrent(event)){context.phone=deliveryContextEpoch;context.attempt=record.attempts.phone;}
  const currentContext=!record.cancelled&&context.session===startEpoch&&context.phone===deliveryContextEpoch&&phoneContextCurrent(event);
  if(event.test){if(!currentContext||event.id!==phoneTestId)return;if(record.phone==='accepted'){$('testResult').textContent=`Test ${event.testCode} accepted by ${phoneProviderLabel(event)}. Look for that number on your locked phone.`;testedTopic=event.phoneProvider==='pushover'?'pushover:'+event.phoneRevision:event.topic;$('phoneConfirmed').disabled=false;}else if(['failed','unconfirmed','expired'].includes(record.phone))$('testResult').textContent=`Test ${event.testCode}: ${record.phoneError||record.phone}. Real monitoring continues.`;return;}
  const pc=record.pc==='accepted'?'PC dispatched':`PC ${record.pc}`,phone=record.phone==='accepted'?'phone accepted by '+phoneProviderLabel(event):`phone ${record.phone}`;
  const currentEvent=currentContext&&event.sequence>=lastDeliverySequence;
  if(currentEvent){lastDeliverySequence=event.sequence;deliveryStatus=`#${event.sequence} · ${pc} · ${phone}`;}
  if(!record.logged&&['accepted','failed','unconfirmed','muted','expired'].includes(record.phone)&&['accepted','failed','muted','expired'].includes(record.pc)){record.logged=true;log(`Activity #${event.sequence}: ${pc}; ${phone}.`,{id:event.id,pc:record.pc,phone:record.phone,pcMs:record.pcMs,phoneMs:record.phoneMs});}
  if(currentEvent&&!record.cancelledOutputs?.includes('phone')){
   if(record.phone==='unconfirmed')$('phoneState').textContent='Last delivery unconfirmed';
   else if(record.phone==='accepted'&&$('phoneState').textContent==='Last delivery unconfirmed')$('phoneState').textContent=phoneVerified?'Locked-phone test confirmed':'Last delivery accepted by '+phoneProviderLabel(event);
  }
  updateStatus();
 }
});
async function releaseWake(){const lock=wakeLock;wakeLock=null;if(lock&&!lock.released){try{await lock.release();}catch{}}if(!wakeLock)wakeState='Released';updateStatus();}
async function ensureWake(){
 if(!session.armed||!owner.owned||!settings.wake||document.hidden){if(wakeLock)await releaseWake();return;}
 if(wakeLock&&!wakeLock.released||wakePending)return;
 if(!navigator.wakeLock?.request){wakeState='Unavailable';updateStatus();return;}
 wakePending=true;try{const lock=await navigator.wakeLock.request('screen');if(!session.armed||!settings.wake||document.hidden){await lock.release();return;}wakeLock=lock;wakeState='Active';lock.addEventListener('release',()=>{if(wakeLock===lock){wakeLock=null;wakeState='Released';updateStatus();}});}catch{wakeState='Unavailable';}finally{wakePending=false;updateStatus();}
}
function cancelFrameClock(){if(frameCallbackId!==null&&source.cancelVideoFrameCallback)source.cancelVideoFrameCallback(frameCallbackId);frameCallbackId=null;}
function watchFrameClock(epoch=captureEpoch){if(!source.requestVideoFrameCallback)return;frameCallbackId=source.requestVideoFrameCallback(()=>{if(epoch!==captureEpoch||!stream)return;presentedFrame++;watchFrameClock(epoch);});}
function endSource(reason){
 cancelFrameClock();
 const old=stream;stream=null;captureEpoch++;areaEpoch=-1;source.srcObject=null;for(const track of old?.getTracks()||[])track.stop();
 captureProblem=reason;session.discardReference();session.setHealth('needs-source');log(reason);updateStatus();
}
function captureErrorMessage(error,embedded=window.parent!==window){
 const name=error?.name;
 if(name==='NotAllowedError')return 'No new screen was shared. The picker was cancelled, permission was denied, or browser/work policy blocked sharing.'+(embedded?' If the picker never opens, use the separate monitor window and choose its source directly.':' Click Start watching again and select Share.');
 if(name==='InvalidStateError')return 'Start or reconnect the watcher while this page is focused.'+(embedded?' If needed, open the separate monitor window and try there.':' Keep this page active until you select Share.');
 if(name==='NotReadableError')return 'The browser could not read the selected source. An operating-system or application restriction may be involved. Choose another supported window or check the permitted screen-sharing setup.';
 if(name==='NotFoundError')return 'No shareable screen or window was found. Open the queue window and choose the source again.';
 if(name==='AbortError')return 'Screen sharing could not be completed. Choose the source again when ready.';
 if(name==='SecurityError')return 'Screen capture is disabled by this browser or work policy. Use a screen-sharing arrangement permitted by your workplace.';
 if(name==='TypeError')return 'This browser did not accept the screen-sharing setup. Try this page in a current desktop Chrome or Edge window.';
 if(error?.message==='empty')return 'The selected source did not provide a readable video frame. Choose another screen or window.';
 return 'The selected source could not be opened. Choose the source again when ready.';
}
function showCaptureProblem(message){
 const node=$('captureProblem');
 if(node){node.textContent=message;node.hidden=!message;}
 if(!stream&&!session.armed){startProblem=message;updateStatus();}
}
async function connect(){
 if(connecting)return false;
 const policy=document.permissionsPolicy||document.featurePolicy;let blocked=false;
 try{blocked=typeof policy?.allowsFeature==='function'&&!policy.allowsFeature('display-capture');}catch{}
 if(blocked){const message='Screen capture is blocked by this page’s permissions policy.'+(window.parent!==window?' Open the separate Queue monitor window and choose its source there. Workplace policies still apply.':' Use a supported browser arrangement permitted by your workplace.');showCaptureProblem(message);log(message);return false;}
 if(!navigator.mediaDevices?.getDisplayMedia){const message='Screen capture is unavailable in this browser. Open the page in current desktop Chrome or Edge; workplace policies still apply.';showCaptureProblem(message);log(message);return false;}
 connecting=true;showCaptureProblem('');updateStatus();let chosen=null,staged=null;const beforeEpoch=captureEpoch;
 try{
  chosen=await navigator.mediaDevices.getDisplayMedia({video:{displaySurface:'window',cursor:'never',frameRate:{ideal:10,max:15}},audio:false,selfBrowserSurface:'exclude'});
  if(beforeEpoch!==captureEpoch){chosen.getTracks().forEach(t=>t.stop());return false;}
  staged=document.createElement('video');staged.muted=true;staged.playsInline=true;staged.srcObject=chosen;await staged.play();
  if(beforeEpoch!==captureEpoch){chosen.getTracks().forEach(t=>t.stop());return false;}
  if(!staged.videoWidth||!staged.videoHeight)throw new Error('empty');
  const old=stream;
  sourceTransition=true;source.srcObject=chosen;
  try{await source.play();}catch(error){source.srcObject=old;if(old)try{await source.play();}catch{}throw error;}
  if(beforeEpoch!==captureEpoch){chosen.getTracks().forEach(t=>t.stop());if(!stream)source.srcObject=null;return false;}
  cancelFrameClock();stream=chosen;captureEpoch++;areaEpoch=-1;activeDimensions=null;captureProblem='';startProblem='';
  staged.srcObject=null;for(const track of old?.getTracks()||[])track.stop();
  const track=chosen.getVideoTracks()[0];track.addEventListener('ended',()=>{if(stream===chosen)endSource('Capture ended. Choose the screen again; monitoring remains armed.');});
  track.addEventListener('mute',()=>{if(stream===chosen){captureProblem='Capture interrupted by the source.';session.discardReference();session.setHealth('recovering');updateStatus();}});
  track.addEventListener('unmute',()=>{if(stream===chosen){captureProblem='';void ensureWake();updateStatus();}});
  setSourceArea(source.videoWidth,source.videoHeight);lastFrameCount=null;presentedFrame=consumedFrame=0;lastFrameAt=Date.now();watchFrameClock();
  let saved;try{saved=JSON.parse(localStorage.getItem(cropKey)||'null');}catch{}
  $('reuseArea').hidden=!(saved?.width===picker.width&&saved?.height===picker.height&&validCrop(saved.area,picker.width,picker.height));
  log('Connected to the shared window. Watching uses its full area unless you choose a smaller region.');return true;
 }catch(error){if(chosen&&chosen!==stream)chosen.getTracks().forEach(t=>t.stop());if(beforeEpoch!==captureEpoch)return false;const message=captureErrorMessage(error)+(stream&&stream.getVideoTracks()[0]?.readyState==='live'?' Your existing source and area remain selected.':'');showCaptureProblem(message);log(message);return false;}
 finally{sourceTransition=false;if(staged)staged.srcObject=null;connecting=false;updateStatus();}
}
function pause(){
 if(!session.armed)return;
 starting=false;
 session.pause();acknowledge();dispatcher.cancelPending();owner.release();void releaseWake();log('Paused by you.'+(stream?' Capture retained.':''));updateStatus();
}
async function start(){
 if(starting||connecting)return;
 if(session.armed&&!stream){await connect();return;}
 if(session.armed){pause();return;}
 // The same user gesture unlocks audio and opens the browser's sharing picker.
 const audio=settings.pc?prepareChime().then(()=>true).catch(()=>false):Promise.resolve(false);const ticket=++startEpoch;starting=true;startProblem='';updateStatus();
 try{
  if(!stream&&!await connect())return;
  if(ticket!==startEpoch)return;
  const acquired=await owner.acquire();if(ticket!==startEpoch){owner.release();return;}if(!acquired){startProblem='Another VINORYX monitor owns capture. Pause it before starting this one.';return;}
  session.discardReference();session.arm();lastFrameCount=null;startedAt=Date.now();lastTick=performance.now();
  const audioReady=await audio;if(ticket!==startEpoch||!session.armed)return;if(settings.pc&&!audioReady)log('Watching continues. PC audio needs Test PC sound; phone output is independent.');
  log('Preparing to watch the shared queue.');void ensureWake();
 }catch(error){startProblem=error.message;owner.release();}
 finally{if(ticket===startEpoch)starting=false;updateStatus();}
}
function stop(){startEpoch++;phoneTestId=null;testedTopic=null;phoneVerified=false;$('phoneConfirmed').checked=false;$('phoneConfirmed').disabled=true;privatePhoneRoutes.clear();if(testTimer){clearInterval(testTimer);testTimer=null;$('delayedPhone').textContent='Test in 10 seconds';}starting=false;startProblem='';session.stop();dispatcher.cancelPending();owner.release();cancelFrameClock();acknowledge();void releaseWake();const old=stream;stream=null;captureEpoch++;areaEpoch=-1;for(const track of old?.getTracks()||[])track.stop();source.srcObject=null;picker.clear();captureProblem='';log('Capture stopped by you.');updateStatus();notifyParent('vinoryx-queue-stopped');}
function readFrameCount(){
 // A MediaStream playback clock can advance for minutes after its producer
 // stops. Prefer decoder data, including when presentation callbacks are
 // throttled in a hidden tab. Older browsers only expose playback time.
 const decoded=source.getVideoPlaybackQuality?.().totalVideoFrames;
 return Number.isFinite(decoded)?decoded:source.requestVideoFrameCallback?presentedFrame:source.currentTime;
}
function tick(){
 const perf=performance.now(),now=Date.now(),gap=perf-lastTick;lastTick=perf;longestGap=Math.max(longestGap,gap);
 if(ringEventId&&now>=ringEndsAt){ringEventId=null;ringEndsAt=0;}
 dispatcher.flush();
 if(!stream)return;
 const track=stream.getVideoTracks()[0];if(!track||track.readyState!=='live'){endSource('Capture ended. Reconnect the source.');return;}
 if(!captureReady()){if(!sourceTransition)session.discardReference();session.setHealth('recovering');return;}
 if(source.videoWidth!==picker.width||source.videoHeight!==picker.height){
  // The same captured surface resized. Preserve the relative bounds and seed
  // from its first new frame so resizing alone cannot generate a deal alert.
  const width=source.videoWidth,height=source.videoHeight,old=picker.current;
  if(width<4||height<4)return;
  let area;
  if(old&&picker.width&&picker.height){
   const x=Math.min(width-4,Math.round(old.x*width/picker.width));
   const y=Math.min(height-4,Math.round(old.y*height/picker.height));
   area={x,y,width:Math.min(width-x,Math.max(4,Math.round(old.width*width/picker.width))),height:Math.min(height-y,Math.max(4,Math.round(old.height*height/picker.height)))};
  }
  setSourceArea(width,height,area);return;
 }
 const frameCount=readFrameCount();
 const fresh=frameCount!==lastFrameCount||presentedFrame!==consumedFrame;
 if(fresh){lastFrameCount=frameCount;consumedFrame=presentedFrame;lastFrameAt=now;}
 if(gap>3500&&session.armed)log(`Browser execution resumed after ${(gap/1000).toFixed(1)} s. Activity during the gap is unknown.`,{gapMs:Math.round(gap)});
 if(now-lastFrameAt>10000){captureProblem='No new capture frame confirmed. Check the source preview.';session.setHealth('recovering');return;}
 if(captureProblem)captureProblem='';
 if($('areaEditor').open&&!document.body.classList.contains('compact'))picker.draw(source);
 if(!session.armed||!owner.owned||!validActiveArea())return;
 // Re-reading a frozen frame cannot establish either a baseline or a change.
 if(!fresh)return;
 const frame=readSample();if(!frame)return;
 const wasSettling=session.settling, area=picker.current;
 if(wasSettling && area.width===source.videoWidth && area.height===source.videoHeight && isBlankSurface(frame.data)){
  session.discardReference();return;
 }
 processed++;$('lastFrame').textContent=new Date(now).toLocaleTimeString();
 const event=session.sample(frame.data,frame.width,now,perf);$('change').textContent=session.lastDifference?session.lastDifference.changed.toLocaleString()+' px':'—';
 if(wasSettling&&!session.settling){log('Queue is ready. Watching for a change.');updateStatus();}
 if(event){
  // Generic metadata only; no crop coordinates, frames, customer data or topic.
  window.dispatchEvent(new CustomEvent('vinoryx-queue-event',{detail:{id:event.id,detectedAt:event.detectedAt,test:false}}));
  notifyParent('vinoryx-queue-event',{detail:{id:event.id,detectedAt:event.detectedAt,test:false}});
  dispatcher.publish(preparePhoneEvent({...event,title:settings.phoneTitle,message:settings.phoneMessage}),{pc:settings.pc&&settings.volume>0,phone:settings.phone});
 }
}
setInterval(()=>{try{tick();}catch{captureProblem='Frame processing needs attention. Reconnect or reapply the area.';session.setHealth('recovering');updateStatus();}},100);
setInterval(()=>{updateStatus();if(session.armed)void ensureWake();},1000);

$('topic').value=loadTopic();$('chime').checked=!!settings.pc;$('phoneEnabled').checked=!!settings.phone;$('ringLevel').value=settings.volume;$('ringLevelValue').textContent=settings.volume+'%';$('sound').value=settings.sound;$('speak').checked=!!settings.speak;$('spokenPhrase').value=settings.phrase;$('wakeEnabled').checked=!!settings.wake;$('sensitivity').value=settings.sensitivity;session.sensitivity=settings.sensitivity;$('phoneTitle').value=settings.phoneTitle;$('phoneMessage').value=settings.phoneMessage;$('phoneRoute').value=settings.phoneRoute;
settings.phoneProvider=settings.phoneProvider==='pushover'&&pushoverEndpoint?'pushover':'ntfy';$('pushoverToken').value=pushoverConfig.token;$('pushoverUser').value=pushoverConfig.user;$('pushoverDevice').value=pushoverConfig.device;$('rememberPushover').checked=pushoverConfig.remember;fillPhoneSounds();updatePhoneProvider();
function theme(value){settings.theme=value==='light'?'light':'dark';document.body.dataset.theme=settings.theme;$('themeToggle').textContent=settings.theme==='dark'?'Light':'Dark';storeSettings();}
theme(settings.theme);$('themeToggle').addEventListener('click',()=>theme(settings.theme==='dark'?'light':'dark'));
$('connect').addEventListener('click',()=>void connect());
$('arm').addEventListener('click',()=>void start());
$('pauseWatch').addEventListener('click',pause);
for(const id of ['stop','stopCapture'])$(id).addEventListener('click',stop);
$('quickAcknowledge').addEventListener('click',acknowledge);
$('quickTest').addEventListener('click',()=>$('testChime').click());
$('quickPhone').addEventListener('click',()=>{
 $('phonePanel').open=true;
 if(settings.phoneProvider==='ntfy'){$('pairDetails').open=true;updatePairing();}
 $('phonePanel').querySelector('summary')?.focus();
});
$('phonePanel').addEventListener('toggle',()=>$('quickPhone').setAttribute('aria-expanded',String($('phonePanel').open)));
$('quickArea').addEventListener('click',()=>{
 $('advanced').open=true;
 $('areaEditor').open=true;
 $('areaEditor').querySelector('summary')?.focus();
});
$('areaEditor').addEventListener('toggle',()=>$('quickArea').setAttribute('aria-expanded',String($('areaEditor').open&&$('advanced').open)));
$('advanced').addEventListener('toggle',()=>$('quickArea').setAttribute('aria-expanded',String($('areaEditor').open&&$('advanced').open)));
$('applyArea').addEventListener('click',()=>{picker.apply();});$('cancelArea').addEventListener('click',()=>picker.cancel());$('resetArea').addEventListener('click',()=>picker.reset());
$('reuseArea').addEventListener('click',()=>{try{const saved=JSON.parse(localStorage.getItem(cropKey));if(saved.width===picker.width&&saved.height===picker.height)picker.propose(saved.area);}catch{}});
for(const id of ['cropX','cropY','cropWidth','cropHeight'])$(id).addEventListener('input',()=>picker.propose({x:Number($('cropX').value),y:Number($('cropY').value),width:Number($('cropWidth').value),height:Number($('cropHeight').value)}));
$('fit').addEventListener('click',()=>{picker.setZoom(1,'fit');$('zoom').value=1;$('zoomValue').textContent='Fit';});$('actual').addEventListener('click',()=>{picker.setZoom(1,'actual');$('zoom').value=1;$('zoomValue').textContent='100%';});
$('zoom').addEventListener('input',()=>{picker.setZoom($('zoom').value);$('zoomValue').textContent=$('zoom').value+'×';});$('pan').addEventListener('click',()=>{picker.pan=!picker.pan;$('pan').setAttribute('aria-pressed',String(picker.pan));});
$('areaEditor').addEventListener('toggle',()=>{
 const panel=document.querySelector('.source-panel');
 if($('areaEditor').open){picker.resize();if(captureReady())picker.draw(source);}
 else if(panel.classList.contains('expanded'))$('expand').click();
});
$('expand').addEventListener('click',()=>{const panel=document.querySelector('.source-panel'),expanded=panel.classList.toggle('expanded');$('expand').textContent=expanded?'Reduce preview':'Expand preview';notifyParent('vinoryx-queue-expand',{expanded});requestAnimationFrame(()=>picker.resize());});
new ResizeObserver(()=>picker.resize()).observe($('previewViewport'));
function compact(value){document.body.classList.toggle('compact',!!value);notifyParent('vinoryx-queue-compact',{compact:!!value});updateStatus();}
$('compactToggle').addEventListener('click',()=>compact(true));$('restore').addEventListener('click',()=>compact(false));
$('silenceChime').addEventListener('click',acknowledge);$('compactSilence').addEventListener('click',acknowledge);
$('testChime').addEventListener('click',async()=>{try{await prepareChime();if(!ringEventId)previewChime(settings.volume,settings.sound);$('ringFeedback').textContent=ringEventId?'A real alert is ringing; its sound takes priority over this test.':'PC sound test played. Confirm it on your speakers or headset.';dispatcher.flush();}catch(error){$('ringFeedback').textContent=error.message;}updateStatus();});
for(const [id,key] of [['chime','pc'],['phoneEnabled','phone'],['speak','speak'],['wakeEnabled','wake']])$(id).addEventListener('change',()=>{settings[key]=$(id).checked;storeSettings();if(['pc','phone'].includes(key)&&!settings[key])dispatcher.mutePending(key);if(id==='chime'&&!settings.pc)acknowledge();if(id==='wakeEnabled')settings.wake?void ensureWake():void releaseWake();updateStatus();});
for(const [id,key]of [['sound','sound'],['spokenPhrase','phrase'],['phoneTitle','phoneTitle'],['phoneMessage','phoneMessage'],['phoneRoute','phoneRoute'],['sensitivity','sensitivity']])$(id).addEventListener('change',()=>{settings[key]=$(id).value;session.sensitivity=settings.sensitivity;if(id==='phoneRoute')resetPhoneVerification('Route changed · test phone');storeSettings();});
$('ringLevel').addEventListener('input',()=>{settings.volume=Number($('ringLevel').value);$('ringLevelValue').textContent=settings.volume+'%';storeSettings();if(settings.volume===0)acknowledge();});
$('topic').addEventListener('change',()=>{resetPhoneVerification('Pairing changed · test phone');if(topicPattern.test(topic()))try{localStorage.setItem(topicKey,topic());}catch{}updatePairing();});
$('pairDetails').addEventListener('toggle',updatePairing);$('showTopic').addEventListener('click',()=>{const show=$('topic').type==='password';$('topic').type=show?'text':'password';$('showTopic').textContent=show?'Hide':'Show';});
$('copyTopic').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(topic());$('testResult').textContent='Topic copied. Keep it private.';}catch{$('topic').type='text';$('topic').select();$('testResult').textContent='Press Ctrl+C to copy the selected topic.';}});
function testPhone(){if(settings.phoneProvider==='pushover'){const problem=!pushoverEndpoint?'Open signed-in Controller Home to set up your custom iPhone sound.':validatePushoverConfig(pushoverConfig);if(problem){$('testResult').textContent=problem;return;}}else if(!topicPattern.test(topic())){$('testResult').textContent='Enter a valid existing topic before testing.';return;}const code=String(crypto.getRandomValues(new Uint16Array(1))[0]%10000).padStart(4,'0');const event=preparePhoneEvent({id:'test-'+crypto.randomUUID(),test:true,testCode:code,detectedAt:Date.now()});phoneTestId=event.id;phoneVerified=false;testedTopic=null;$('phoneConfirmed').checked=false;$('phoneConfirmed').disabled=true;$('testResult').textContent='Sending test '+code+'. Real monitoring continues.';$('phoneState').textContent='Check current test';dispatcher.publish(event,{pc:false,phone:true});log('Phone test requested. It is not counted as detected activity.');}
$('phoneProvider').addEventListener('change',()=>{settings.phoneProvider=$('phoneProvider').value==='pushover'&&pushoverEndpoint?'pushover':'ntfy';resetPhoneVerification('Phone delivery changed · test phone');storeSettings();updatePhoneProvider();});
$('savePushover').addEventListener('click',savePhoneSetup);$('loadPhoneSounds').addEventListener('click',()=>void loadPhoneSounds());
for(const id of ['pushoverToken','pushoverUser','pushoverDevice'])$(id).addEventListener('input',()=>{soundLoadEpoch++;$('loadPhoneSounds').disabled=false;$('phoneSetupStatus').textContent='Save phone setup to apply these changes.';});
$('phoneSound').addEventListener('change',()=>{const value=inputPushoverConfig();if(!validatePushoverConfig(value))savePhoneSetup();else $('phoneSetupStatus').textContent='Enter your keys, then Save phone setup.';});
$('rememberPushover').addEventListener('change',()=>{$('phoneSetupStatus').textContent='Save phone setup to apply this storage choice.';});
$('forgetPushover').addEventListener('click',()=>{try{pushoverConfig=clearPushoverConfig();$('pushoverToken').value='';$('pushoverUser').value='';$('pushoverDevice').value='';$('rememberPushover').checked=false;pushoverSoundCatalog={...PushoverSounds};fillPhoneSounds();resetPhoneVerification('Pushover keys removed');$('phoneSetupStatus').textContent='Keys removed from this browser. Existing ntfy pairing is unchanged.';}catch{$('phoneSetupStatus').textContent='Could not clear browser storage. Check browser settings.';}});
$('testPhone').addEventListener('click',testPhone);$('delayedPhone').addEventListener('click',()=>{if(testTimer){clearInterval(testTimer);testTimer=null;$('delayedPhone').textContent='Test in 10 seconds';return;}const until=Date.now()+10000;testTimer=setInterval(()=>{const remain=Math.ceil((until-Date.now())/1000);$('delayedPhone').textContent='Cancel test ('+remain+' s)';if(remain<=0){clearInterval(testTimer);testTimer=null;$('delayedPhone').textContent='Test in 10 seconds';testPhone();}},200);});
$('phoneConfirmed').addEventListener('change',()=>{
 phoneVerified=$('phoneConfirmed').checked&&testedTopic===(settings.phoneProvider==='pushover'?'pushover:'+phoneConfigRevision:topic())&&!!phoneTestId;
 if(phoneVerified){
  lastPhoneReceipt=Date.now();void rememberPhoneReceipt(lastPhoneReceipt,phoneTestId,phoneConfigRevision);
 }else clearPhoneReceipt();
 $('phoneState').textContent=phoneVerified?'Locked-phone test confirmed':'Not yet confirmed';
 log(phoneVerified?'You confirmed seeing and hearing the current test on your locked phone.':'Phone test confirmation cleared.');
 updateStatus();
});
$('clearLog').addEventListener('click',()=>{$('log').replaceChildren();});$('downloadLog').addEventListener('click',()=>{const data={queueBuild:globalThis.VXQueueBuild||'standalone',state:safeState(),processed,longestGapMs:Math.round(longestGap),startedAt,entries:diagnosticEntries};const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='vinoryx-queue-diagnostics.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
document.addEventListener('visibilitychange',()=>{if(document.hidden){void releaseWake();if(session.armed)log('Page moved to the background. Armed intent retained; browser scheduling may be limited.');}else{void ensureWake();dispatcher.flush();}updateStatus();});
window.addEventListener('online',()=>{deliveryContextEpoch++;log('Connection restored. Only still-fresh failed alerts can retry.');dispatcher.flush();updateStatus();});window.addEventListener('offline',()=>{deliveryContextEpoch++;log('Offline. Local capture and PC alerts remain independent of phone delivery.');updateStatus();});
window.addEventListener('pagehide',()=>{owner.release();session.setHealth('needs-owner');void releaseWake();});
window.addEventListener('pageshow',async()=>{if(!session.armed||owner.owned)return;const ticket=startEpoch;const acquired=await owner.acquire();if(ticket!==startEpoch||!session.armed){owner.release();return;}if(acquired){session.discardReference();void ensureWake();}updateStatus();});
window.addEventListener('message',event=>{const workspace=window.parent!==window&&(event.source===window.parent||event.source===window.parent.parent);if(!workspace||(location.origin!=='null'&&event.origin!==location.origin))return;const data=event.data;if(data?.type==='vinoryx-queue-stop')stop();if(data?.type==='vinoryx-queue-compact')compact(data.compact);if(data?.type==='vinoryx-queue-theme')theme(data.theme);if(data?.type==='vinoryx-queue-acknowledge')acknowledge();});
window.VXQueueControl=Object.freeze({stop,state:safeState,acknowledge,compact,theme});updatePairing();updateCrop();updateStatus();void readPhoneReceipt();
