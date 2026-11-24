// Optional iPhone sound delivery. ntfy remains the default and keeps its topic.
export const PushoverSounds = Object.freeze({
  '':'Use Pushover app default',pushover:'Pushover',bike:'Bike',bugle:'Bugle',cashregister:'Cash Register',classical:'Classical',cosmic:'Cosmic',falling:'Falling',gamelan:'Gamelan',incoming:'Incoming',intermission:'Intermission',magic:'Magic',mechanical:'Mechanical',pianobar:'Piano Bar',siren:'Siren',spacealarm:'Space Alarm',tugboat:'Tug Boat',alien:'Alien Alarm (long)',climb:'Climb (long)',persistent:'Persistent (long)',echo:'Pushover Echo (long)',updown:'Up Down (long)',vibrate:'Vibrate only',none:'Silent'
});
const secretKey = 'queue-alert-pushover-private-v1';
const validKey = value => typeof value === 'string' && /^[A-Za-z0-9]{30}$/.test(value);
const validSound = value => typeof value === 'string' && (!value || (/^[A-Za-z0-9_-]{1,80}$/.test(value) && !['__proto__','constructor','prototype'].includes(value)));
function normalize(value) {
  const v = value && typeof value === 'object' ? value : {};
  return {token:validKey(v.token)?v.token:'',user:validKey(v.user)?v.user:'',device:typeof v.device==='string'&&/^[A-Za-z0-9_-]{0,25}$/.test(v.device)?v.device:'',sound:validSound(v.sound)?v.sound:'incoming',remember:v.remember===true};
}
export function loadPushoverConfig({sessionStore=globalThis.sessionStorage,localStore=globalThis.localStorage}={}) {
  for (const store of [sessionStore,localStore]) try { const raw=store?.getItem(secretKey);if(raw)return normalize(JSON.parse(raw)); } catch (_) {}
  return normalize(null);
}
export function savePushoverConfig(config,{sessionStore=globalThis.sessionStorage,localStore=globalThis.localStorage}={}) {
  const normalized=normalize(config),raw=JSON.stringify(normalized);
  // The hosted Queue wrapper prefixes queue-alert-* for the signed-in account.
  if(normalized.remember){localStore?.setItem(secretKey,raw);sessionStore?.removeItem(secretKey);}
  else{sessionStore?.setItem(secretKey,raw);localStore?.removeItem(secretKey);}
  return normalized;
}
export function clearPushoverConfig({sessionStore=globalThis.sessionStorage,localStore=globalThis.localStorage}={}) {
  sessionStore?.removeItem(secretKey);localStore?.removeItem(secretKey);return normalize(null);
}
export function validatePushoverConfig(config,{soundsOnly=false}={}) {
  if(!validKey(config?.token))return 'Enter your 30-character Pushover application token.';
  if(!soundsOnly&&!validKey(config?.user))return 'Enter your 30-character Pushover user key.';
  if(typeof config?.device!=='string'||!/^[A-Za-z0-9_-]{0,25}$/.test(config.device))return 'Use the device name from Pushover, or leave it blank.';
  if(!validSound(config?.sound))return 'Choose a valid Pushover sound.';
  return '';
}
export async function requestPushover(endpoint,payload,{fetchImpl=globalThis.fetch,timeoutMs=7500}={}) {
  if(endpoint!=='/app/queue/pushover')throw Object.assign(new Error('Custom iPhone sounds are available inside signed-in Controller Home.'),{code:'rejected'});
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeoutMs);
  try{
    const response=await fetchImpl(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),credentials:'same-origin',cache:'no-store',referrerPolicy:'no-referrer',redirect:'error',signal:controller.signal});
    let result;try{result=await response.json();}catch{throw Object.assign(new Error('Phone delivery could not be confirmed. Check your phone before retrying.'),{code:'uncertain'});}
    if(!response.ok||!result?.ok){const code=['rejected','uncertain','rate-limited'].includes(result?.code)?result.code:response.status===401||response.status===403?'rejected':'uncertain';const message=code==='rejected'?'Check your signed-in Home access, Pushover keys and sound selection.':code==='rate-limited'?'Pushover reached a sending limit. Monitoring continues.':'Phone delivery could not be confirmed. Check your phone before retrying.';throw Object.assign(new Error(message),{code,retryable:false});}
    if(payload.operation==='sounds'){
      const sounds=Object.create(null);for(const[id,label]of Object.entries(result.sounds||{}).slice(0,250))if(validSound(id)&&id&&typeof label==='string')sounds[id]=label.slice(0,120);return {sounds};
    }
    if(result.accepted!==true)throw Object.assign(new Error('Phone delivery could not be confirmed. Check your phone.'),{code:'uncertain'});
    return {accepted:true,receiptId:typeof result.receiptId==='string'?result.receiptId:null};
  }catch(error){if(['rejected','uncertain','rate-limited'].includes(error?.code))throw error;throw Object.assign(new Error('Phone delivery could not be confirmed. Check your phone before retrying.'),{code:'uncertain',retryable:false});}
  finally{clearTimeout(timer);}
}
