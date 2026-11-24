import test from 'node:test';
import assert from 'node:assert/strict';
import {ActivitySession,frameDifference} from '../protected/queue/activity-session.mjs';
import {AlertDispatcher} from '../protected/queue/dispatch.mjs';
import {validCrop,sourcePoint,nudgeCrop} from '../protected/queue/crop-editor.mjs';

const settle=()=>new Promise(resolve=>setImmediate(resolve));
function blank(width=1024,height=512){const frame=new Uint8ClampedArray(width*height*4);for(let n=3;n<frame.length;n+=4)frame[n]=255;return frame;}
function paint(frame,width,x,y,w,h,value=255){for(let row=y;row<y+h;row++)for(let col=x;col<x+w;col++){const n=(row*width+col)*4;frame[n]=value;frame[n+1]=value;frame[n+2]=value;}return frame;}
function monitor(width=320,height=180){let count=0;const session=new ActivitySession({id:()=>`synthetic-${++count}`}),frame=blank(width,height);session.setReference(frame,width);session.arm();return{session,frame,width};}

test('native large-crop localized change is not sensitive to orientation or tile alignment',()=>{
 const width=1024,base=blank(width,512);
 for(const [label,x,y,w,h] of [['horizontal',100,100,3,1],['vertical',100,100,1,3],['horizontal boundary',15,100,3,1],['four-tile corner',15,15,2,2]]){
  const frame=paint(base.slice(),width,x,y,w,h);
  assert.equal(frameDifference(frame,base,width,'high').significant,true,label);
 }
});

test('sustained Ready changes and new offers do not require an empty reset', () => {
  const {session, frame, width} = monitor();
  let now = 1000;
  function heldChange(x, y, w, h, value) {
    paint(frame, width, x, y, w, h, value);
    let event = null;
    for (let n = 0; n < 6; n++) {
      const result = session.sample(frame, width, now);
      if (n === 0) assert.equal(result, null, 'A single sample is not confirmed activity');
      if (result) {
        assert.equal(event, null, 'Each sustained change produces one event');
        event = result;
      }
      now += 100;
    }
    assert.ok(event);
    return event.id;
  }
  const ids = [
    heldChange(20, 20, 8, 5, 255), heldChange(20, 20, 8, 5, 0),
    heldChange(200, 30, 6, 6, 255), heldChange(50, 120, 12, 4, 255),
    heldChange(20, 20, 8, 5, 255)
  ];
  assert.equal(new Set(ids).size, 5);
  for (let n = 0; n < 30; n++) assert.equal(session.sample(frame, width, now + n * 100), null);
  assert.equal(session.state().events, 5);
  assert.equal(session.state().armed, true);
});

test('one-frame flashes are silent and gradual changes are confirmed against the last valid reference', () => {
  const {session, frame, width} = monitor();
  paint(frame, width, 30, 40, 5, 4);
  assert.equal(session.sample(frame, width, 100), null);
  paint(frame, width, 30, 40, 5, 4, 0);
  assert.equal(session.sample(frame, width, 200), null);
  assert.equal(session.state().events, 0);
  let gradual = null;
  for (let value = 1; value <= 32 && !gradual; value++) {
    paint(frame, width, 80, 90, 4, 4, value);
    gradual = session.sample(frame, width, 300 + value * 100);
  }
  assert.ok(gradual, 'Small cumulative updates must be recognized against the last valid reference');
  assert.equal(session.state().events, 1);
  session.pause();
  paint(frame, width, 10, 10, 8, 8);
  assert.equal(session.sample(frame, width, 9000), null);
  session.setReference(frame, width);
  session.arm();
  assert.equal(session.sample(frame, width, 9100), null);
  assert.equal(session.state().events, 1);
});

test('one output failing does not block the other or later real activity; duplicate identities do not redeliver',async()=>{
 let now=1000,pc=0,phone=0;
 const dispatcher=new AlertDispatcher({now:()=>now,pc:()=>{pc++;throw new Error('synthetic PC unavailable');},phone:async()=>{phone++;return{receiptId:'mock-receipt'};}});
 const a={id:'activity-a',detectedAt:1000,test:false};dispatcher.publish(a);dispatcher.publish(a);await settle();
 assert.equal(pc,1);assert.equal(phone,1);assert.equal(dispatcher.records.get(a.id).phone,'accepted');
 now=2000;dispatcher.publish({id:'test-a',detectedAt:now,test:true},{pc:false,phone:true});dispatcher.publish({id:'activity-b',detectedAt:now,test:false});await settle();
 assert.equal(phone,3);assert.equal(pc,2);assert.equal(dispatcher.records.get('activity-b').phone,'accepted');
});

test('fresh explicitly retryable delivery recovers once and accepted outputs are never replayed',async()=>{
 let now=1000,pc=0,phone=0;
 const dispatcher=new AlertDispatcher({now:()=>now,retryMs:800,pc:()=>{pc++;return true;},phone:async()=>{phone++;if(phone===1)throw Object.assign(new Error('synthetic offline'),{retryable:true});return{receiptId:'mock-receipt'};}});
 dispatcher.publish({id:'activity-retry',detectedAt:now,test:false});await settle();assert.equal(pc,1);assert.equal(phone,1);
 now=1500;dispatcher.flush();await settle();assert.equal(phone,1);
 now=1900;dispatcher.flush();await settle();assert.equal(phone,2);assert.equal(dispatcher.records.get('activity-retry').phone,'accepted');assert.equal(pc,1);
 now=2100;dispatcher.flush();await settle();assert.equal(phone,2);
});

test('Stop cancellation prevents an in-flight retryable error from rearming delivery',async()=>{
 let now=1000,phone=0,rejectFirst;
 const dispatcher=new AlertDispatcher({now:()=>now,pc:()=>true,phone:()=>{phone++;return new Promise((_resolve,reject)=>{rejectFirst=reject;});}});
 dispatcher.publish({id:'activity-stop',detectedAt:now,test:false},{pc:false,phone:true});assert.equal(phone,1);
 dispatcher.cancelPending();rejectFirst(Object.assign(new Error('synthetic rate limit after Stop'),{retryable:true}));await settle();
 now=3000;dispatcher.flush();await settle();assert.equal(phone,1,'A result that arrives after Stop must not schedule another request');
});

test('an already stale event cannot obtain a new freshness window by being published late',async()=>{
 let now=20000,calls=0;
 const dispatcher=new AlertDispatcher({now:()=>now,freshMs:12000,pc:()=>{calls++;return true;},phone:async()=>{calls++;return{};}});
 dispatcher.publish({id:'stale-activity',detectedAt:0,test:false});await settle();assert.equal(calls,0);
});

test('scaled and letterboxed canvas coordinates map to source pixels and crop edits stay bounded',()=>{
 const portrait={left:170,top:60,width:360,height:640};
 assert.deepEqual(sourcePoint({clientX:350,clientY:380},portrait,1080,1920),{x:540,y:960});
 const zoomed={left:-30,top:15,width:720,height:1280};
 assert.deepEqual(sourcePoint({clientX:330,clientY:655},zoomed,1080,1920),{x:540,y:960});
 assert.deepEqual(sourcePoint({clientX:9999,clientY:-5},portrait,1080,1920),{x:1080,y:0});
 const area={x:1000,y:1850,width:80,height:70};assert.equal(validCrop(area,1080,1920),true);
 assert.deepEqual(nudgeCrop(area,100,100,1080,1920),area);
 assert.deepEqual(nudgeCrop(area,-5,-10,1080,1920),{x:995,y:1840,width:80,height:70});
 assert.deepEqual(nudgeCrop(area,-100,-100,1080,1920,true),{x:1000,y:1850,width:4,height:4});
 assert.equal(validCrop({...area,width:81},1080,1920),false);assert.equal(validCrop({x:NaN,y:0,width:10,height:10},1080,1920),false);
});

test('expired queued events do not consume phone slots ahead of a fresh real event',async()=>{
 let now=1000;const seen=[],release=[];
 const dispatcher=new AlertDispatcher({now:()=>now,freshMs:12000,pc:()=>true,phone:event=>{seen.push(event.id);return new Promise(resolve=>release.push(resolve));}});
 for(let n=0;n<18;n++)dispatcher.publish({id:'old-'+n,detectedAt:now,test:false},{pc:false,phone:true});
 assert.equal(seen.length,2,'phone concurrency should stay bounded while requests are in flight');
 now=20000;release[0]({receiptId:'old-a'});release[1]({receiptId:'old-b'});await settle();
 dispatcher.publish({id:'fresh-real',detectedAt:now,test:false},{pc:false,phone:true});await settle();
 assert.equal(seen.includes('fresh-real'),true,'already expired backlog must not delay a fresh event');
});

test('an uncertain provider result is not retried as a second notification',async()=>{
 let now=1000,calls=0;
 const dispatcher=new AlertDispatcher({now:()=>now,pc:()=>true,phone:async()=>{calls++;throw Object.assign(new Error('synthetic unknown receipt'),{code:'uncertain'});}});
 dispatcher.publish({id:'uncertain-event',detectedAt:now,test:false},{pc:false,phone:true});await settle();
 now=2000;dispatcher.flush();await settle();assert.equal(calls,1);assert.equal(dispatcher.records.get('uncertain-event').phone,'unconfirmed');
});
