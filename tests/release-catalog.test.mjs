import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
import {DatabaseSync} from 'node:sqlite';
import {randomUUID} from 'node:crypto';
import dom from './helpers/admin-dom.cjs';
import {releaseCatalog,releaseCatalogResponse} from '../lib/release-catalog.mjs';

const baseURL = 'https://vinoryx.example.test';
const actor = {id:'test-owner'};
const catalog = releaseCatalog();
const release = catalog.releases[1];

function session() {
  const sqlite = new DatabaseSync(':memory:');
  return {sqlite, prepare(sql) {
    const statement = sqlite.prepare(sql);
    let values = [];
    return {bind(...input) { values = input; return this; },
      async run() { return statement.run(...values); },async first() { return statement.get(...values); }};
  }};
}
function get(context,method='GET') {
  return releaseCatalogResponse(new Request(baseURL+'/app/releases',{method}),context);
}
function form(overrides={}) {
  return {target:release.versionId,commit:release.commit,confirm:'review',base:catalog.active.versionId,
    revision:'0',requestId:randomUUID(),...overrides};
}
function send(context, fields, origin=baseURL) {
  return releaseCatalogResponse(new Request(baseURL + '/app/releases/review',{
    method:'POST',headers:{Origin:origin},body:new URLSearchParams(fields),
  }),context);
}

test('native manifest keeps exact current plus nine archive-backed records with source dates',()=>{
  assert.equal(catalog.active.number,48);
  assert.deepEqual(catalog.releases.map(row=>row.number),[48,47,46,45,44,43,42,41,40,39]);
  assert.ok(catalog.releases.every(row=>row.archiveHash.length===71 && row.sourceDate===(row.number===48?'2026-11-22':row.number>41?'2026-11-21':'2026-11-20')));
  assert.equal(catalog.active.commit,'63a2dad884d00bd0ca07aea0c12a11f7211864e4');
});
test('trusted manifest follows promotion order, pins active, filters incomplete/duplicate and caps at ten',()=>{
  const many = Array.from({length:14},(_,i)=>({...release,number:i+1,versionId:release.versionId.slice(0,-2)+i.toString(16).padStart(2,'0')}));
  const manifest={verifiedAt:'2026-11-21',activeVersionId:many[12].versionId,
    releases:[{...many[0],archiveHash:'none'},...many,many[6]]};
  const result=releaseCatalog({VINORYX_RELEASE_MANIFEST:JSON.stringify(manifest)});
  assert.deepEqual(result.releases.map(row=>row.number),[13,1,2,3,4,5,6,7,8,9]);
});
test('missing or damaged current metadata fails closed and cannot claim another release is live',async()=>{
  assert.throws(()=>releaseCatalog({VINORYX_RELEASE_MANIFEST:'{}'}));
  const res=await get({user:actor,owner:true,env:{VINORYX_RELEASE_MANIFEST:'{}'}});
  assert.equal(res.status,503);
});
test('member gets only last-verified number and read-only status; denied user and guest receive no release data',async()=>{
  const res=await get({user:{id:'test-member'},owner:false,status:'approved'});
  assert.deepEqual(await res.json(),{activeNumber:48,verifiedAt:'2026-11-22',canReview:false});
  assert.match(res.headers.get('cache-control'),/no-store/);
  assert.equal((await get({user:actor,owner:false,status:'paused'})).status,403);
  assert.equal((await get({user:null,owner:false,status:'none'})).status,401);
  assert.equal((await send({user:actor,owner:false,status:'approved'},form())).status,403);
});
test('owner can preview exact immutable archives without writing the database',async()=>{
  const db=session();const ctx={user:actor,owner:true,db};
  const result=await (await get(ctx)).json();
  assert.equal(result.releases.length,10);assert.equal(result.revision,0);
  assert.equal(db.sqlite.prepare('SELECT count(*) AS n FROM sqlite_schema').get().n,0);
  assert.equal(await (await get(ctx,'HEAD')).text(),'');
  db.sqlite.close();
});
test('confirmed request creates a single idempotent audit, never changes the verified live version',async()=>{
  const db=session();const ctx={user:actor,owner:true,db};const body=form();
  const first=await (await send(ctx,body)).json();
  const again=await (await send(ctx,body)).json();
  assert.deepEqual(first,again);assert.equal(first.state,'review-recorded');assert.equal(first.revision,1);
  const logged=db.sqlite.prepare('SELECT * FROM vinoryx_release_reviews').all();
  assert.equal(logged.length,1);
  assert.equal(logged[0].actor_id,actor.id);assert.equal(logged[0].target_archive,release.archiveHash);
  const current=await (await get(ctx)).json();assert.equal(current.activeNumber,48);assert.equal(current.revision,1);
  assert.equal((await send(ctx,form({revision:'1'}))).status,200);
  db.sqlite.close();
});
test('concurrent owner confirmations of the same snapshot accept only one distinct operation',async()=>{
  const db=session();const ctx={user:actor,owner:true,db};
  const results=await Promise.all([send(ctx,form()),send(ctx,form())]);
  assert.deepEqual(results.map(res=>res.status).sort(),[200,409]);
  db.sqlite.close();
});
test('rejects unconfirmed, foreign-origin, stale and unavailable release submissions',async()=>{
  const db=session();const ctx={user:actor,owner:true,db};
  assert.equal((await send(ctx,form(), 'https://example.org')).status,403);
  for(const changed of [{confirm:''},{target:catalog.active.versionId,commit:catalog.active.commit},
      {target:'missing'},{commit:'other'},{requestId:'bad'},{revision:'-5'}]) {
    assert.equal((await send(ctx,form(changed))).status,400);
  }
  assert.equal((await send(ctx,form({base:'old'}))).status,409);
  assert.equal((await send(ctx,form({revision:'1'}))).status,409);db.sqlite.close();
});
const script=readFileSync(new URL('../lib/manager-releases.js',import.meta.url),'utf8');
async function managerSurface(owner) {
  const doc=new dom.Document();doc.body.classList.add('vx-private');
  const badge=doc.createElement('span');badge.id='vxManagerBuild';badge.textContent='R5.10.30-rc.7';doc.body.append(badge);
  const create=doc.createElement.bind(doc);
  doc.createElement=tag=>{
    const el=create(tag);
    if(tag==='dialog'){el.showModal=()=>{el.open=true;};el.close=()=>el.dispatchEvent(new dom.Event('close'));}
    return el;
  };
  const db=session();const calls=[];
  const ctx=createContext({v38Manager:{document:doc},URLSearchParams,crypto:{randomUUID},Date,fetch:async(url,opts)=>{
    calls.push({url,method:opts.method||'GET'});
    const req=new Request(baseURL+url,{...opts,headers:opts.method==='POST'?{Origin:baseURL}:{}});
    return releaseCatalogResponse(req,{db,user:actor,owner,status:'approved'});
  }});
  runInContext(script,ctx);await new Promise(resolve=>setImmediate(resolve));
  return {doc,db,calls,ctx};
}
test('member sees a plain release label beside the served build, without activation controls',async()=>{
  const {doc,db,calls}=await managerSurface(false);
  assert.equal(doc.getElementById('vxManagerBuild').textContent,'R5.10.30-rc.7');
  const slot=doc.getElementById('vxReleaseBadge');
  assert.match(slot.textContent,/Production v48/);assert.equal(slot.querySelector('button'),null);assert.equal(calls.length,1);db.sqlite.close();
});
test('owner selecting a release previews details locally; only deliberate submit records a review',async()=>{
  const {doc,db,calls,ctx}=await managerSurface(true);
  const trigger=doc.getElementById('vxReleaseBadge').querySelector('button');trigger.click();
  await new Promise(resolve=>setImmediate(resolve));
  const dialog=doc.getElementById('vxReleaseDialog');
  const select=dialog.querySelector('select');
  assert.equal(select.children.length,10);
  select.value=release.versionId;select.dispatchEvent(new dom.Event('change'));
  assert.ok(dialog.textContent.includes(release.commit));
  assert.ok(calls.every(call=>call.method==='GET'));
  dialog.querySelectorAll('button')[1].click();await new Promise(resolve=>setImmediate(resolve));
  assert.equal(calls.filter(call=>call.method==='POST').length,1);assert.match(dialog.textContent,/Review recorded for Site v47/);
  ctx.VXManagerReleases.mount();assert.equal(doc.querySelectorAll('#vxReleaseBadge').length,1);
  dialog.querySelectorAll('button')[0].click();assert.equal(doc.getElementById('vxReleaseDialog'),null);
  db.sqlite.close();
});
test('returning member sees a safe update notice after an independently confirmed production change',async()=>{
  const {doc,db,ctx}=await managerSurface(false);
  const now=Date.now();
  ctx.Date={now:()=>now+61000};
  ctx.fetch=async()=>new Response(JSON.stringify({canReview:false,verifiedAt:'2026-11-23',activeNumber:49}));
  doc.visibilityState='visible';
  doc.dispatchEvent(new dom.Event('visibilitychange'));
  await new Promise(resolve=>setImmediate(resolve));
  assert.match(doc.getElementById('vxReleaseBadge').textContent,/Production v49.*Save and finish your deal/);
  assert.equal(doc.getElementById('vxManagerBuild').textContent,'R5.10.30-rc.7');
  assert.equal(doc.getElementById('vxReleaseDialog'),null);
  db.sqlite.close();
});
