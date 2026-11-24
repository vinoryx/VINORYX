import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {adminView, membersView} from '../lib/console.mjs';

const require = createRequire(import.meta.url);
const {Document, Event} = require('./helpers/admin-dom.cjs');
const script = readFileSync(new URL('../public/admin-hub.js', import.meta.url), 'utf8');
const origin = 'https://vinoryx.example.test';
const testers = [{name:'Alex Reviewer',email:'alex@example.test'}, {name:'Jamie Tester',email:'jamie@example.test'}];
const expiry = Date.UTC(2026,10,25,18,0,0);
const token = 'a'.repeat(64);
const invite = {url:origin+'/invite#'+token,email:testers[0].email,expiresAt:expiry};
const member = (status='approved',extra={}) => ({user_id:'alex',email:testers[0].email,status,revision:3,requested_at:expiry-2000,updated_at:expiry-1000,betaEligible:true,...extra});
const roster = (first={}) => testers.map((person,i)=>({...person,member:null,invitation:null,...(i===0?first:{})}));
const view = (extra={}) => adminView({testers,roster:roster(),rows:[],counts:{all:0},...extra});
const decode = text => String(text).replace(/&(amp|lt|gt|quot|#39);/g, (_,key)=>({amp:'&',lt:'<',gt:'>',quot:'"','#39':"'"})[key]);

// The fixture executes the shipped enhancement against its server-rendered markup.
// FormData, parsing and focus are bounded DOM adapters, not a browser session.
function hydrate(document) {
  for (const node of document.querySelectorAll('*')) {
    for (const [key,value] of Object.entries(node.attrs)) node.setAttribute(key,decode(value));
    for (const [key,value] of Object.entries(node.dataset)) node.dataset[key]=decode(value);
    node.ownerDocument=document;
    if (node.tagName==='INPUT' || node.tagName==='BUTTON') node.value=node.getAttribute('value') || '';
    if (node.tagName==='SELECT') node.value=(node.querySelector('[selected]') || node.querySelector('option'))?.getAttribute('value') || '';
    if (!Object.hasOwn(node,'form')) Object.defineProperty(node,'form',{get(){return this.closest('form');}});
    node.select=function(){this.selected=true;this.setSelectionRange(0,this.value.length);};
    node.scrollIntoView=function(){this.scrolled=true;};
  }
  return document;
}
function parse(html) {
  const document=new Document();
  document.body.innerHTML=html.match(/<body[^>]*>([\s\S]*)<\/body>/)?.[1] || html;
  return hydrate(document);
}
const settle=()=>new Promise(resolve=>setImmediate(resolve));
function run({html=view(),fetchResult,clipboardFails=false,clipboardMissing=false,enhance=true}={}) {
  const document=parse(html),requests=[],copied=[],opened=[],locations=[],serialized=[],timers=new Map();
  let timerID=0;
  document.importNode=node=>{const wrapper=new Document();wrapper.body.append(node);hydrate(wrapper);for(const child of [node,...node.querySelectorAll('*')])child.ownerDocument=document;return node;};
  const location={href:origin+'/admin',origin};
  class FormData {
    constructor(form){
      serialized.push({submitDisabled:form.querySelector('button[type="submit"]')?.disabled});
      this.fields=form.querySelectorAll('input,select,textarea').filter(node=>node.name&&!node.disabled&&(node.type!=='checkbox'||node.checked)).map(node=>[node.name,node.value]);
    }
    append(name,value){this.fields.push([name,value]);}
    entries(){return this.fields.values();}
  }
  const window={location,screen:{availWidth:1440,availHeight:900},history:{replaceState(_state,_title,path){locations.push(path);}},
    AbortController, setTimeout(callback,delay){const id=++timerID;timers.set(id,{callback,delay});return id;}, clearTimeout(id){timers.delete(id);},
    FormData, DOMParser:class {parseFromString(html){return parse(html);}},
    fetch:async(url,options)=>{requests.push({url,options});return fetchResult?fetchResult(url,options):response(view());},
    open(...args){opened.push(args);return null;},
  };
  if(!enhance)delete window.DOMParser;
  const blockedStorage=new Proxy({}, {get(){throw new Error('Admin must not use persistent storage');}});
  const navigator={clipboard:clipboardMissing?undefined:{async writeText(value){if(clipboardFails)throw new Error('Denied');copied.push(value);}}};
  vm.runInNewContext(script,{document,window,navigator,URL,URLSearchParams,Promise,Set,console,localStorage:blockedStorage,sessionStorage:blockedStorage},{filename:'admin-hub.js'});
  return {document,window,requests,copied,opened,locations,serialized,timers,
    expire(){for(const timer of [...timers.values()])timer.callback();},
    find:selector=>document.querySelector(selector),
    submit(form,submitter=form.querySelector('button[type="submit"]')){const event=new Event('submit',{bubbles:true,submitter});form.dispatchEvent(event);return event;},
    click(node,properties={}){const event=new Event('click',{bubbles:true,button:0,...properties});node.dispatchEvent(event);return event;},
  };
}
function response(html,status=200,url=origin+'/admin'){return {status,ok:status>=200&&status<300,url,async text(){return html;}};}


test('configured people are visible before activation and the compact owner shell keeps all entry points',()=>{
  const html=view(),document=parse(html);
  assert.equal(document.querySelectorAll('.tester-card').length,2);
  assert.equal(document.querySelectorAll('[data-person-status="not_joined"]').length,2);
  for(const tester of testers){assert.ok(html.includes('<h3>'+tester.name+'</h3>'));assert.ok(html.includes(tester.email));}
  assert.doesNotMatch(html,/No members yet|Unused invitations|↗|→/);
  for(const path of ['/app','/admin/desktop','/showcase','/favicon.svg'])assert.ok(html.includes('href="'+path+'"'));
  assert.match(html,/Owner · CEO/);assert.match(html,/Download R5\.10\.9/);assert.match(html,/Admin hub · Nov 18, 2026/);
  assert.match(html,/Private site sharing and application membership are separate/);
  assert.ok(document.querySelector('[data-hub-refresh]'));
});

test('active and paused members receive membership actions, never dead invitation-create buttons',()=>{
  for(const status of ['approved','revoked','denied']){
    const document=parse(view({roster:roster({member:member(status)})}));
    const card=document.querySelector('.tester-card');
    assert.equal(card.querySelector('form[action="/admin/invites"]'),null,status);
    const action=card.querySelector('button[name="action"]');
    assert.equal(action.value,status==='approved'?'revoke':'approve');
    assert.match(action.textContent,status==='approved'?/Pause access/:status==='revoked'?/Resume access/:/Approve access/);
  }
  const pending=parse(view({roster:roster({member:member('pending')})})).querySelector('.tester-card');
  assert.equal(pending.querySelectorAll('form[action="/admin/membership"]').length,2);
});

test('invited people offer replacement/cancellation and actions retain current search and status',()=>{
  const back='/admin?status=invited&q=Alex';
  const document=parse(view({roster:roster({invitation:{id:'invite-1',email:testers[0].email,expires_at:expiry}}),q:'Alex',filter:'invited',returnTo:back}));
  assert.equal(document.querySelectorAll('.tester-card').length,1);
  const card=document.querySelector('.tester-card');assert.match(card.textContent,/Replace link/);assert.match(card.textContent,/Cancel invite/);
  for(const form of document.querySelectorAll('form[method="post"]'))assert.equal(form.querySelector('input[name="return_to"]').value,back);
  assert.equal(document.querySelector('[data-hub-refresh]').getAttribute('href'),back);
});

test('a created invitation stays immediately available even when its person leaves the current filtered view',()=>{
  const html=view({roster:roster({invitation:{id:'invite-1',expires_at:expiry}}),filter:'not_joined',q:'Alex',inviteCreated:invite});
  const document=parse(html);assert.ok(document.querySelector('#admin-hub #hub-invite-result'));
  assert.equal(document.querySelector('#hub-invite-url').value,invite.url);
  assert.equal(document.querySelectorAll('.tester-card').length,0);
  assert.match(document.querySelector('.hub-empty').textContent,/No people match this view/);
  assert.ok(html.indexOf('id="hub-invite-result"')<html.indexOf('class="hub-directory"'));
});

test('outside-beta records stay reviewable without approval or resume controls',()=>{
  for(const status of ['approved','revoked','pending']){
    const document=parse(view({rows:[member(status,{user_id:'outsider',email:'old@example.test',betaEligible:false})]}));
    const card=document.querySelectorAll('.tester-card').at(-1);assert.match(card.textContent,/Outside current beta/);
    assert.equal(card.querySelector('button[value="approve"]'),null);
    assert.equal(card.querySelector('form[action="/admin/invites"]'),null);
    if(status==='approved')assert.equal(card.querySelector('button[name="action"]').value,'revoke');
  }
});

test('all response values are escaped and expiration dates name the Chicago timezone',()=>{
  const html=view({roster:[{name:'<script>alert(1)</script>',email:'bad"@example.test',member:null,invitation:null}],inviteCreated:{...invite,email:'<img src=x>',url:'" autofocus onfocus="bad'},notices:[{kind:'error',message:'<script>bad</script>'}]});
  assert.doesNotMatch(html,/<script>alert|<img src=x|value="" autofocus/);assert.match(html,/&lt;script&gt;bad/);
  assert.match(html,/CST/);
  assert.match(view({inviteCreated:{...invite,expiresAt:Date.UTC(2026,6,2,12)}}),/CDT/);
});

test('only approved non-owner activation acknowledgement carries the receipt and versioned retry script',()=>{
  const args={user:{email:testers[0].email},status:'approved',owner:false,invitationActivated:true,invitationReceipt:'b'.repeat(32)};
  const html=membersView(args);assert.match(html,/id="invitation-activated" data-invitation-receipt="b{32}"/);
  assert.match(html,/\/invitations\.js\?v=20261118-admin/);assert.match(html,/href="\/showcase">Showcase/);
  for(const change of [{owner:true},{status:'pending'},{invitationActivated:false},{user:null}])assert.doesNotMatch(membersView({...args,...change}),/id="invitation-activated"/);
});

test('POST captures the clicked membership action before disabling, blocks duplicates, and replaces only the hub',async()=>{
  let release;
  const flow=run({html:view({roster:roster({member:member('revoked')})}),fetchResult:()=>new Promise(resolve=>{release=resolve;})});
  const form=flow.find('form[action="/admin/membership"]'),button=form.querySelector('button[type="submit"]');
  assert.equal(flow.submit(form,button).defaultPrevented,true);assert.equal(button.disabled,true);
  const sent=new URLSearchParams(flow.requests[0].options.body);
  assert.equal(sent.get('action'),'approve');assert.equal(sent.get('revision'),'3');assert.equal(sent.get('user_id'),'alex');
  assert.equal(flow.serialized[0].submitDisabled,false);
  assert.equal(flow.submit(form,button).defaultPrevented,true);assert.equal(flow.requests.length,1);
  const header=flow.find('.hub-header');
  release(response(view({roster:roster({member:member('approved')})})));await settle();
  assert.equal(flow.find('.hub-header'),header);assert.equal(form.isConnected,false);
  assert.match(flow.find('#hub-feedback').textContent,/Access is active/);
  assert.equal(flow.find('button[name="action"]').value,'revoke');
});

test('newly replaced region keeps delegated clipboard fallback, Queue popup, and filter refresh working',async()=>{
  let step=0;
  const next=view({roster:roster({invitation:{id:'invite-1',expires_at:expiry}}),inviteCreated:invite,q:'Alex',filter:'invited',returnTo:'/admin?status=invited&q=Alex'});
  const flow=run({clipboardFails:true,fetchResult:()=>response(++step===1?next:view({q:'Alex',filter:'invited'}),step===1?201:200)});
  flow.submit(flow.find('form[action="/admin/invites"]'));await settle();
  assert.equal(flow.find('[data-hub-copy]').hidden,false);
  flow.click(flow.find('[data-hub-copy]'));await settle();
  assert.equal(flow.find('#hub-invite-url').selected,true);
  assert.match(flow.find('#hub-copy-status').textContent,/Link selected/);
  flow.click(flow.find('#popout-queue'));assert.equal(flow.opened.length,1);assert.match(flow.opened[0][2],/noopener,noreferrer/);
  assert.equal(flow.locations[0],'/admin?status=invited&q=Alex');
  flow.click(flow.find('[data-hub-refresh]'));await settle();
  assert.equal(flow.requests.length,2);assert.equal(flow.requests[1].url,origin+'/admin?status=invited&q=Alex');
  assert.equal(flow.find('#hub-invite-url'),null);
  assert.ok(flow.locations.every(path=>!path.includes(token)&&!path.includes('#')));
});

test('server 409 returns its actionable notice and fresh revision without reporting success',async()=>{
  const html=view({roster:roster({member:member('revoked',{revision:4})}),notices:[{kind:'error',message:'This account changed. Review the current status.'}]});
  const flow=run({html:view({roster:roster({member:member('approved')})}),fetchResult:()=>response(html,409,origin+'/admin/membership')});
  flow.submit(flow.find('form[action="/admin/membership"]'));await settle();
  assert.match(flow.find('.hub-notice').textContent,/This account changed/);
  assert.equal(flow.find('.hub-notice').getAttribute('role'),'alert');
  assert.equal(flow.find('input[name="revision"]').value,'4');
  assert.doesNotMatch(flow.find('#hub-feedback').textContent,/Access paused/);
});

test('unknown POST result clears the possibly stale link, reenables controls, and restores native fallback',async()=>{
  const flow=run({html:view({inviteCreated:invite}),fetchResult:()=>Promise.reject(new Error('offline'))});
  const form=flow.find('form[action="/admin/invites"]'),button=form.querySelector('button[type="submit"]');
  flow.submit(form);await settle();
  assert.equal(button.disabled,false);assert.equal(flow.find('#hub-invite-url'),null);
  assert.match(flow.find('#hub-feedback').textContent,/Refresh status to check the result/);
  assert.equal(flow.submit(form).defaultPrevented,undefined);
  assert.equal(flow.click(flow.find('[data-hub-refresh]')).defaultPrevented,undefined);
  assert.equal(flow.requests.length,1);
});

test('a failed GET refresh retains the existing link and restores its Copy control',async()=>{
  const flow=run({html:view({inviteCreated:invite}),fetchResult:()=>Promise.reject(new Error('offline'))});
  flow.click(flow.find('[data-hub-refresh]'));
  assert.equal(flow.find('[data-hub-copy]').disabled,true);
  await settle();
  assert.equal(flow.find('#hub-invite-url').value,invite.url);
  assert.equal(flow.find('[data-hub-copy]').disabled,false);
  flow.click(flow.find('[data-hub-copy]'));await settle();
  assert.deepEqual(flow.copied,[invite.url]);
});

test('a stalled request aborts within the bound, restores controls, and never retries a POST automatically',async()=>{
  const flow=run({html:view({inviteCreated:invite}),fetchResult:(_url,options)=>new Promise((_resolve,reject)=>options.signal.addEventListener('abort',()=>reject(new Error('AbortError'))))});
  const form=flow.find('form[action="/admin/invites"]'),button=form.querySelector('button[type="submit"]');
  flow.submit(form);assert.equal(button.disabled,true);
  assert.equal(flow.find('[data-hub-copy]').disabled,true);
  flow.click(flow.find('[data-hub-copy]'));assert.equal(flow.copied.length,0);
  assert.equal([...flow.timers.values()][0].delay,20000);
  flow.expire();await settle();
  assert.equal(flow.requests[0].options.signal.aborted,true);assert.equal(flow.requests.length,1);
  assert.equal(button.disabled,false);assert.equal(flow.timers.size,0);
  assert.equal(flow.find('#hub-invite-url'),null);
  assert.match(flow.find('#hub-feedback').textContent,/timed out.*Refresh status to check the result/);
  assert.equal(flow.click(flow.find('[data-hub-refresh]')).defaultPrevented,undefined);
  assert.equal(flow.submit(form).defaultPrevented,undefined);
});

test('sign-in or unexpected response keeps the hub visible and permits native Refresh instead of a blank replacement',async()=>{
  const flow=run({fetchResult:()=>response('<html><body>Sign in</body></html>',401,origin+'/signin-with-chatgpt')});
  flow.submit(flow.find('form[action="/admin/invites"]'));await settle();
  assert.ok(flow.find('#admin-hub'));assert.equal(flow.find('.tester-card')!==null,true);
  assert.match(flow.find('#hub-feedback').textContent,/owner session/);
  assert.equal(flow.click(flow.find('[data-hub-refresh]')).defaultPrevented,undefined);
});

test('missing enhancement APIs, external forms and modified navigation retain native behavior',()=>{
  const native=run({enhance:false});assert.equal(native.submit(native.find('form[action="/admin/invites"]')).defaultPrevented,undefined);assert.equal(native.requests.length,0);
  const flow=run(),form=flow.find('form[action="/admin/invites"]');form.setAttribute('action','https://other.example.test/admin/invites');
  assert.equal(flow.submit(form).defaultPrevented,undefined);assert.equal(flow.requests.length,0);
  assert.equal(flow.click(flow.find('[data-hub-refresh]'),{ctrlKey:true}).defaultPrevented,undefined);
});
