import test from 'node:test';
import assert from 'node:assert/strict';
import {handlePushoverRelay} from '../lib/queue-pushover.mjs';
import {loadPushoverConfig,savePushoverConfig,clearPushoverConfig,validatePushoverConfig,requestPushover} from '../protected/queue/phone-sound.mjs';

const token='A'.repeat(30),user='B'.repeat(30);
const config={token,user,device:'work_iphone',sound:'vinoryx_queue',remember:false};
const notify={operation:'notify',...config,kind:'call',eventId:'event-1',title:'Queue Alert',message:'Check Zoom.'};
const response=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json'}});
const memory=()=>{const values=new Map();return{values,getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value),removeItem:key=>values.delete(key)};};

test('Pushover relay uses fixed POST destination, configured sound and generic payload',async()=>{
 let call;
 const reply=await handlePushoverRelay(notify,{fetchImpl:async(url,options)=>{call={url:String(url),options};return response({status:1,request:'receipt-test'});}});
 assert.equal(reply.status,200);assert.deepEqual(await reply.json(),{ok:true,accepted:true,receiptId:'receipt-test'});
 assert.equal(call.url,'https://api.pushover.net/1/messages.json');assert.equal(call.options.method,'POST');assert.equal(call.options.redirect,'error');assert.equal(call.options.credentials,'omit');
 const body=new URLSearchParams(call.options.body);assert.equal(body.get('token'),token);assert.equal(body.get('user'),user);assert.equal(body.get('sound'),'vinoryx_queue');assert.equal(body.get('device'),'work_iphone');assert.equal(body.get('priority'),'1');
 assert.equal(body.has('remember'),false);assert.equal(body.has('eventId'),false);assert.equal(body.has('url'),false);assert.equal(reply.headers.get('Cache-Control'),'no-store');
});

test('blank sound respects the Pushover app default; test title cannot be replaced with deal data',async()=>{
 let body;
 const result=await handlePushoverRelay({...notify,sound:'',device:'',kind:'test',testCode:'0428',title:'Ignore this',message:'Not sent'}, {fetchImpl:async(_url,options)=>{body=new URLSearchParams(options.body);return response({status:1});}});
 assert.equal(result.status,200);assert.equal(body.has('sound'),false);assert.equal(body.has('device'),false);assert.equal(body.get('title'),'Queue Alert · Phone test 0428');assert.match(body.get('message'),/locked phone/);assert.equal(body.get('message').includes('Not sent'),false);
});

test('sound catalogue filters prototype keys and renders only bounded text labels',async()=>{
 let sentUrl;
 const catalogue=JSON.parse('{"incoming":"Incoming","vinoryx_queue":"VINORYX tone","__proto__":"secret","constructor":"no","bad name":"no","valid":"<b>text only</b>"}');
 const reply=await handlePushoverRelay({operation:'sounds',token},{fetchImpl:async(url,options)=>{sentUrl=String(url);assert.equal(options.method,'GET');return response({status:1,sounds:catalogue});}});
 const body=await reply.json();assert.deepEqual(body.sounds,{incoming:'Incoming',vinoryx_queue:'VINORYX tone',valid:'<b>text only</b>'});assert.equal(new URL(sentUrl).origin,'https://api.pushover.net');assert.equal(new URL(sentUrl).searchParams.get('token'),token);assert.equal(JSON.stringify(body).includes(token),false);
});

test('invalid credentials, sound or operation never call the provider',async()=>{
 let calls=0;const fetchImpl=async()=>{calls++;throw Error('must not send');};
 for(const payload of [{...notify,token:'bad'},{...notify,user:'bad'},{...notify,sound:'../other'},{...notify,sound:'__proto__'},{...notify,device:'name,other'},{...notify,testCode:'1234'},{...notify,operation:'arbitrary'},{...notify,kind:'unsupported'},null,[]]){
  const reply=await handlePushoverRelay(payload,{fetchImpl});assert.equal(reply.status,400);assert.equal((await reply.json()).ok,false);
 }
 assert.equal(calls,0);
});

test('provider 4xx and ambiguous failures are safe and never automatically retryable',async()=>{
 for(const status of [400,401,403,429,500]){
  const reply=await handlePushoverRelay(notify,{fetchImpl:async()=>response({errors:[token,user]},status)});const body=await reply.json();assert.equal(body.ok,false);assert.equal(body.retryable,false);assert.equal(JSON.stringify(body).includes(token),false);assert.equal(JSON.stringify(body).includes(user),false);
 }
 const reply=await handlePushoverRelay(notify,{fetchImpl:async()=>{throw Error('https://api.pushover.net/?token='+token);}});const body=await reply.json();assert.equal(body.code,'uncertain');assert.equal(JSON.stringify(body).includes(token),false);
});

test('a status-0 receipt never counts as acceptance',async()=>{
 const reply=await handlePushoverRelay(notify,{fetchImpl:async()=>response({status:0,errors:['invalid '+token]})});assert.equal(reply.status,400);assert.equal((await reply.json()).ok,false);
});

test('missing or unknown provider status is uncertain, never rejected or retryable',async()=>{
 for(const result of [{},null,{status:2},{status:'1'}]){
  const reply=await handlePushoverRelay(notify,{fetchImpl:async()=>response(result)});
  assert.equal(reply.status,502);const body=await reply.json();assert.equal(body.ok,false);assert.equal(body.code,'uncertain');assert.equal(body.retryable,false);
 }
});

test('credentials default to session storage; explicit remember migrates and Forget clears both',()=>{
 const sessionStore=memory(),localStore=memory(),stores={sessionStore,localStore};
 savePushoverConfig(config,stores);assert.equal(localStore.values.size,0);assert.equal(sessionStore.values.size,1);assert.deepEqual(loadPushoverConfig(stores),config);
 savePushoverConfig({...config,remember:true},stores);assert.equal(sessionStore.values.size,0);assert.equal(localStore.values.size,1);assert.equal(loadPushoverConfig(stores).remember,true);
 savePushoverConfig(config,stores);assert.equal(localStore.values.size,0);assert.equal(sessionStore.values.size,1);
 clearPushoverConfig(stores);assert.equal(localStore.values.size,0);assert.equal(sessionStore.values.size,0);assert.equal(loadPushoverConfig(stores).token,'');
});

test('bad persisted values cannot turn into arbitrary destinations or sound keys',()=>{
 const sessionStore=memory();sessionStore.setItem('queue-alert-pushover-private-v1',JSON.stringify({token:'secret',user:'bad',device:'a,b',sound:'__proto__',remember:'yes',endpoint:'https://untrusted.invalid'}));
 const loaded=loadPushoverConfig({sessionStore,localStore:memory()});assert.deepEqual(loaded,{token:'',user:'',device:'',sound:'incoming',remember:false});assert.match(validatePushoverConfig(loaded),/application token/);assert.equal(validatePushoverConfig(config),'');
});

test('client uses same-origin POST only and does not expose provider error text',async()=>{
 let called=0;
 await assert.rejects(()=>requestPushover('https://untrusted.invalid',notify,{fetchImpl:async()=>{called++;}}),/Controller Home/);assert.equal(called,0);
 const result=await requestPushover('/app/queue/pushover',notify,{fetchImpl:async(url,options)=>{assert.equal(url,'/app/queue/pushover');assert.equal(options.method,'POST');assert.equal(options.credentials,'same-origin');assert.equal(options.redirect,'error');return response({ok:true,accepted:true,receiptId:'safe'});}});assert.deepEqual(result,{accepted:true,receiptId:'safe'});
 await assert.rejects(()=>requestPushover('/app/queue/pushover',notify,{fetchImpl:async()=>response({ok:false,code:'rejected',message:token},400)}),error=>error.code==='rejected'&&!error.message.includes(token));
});
