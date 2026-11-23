import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import vm from 'node:vm';
import {peopleAdminView} from '../lib/people-view.mjs';
import {membersView} from '../lib/console.mjs';

const require = createRequire(import.meta.url);
const {Document, Event} = require('./helpers/admin-dom.cjs');
const script = readFileSync(new URL('../public/admin-hub.js', import.meta.url), 'utf8');
const origin = 'https://vinoryx.example.test';
const people = [
  {id:'person-a',name:'Alex Reviewer',email:'alex@example.test',organization:'North store',state:'allowed',user_id:null,revision:2},
  {id:'person-b',name:'Jamie Tester',email:'jamie@example.test',organization:'West store',state:'allowed',user_id:'jamie-id',revision:4,member:{status:'approved'}},
  {id:'person-c',name:'Morgan Paused',email:'morgan@example.test',state:'paused',user_id:'morgan-id',revision:3,member:{status:'revoked'}},
  {id:'person-d',name:'Taylor Removed',email:'taylor@example.test',state:'removed',user_id:'taylor-id',revision:7,member:{status:'revoked'}},
];
const view = extra => peopleAdminView({people,memberLink:origin+'/app',...extra});
const decode = text => String(text).replace(/&(amp|lt|gt|quot|#39);/g, (_,key)=>({amp:'&',lt:'<',gt:'>',quot:'"','#39':"'"})[key]);
function parse(html) {
  const document = new Document();
  document.body.innerHTML = html.match(/<body[^>]*>([\s\S]*)<\/body>/)?.[1] || html;
  for (const node of document.querySelectorAll('*')) {
    for (const [key,value] of Object.entries(node.attrs)) node.setAttribute(key, decode(value));
    for (const [key,value] of Object.entries(node.dataset)) node.dataset[key] = decode(value);
    if (['INPUT','BUTTON','TEXTAREA'].includes(node.tagName)) node.value = node.getAttribute('value') || '';
    if (node.tagName === 'SELECT') node.value = (node.querySelector('[selected]') || node.querySelector('option'))?.getAttribute('value') || '';
    Object.defineProperty(node,'form',{get(){return this.closest('form');}});
    node.select = function(){this.selected=true;};
  }
  return document;
}
function run({html=view(),clipboardFails=false}={}) {
  const document=parse(html),copied=[],requests=[];
  const window={location:{href:origin+'/admin',origin},history:{replaceState(){}},screen:{availWidth:1400,availHeight:900},setTimeout,clearTimeout,AbortController,
    FormData:class {constructor(form){this.fields=form.querySelectorAll('input,select,textarea').filter(node=>node.name&&!node.disabled&&(node.type!=='checkbox'||node.checked)).map(node=>[node.name,node.value]);}append(name,value){this.fields.push([name,value]);}entries(){return this.fields.values();}},
    DOMParser:class {parseFromString(markup){return parse(markup);}},
    fetch:async(url,options)=>{requests.push({url,options});return {status:403,ok:false,url:origin+'/signin-with-chatgpt',text:async()=>'<p>Sign in</p>'};},
  };
  const navigator={clipboard:{async writeText(text){if(clipboardFails)throw new Error('Clipboard unavailable');copied.push(text);}}};
  vm.runInNewContext(script,{document,window,navigator,URL,URLSearchParams,Promise,Set,console});
  return {document,copied,requests,click(node){node.dispatchEvent(new Event('click',{bubbles:true,button:0}));},submit(form){form.dispatchEvent(new Event('submit',{bubbles:true,submitter:form.querySelector('button[type="submit"]')}));}};
}
const settle = () => new Promise(resolve=>setImmediate(resolve));

test('current directory shows first-sign-in, active and paused people without exposing removed records by default',()=>{
  const html=view(), document=parse(html);
  assert.equal(document.querySelectorAll('.people-card').length,3);
  assert.equal(document.querySelectorAll('[data-person-status="ready"]').length,1);
  assert.equal(document.querySelectorAll('[data-person-status="active"]').length,1);
  assert.equal(document.querySelectorAll('[data-person-status="paused"]').length,1);
  assert.doesNotMatch(html,/Taylor Removed/);
  assert.match(html,/You are the only administrator/);
  assert.match(html,/also add it as a <strong>Viewer<\/strong> in website <strong>Sharing/);
  for(const path of ['/app','/admin/desktop','/showcase'])assert.ok(html.includes('href="'+path+'"'));
});

test('native forms provide add, edit, replace, pause and reversible removal with row revisions',()=>{
  const document=parse(view()),card=document.querySelector('[data-person-id="person-a"]');
  const add=document.querySelector('.people-add form');
  assert.equal(add.getAttribute('method'),'post');assert.equal(add.getAttribute('action'),'/admin/people');
  assert.equal(add.querySelector('input[name="action"]').value,'add');
  for(const action of ['edit','replace','pause','remove']){
    const input=card.querySelector('input[name="action"][value="'+action+'"]'),form=input.closest('form');
    assert.equal(form.getAttribute('action'),'/admin/people');
    assert.equal(form.querySelector('input[name="id"]').value,'person-a');
    assert.equal(form.querySelector('input[name="revision"]').value,'2');
  }
  const replacement=card.querySelector('input[name="action"][value="replace"]').closest('form');
  assert.ok(replacement.querySelector('input[name="confirm_replace"]').hasAttribute('required'));
  assert.equal(replacement.querySelector('input[name="email"]').value,'');
  const removed=parse(view({filter:'removed'}));
  assert.equal(removed.querySelectorAll('.people-card').length,1);
  assert.equal(removed.querySelector('input[name="action"][value="resume"]').closest('form').querySelector('input[name="id"]').value,'person-d');
});

test('status and literal search preserve only the owner directory return path',()=>{
  const html=view({q:'West',filter:'active',returnTo:'https://evil.example.test'}),document=parse(html);
  assert.equal(document.querySelectorAll('.people-card').length,1);
  assert.match(html,/Jamie Tester/);assert.doesNotMatch(html,/Alex Reviewer/);
  assert.equal(document.querySelector('#admin-hub').getAttribute('data-return-to'),'/admin?status=active&q=West');
  assert.doesNotMatch(html,/evil\.example/);
});

test('people names, emails, organizations and notices are rendered as text',()=>{
  const html=view({people:[{...people[0],name:'<img src=x onerror=bad()>',email:'" onclick="bad',organization:'<script>bad()</script>'}],notices:[{kind:'error',message:'<script>bad()</script>'}]});
  assert.doesNotMatch(html,/<img src=x|<script>bad\(\)<\/script>|value="" onclick=/);
  assert.match(html,/&lt;script&gt;bad\(\)&lt;\/script&gt;/);
});

test('copy login instructions uses exact email and the same-site direct app link without a request',async()=>{
  const ui=run();ui.click(ui.document.querySelector('[data-people-copy-email="alex@example.test"]'));await settle();
  assert.equal(ui.copied.length,1);assert.match(ui.copied[0],/https:\/\/vinoryx\.example\.test\/app/);assert.match(ui.copied[0],/alex@example\.test/);
  assert.equal(ui.requests.length,0);
  ui.click(ui.document.querySelector('[data-people-copy-link]'));await settle();assert.equal(ui.copied[1],origin+'/app');
});

test('copy fallback exposes selectable instructions and does not alter access',async()=>{
  const ui=run({clipboardFails:true});ui.click(ui.document.querySelector('[data-people-copy-email="alex@example.test"]'));await settle();
  assert.equal(ui.document.querySelector('.people-copy-fallback').hidden,false);
  const text=ui.document.querySelector('#people-copy-text');assert.ok(text.selected);assert.match(text.value,/alex@example\.test/);assert.equal(ui.requests.length,0);
});

test('enhanced replacement sends action, current revision and selected new identity once',async()=>{
  const ui=run(),form=ui.document.querySelector('[data-person-id="person-a"]').querySelector('input[name="action"][value="replace"]').closest('form');
  form.querySelector('input[name="name"]').value='New Person';form.querySelector('input[name="email"]').value='new@example.test';form.querySelector('input[name="confirm_replace"]').checked=true;
  ui.submit(form);await settle();
  assert.equal(ui.requests.length,1);assert.equal(new URL(ui.requests[0].url).pathname,'/admin/people');
  const fields=new URLSearchParams(ui.requests[0].options.body);
  assert.equal(fields.get('action'),'replace');assert.equal(fields.get('revision'),'2');assert.equal(fields.get('email'),'new@example.test');assert.equal(fields.get('confirm_replace'),'yes');
});

test('member sign-in goes directly to app and wrong accounts have a visible switch action',()=>{
  const guest=membersView({user:null,status:'none',owner:false});assert.match(guest,/signin-with-chatgpt\?return_to=%2Fapp/);assert.doesNotMatch(guest,/personal invitation link/);
  const missing=membersView({user:{email:'wrong@example.test'},status:'none',owner:false});
  assert.match(missing,/wrong@example\.test/);assert.match(missing,/Switch ChatGPT account/);assert.match(missing,/signout-with-chatgpt\?return_to=%2Fapp/);assert.doesNotMatch(missing,/Invitation required/);
});
