// Execute the complete production app with its real state/crop/dispatch/ownership
// modules. Only browser and output boundaries are replaced; no notifications send.
import fs from 'node:fs';
import vm from 'node:vm';
import {webcrypto} from 'node:crypto';
import {ActivitySession as RealActivitySession} from '../../dist/activity-session.mjs';
import {AlertDispatcher as RealAlertDispatcher} from '../../dist/dispatch.mjs';
import {MonitorOwner as RealMonitorOwner} from '../../dist/owner-lock.mjs';
import {CropEditor,validCrop} from '../../dist/crop-editor.mjs';
import {PushoverSounds,loadPushoverConfig as readPhoneConfig,savePushoverConfig as writePhoneConfig,clearPushoverConfig as deletePhoneConfig,validatePushoverConfig} from '../../dist/phone-sound.mjs';

const app=fs.readFileSync(new URL('../../dist/app.mjs',import.meta.url),'utf8');
const html=fs.readFileSync(new URL('../../dist/index.html',import.meta.url),'utf8');
export const settle=()=>new Promise(resolve=>setImmediate(resolve));
export function deferred(){let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});return{promise,resolve,reject};}
export function blankFrame(width=64,height=32){const data=new Uint8ClampedArray(width*height*4);for(let i=3;i<data.length;i+=4)data[i]=255;return data;}
export function paint(stream,x,y,width=4,height=4,value=255){for(let row=y;row<y+height;row++)for(let col=x;col<x+width;col++){const i=(row*stream.width+col)*4;stream.frame[i]=stream.frame[i+1]=stream.frame[i+2]=value;}return stream;}

class Events{
 constructor(){this.listeners=new Map();}
 addEventListener(type,listener){if(!this.listeners.has(type))this.listeners.set(type,[]);this.listeners.get(type).push(listener);}
 removeEventListener(type,listener){this.listeners.set(type,(this.listeners.get(type)||[]).filter(x=>x!==listener));}
 dispatchEvent(event){if(!event.target)event.target=this;for(const listener of this.listeners.get(event.type)||[])listener.call(this,event);return true;}
 emit(type,detail={}){return this.dispatchEvent({type,preventDefault(){this.defaultPrevented=true;},...detail});}
}
export function createStream(width=64,height=32){
 const track=new Events();Object.assign(track,{readyState:'live',muted:false,stops:0,stop(){this.stops++;this.readyState='ended';}});
 return{width,height,frame:blankFrame(width,height),track,getTracks:()=>[track],getVideoTracks:()=>[track]};
}

export function createRuntime({storage={},sessionStorage={},depth=0,policy=true,pushoverEndpoint=''}={}){
 const h={now:100000,storage:new Map(Object.entries(storage)),writes:[],mediaCalls:[],phoneCalls:[],audioCalls:[],messages:[],events:[],timers:new Map(),frames:new Map(),nextTimer:0,nextFrame:0,ids:0};
 h.sessionStorage=new Map(Object.entries(sessionStorage));h.pushoverCalls=[];h.pushover=async()=>({accepted:true,receiptId:'mock-pushover-receipt'});
 h.nextStream=createStream();h.getDisplayMedia=async()=>h.nextStream;h.playVideo=async()=>{};
 h.phone=async()=>({accepted:true,receiptId:'isolated-receipt'});h.audio={state:'uninitialized',playing:false,fail:false};
 class Node extends Events{
  constructor(tag='div',id=''){super();this.tagName=tag.toUpperCase();this.id=id;this.children=[];this.attributes=new Map();this.style={};this.dataset={};this.className='';this.value='';this.textContent='';this.disabled=false;this.hidden=false;this.checked=false;this.open=false;this.width=64;this.height=32;this.clientWidth=960;this.clientHeight=540;this.scrollLeft=0;this.scrollTop=0;
   this.classList={contains:value=>this.className.split(/\s+/).includes(value),add:(...values)=>{this.className=[...new Set([...this.className.split(/\s+/),...values])].filter(Boolean).join(' ');},remove:(...values)=>{this.className=this.className.split(/\s+/).filter(value=>!values.includes(value)).join(' ');},toggle:(value,force)=>{const on=force??!this.classList.contains(value);this.classList[on?'add':'remove'](value);return on;}};
  }
  setAttribute(name,value){this.attributes.set(name,String(value));if(name==='class')this.className=String(value);}
  getAttribute(name){return this.attributes.get(name)??null;}
  removeAttribute(name){this.attributes.delete(name);delete this[name];}
  append(...nodes){for(const node of nodes){this.children.push(node);node.parentNode=this;}}
  prepend(node){this.children.unshift(node);node.parentNode=this;}
  replaceChildren(...nodes){this.children=[];this.append(...nodes);}
  remove(){if(this.parentNode)this.parentNode.children=this.parentNode.children.filter(n=>n!==this);}
  get lastChild(){return this.children.at(-1);}
  focus(){h.document.activeElement=this;}
  select(){this.focus();}
  click(){this.emit('click');}
  setPointerCapture(){}
  getBoundingClientRect(){return{left:0,top:0,width:parseFloat(this.style.width)||this.width,height:parseFloat(this.style.height)||this.height};}
 }
 class Canvas extends Node{
  constructor(id){super('canvas',id);this.context={drawImage:(...args)=>{this.drawArgs=args;},clearRect(){},save(){},restore(){},strokeRect(){},fillRect(){},getImageData:(_x,_y,width,height)=>{
   const [video,sx=0,sy=0]=this.drawArgs||[],stream=video?.srcObject,data=blankFrame(width,height);
   if(stream)for(let y=0;y<height;y++)for(let x=0;x<width;x++){const from=((Math.round(sy)+y)*stream.width+Math.round(sx)+x)*4;data.set(stream.frame.subarray(from,from+4),(y*width+x)*4);}
   return{data};
  }};}
  getContext(){return this.context;}
 }
 class Video extends Node{
  constructor(id){super('video',id);this.srcObject=null;this.paused=true;this.currentTime=0;this.readyState=4;}
  get videoWidth(){return this.srcObject?.width||0;}
  get videoHeight(){return this.srcObject?.height||0;}
  async play(){await h.playVideo(this);this.paused=false;}
  requestVideoFrameCallback(callback){const id=++h.nextFrame;h.frames.set(id,callback);return id;}
  cancelVideoFrameCallback(id){h.frames.delete(id);}
 }
 const node=(tag,id)=>tag==='canvas'?new Canvas(id):tag==='video'?new Video(id):new Node(tag,id);
 h.nodes=new Map();for(const match of html.matchAll(/<([a-z][a-z0-9-]*)\b[^>]*\bid="([^"]+)"[^>]*>/gi)){const value=node(match[1],match[2]);const type=match[0].match(/\btype="([^"]+)"/);if(type)value.type=type[1];h.nodes.set(match[2],value);}
 h.document=new Events();Object.assign(h.document,{hidden:false,activeElement:null,body:new Node('body'),title:'',getElementById:id=>{if(!h.nodes.has(id))throw new Error('Unknown DOM id '+id);return h.nodes.get(id);},createElement:tag=>node(tag),permissionsPolicy:{allowsFeature:()=>h.policy}});
 h.policy=policy;h.panel=new Node();h.panel.className='source-panel';h.document.querySelector=selector=>selector==='.source-panel'?h.panel:null;
 h.window=new Events();h.window.location={origin:'https://queue.example.test'};
 const ancestor=()=>({postMessage:(data,origin)=>h.messages.push({data,origin})});h.parent=depth?ancestor():h.window;h.grandparent=depth>1?ancestor():h.parent;h.parent.parent=h.grandparent;h.grandparent.parent=h.grandparent;h.window.parent=h.parent;
 const windowDispatch=h.window.dispatchEvent.bind(h.window);h.window.dispatchEvent=event=>{h.events.push(event);return windowDispatch(event);};
 let lockAvailable=true;h.ownerCalls=[];
 h.navigator={onLine:true,mediaDevices:{getDisplayMedia:options=>{h.mediaCalls.push(options);return h.getDisplayMedia(options);}},clipboard:{writeText:async()=>{}},locks:{request:async(name,options,callback)=>{h.ownerCalls.push({name,options});if(!lockAvailable)return callback(null);lockAvailable=false;try{return await callback({name});}finally{lockAvailable=true;}}}};
 class ActivitySession extends RealActivitySession{constructor(options={}){super({id:()=>`runtime-event-${++h.ids}`,...options});}}
 class AlertDispatcher extends RealAlertDispatcher{constructor(options){super({...options,now:()=>h.now});}}
 class MonitorOwner extends RealMonitorOwner{constructor(options){super({...options,locks:h.navigator.locks});}}
 class ClockDate extends Date{constructor(...args){super(...(args.length?args:[h.now]));}static now(){return h.now;}}
 const setTimer=(callback,delay)=>{const id=++h.nextTimer;h.timers.set(id,{callback,delay});return id;};
 const localStore={getItem:key=>h.storage.get(key)??null,setItem:(key,value)=>{h.writes.push([key,String(value)]);h.storage.set(key,String(value));},removeItem:key=>h.storage.delete(key)};
 const sessionStore={getItem:key=>h.sessionStorage.get(key)??null,setItem:(key,value)=>h.sessionStorage.set(key,String(value)),removeItem:key=>h.sessionStorage.delete(key)};
 const stores={localStore,sessionStore};
 h.context=vm.createContext({VXQueuePushoverEndpoint:pushoverEndpoint,sessionStorage:sessionStore,window:h.window,document:h.document,navigator:h.navigator,location:h.window.location,localStorage:{getItem:key=>h.storage.get(key)??null,setItem:(key,value)=>{h.writes.push([key,String(value)]);h.storage.set(key,String(value));}},crypto:webcrypto,ActivitySession,AlertDispatcher,MonitorOwner,CropEditor,validCrop,
  PushoverSounds,loadPushoverConfig:()=>readPhoneConfig(stores),savePushoverConfig:config=>writePhoneConfig(config,stores),clearPushoverConfig:()=>deletePhoneConfig(stores),validatePushoverConfig,requestPushover:async(...args)=>{h.pushoverCalls.push(args);return h.pushover(...args);},
  sendNotification:async(...args)=>{h.phoneCalls.push(args);return h.phone(...args);},renderPairingCode(){},prepareChime:()=>{h.audioCalls.push('prepare');if(h.audio.fail)return Promise.reject(Error('Synthetic audio unavailable'));h.audio.state='running';return Promise.resolve();},startCallRing:(volume,sound)=>{h.audioCalls.push(['ring',volume,sound]);h.audio.playing=true;return true;},previewChime:()=>{h.audioCalls.push('preview');return true;},stopChime:()=>{h.audioCalls.push('stop');h.audio.playing=false;},audioHealth:()=>h.audio.state,
  performance:{now:()=>h.now},Date:ClockDate,CustomEvent:class{constructor(type,{detail}={}){this.type=type;this.detail=detail;}},ResizeObserver:class{observe(){}},setInterval:setTimer,setTimeout:setTimer,clearInterval:id=>h.timers.delete(id),clearTimeout:id=>h.timers.delete(id),requestAnimationFrame:setTimer,URL,Blob,Uint8Array,Uint16Array,Uint8ClampedArray,console,
  fetch(){throw Error('Real network is forbidden in the runtime fixture');}
 });
 const withoutImports=app.replace(/^import\s[^\n]+;\s*$/gm,'');
 vm.runInContext(withoutImports+'\nglobalThis.__test={connect,start,stop,tick,theme,compact,acknowledge,testPhone,captureErrorMessage,readSample,safeState,session,picker,dispatcher,owner,state:()=>({stream,connecting,sourceTransition,settings,areaEpoch,captureEpoch,activeDimensions,phoneVerified,processed,diagnosticEntries})};',h.context,{filename:'dist/app.mjs'});
 h.api=h.context.__test;h.source=h.nodes.get('source');
 h.runFrame=(milliseconds=100,{newTimestamp=true,frameCallback=true}={})=>{h.now+=milliseconds;if(newTimestamp)h.source.currentTime+=milliseconds/1000;if(frameCallback){const callbacks=[...h.frames];h.frames.clear();for(const[,callback]of callbacks)callback(h.now,{});}h.api.tick();};
 h.apply=(area={x:0,y:0,width:h.source.videoWidth,height:h.source.videoHeight})=>{h.api.picker.propose(area);return h.api.picker.apply();};
 h.message=(source,data,origin=h.window.location.origin)=>h.window.emit('message',{source,data,origin});
 h.connectAndStart=async()=>{if(!await h.api.connect())throw Error('Fixture source failed');if(!h.apply())throw Error('Fixture crop failed');await h.api.start();await settle();return h.api.state().stream;};
 h.dispose=()=>{h.api.stop();h.timers.clear();h.frames.clear();};
 return h;
}
