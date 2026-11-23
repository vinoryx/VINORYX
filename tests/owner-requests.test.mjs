import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import {test} from 'node:test';
import {portal} from '../lib/membership.mjs';
import {ownerAccessResponse,ownerUnreadCounts} from '../lib/owner-requests.mjs';
import {ensureAccessTables,saveAccessRequest} from '../lib/access-state.mjs';

function fixture() {
  const sqlite=new DatabaseSync(':memory:');
  const folder=new URL('../drizzle/',import.meta.url);
  for(const migration of readdirSync(folder).filter(n=>n.endsWith('.sql')).sort()) {
    sqlite.exec(readFileSync(new URL(migration,folder),'utf8'));
  }
  sqlite.exec("INSERT INTO site_owner VALUES(1,'owner'); INSERT INTO memberships VALUES('tester','tester@example.test','approved',1,1,1); INSERT INTO access_people VALUES('p','Demo','tester@example.test','','allowed','tester',1,1,1,'seed')");
  return {
    sqlite,
    prepare(sql) {
      const stmt=sqlite.prepare(sql);
      const query={args:[], bind(...v){this.args=v;return this;},
        first(){return stmt.get(...this.args);}, all(){return {results:stmt.all(...this.args)};},
        run(){return {meta:{changes:Number(stmt.run(...this.args).changes)}};},
        execute(){return stmt.columns().length?this.all():this.run();}};
      return query;
    },
    batch(stmts) {
      sqlite.exec('BEGIN');
      try {const out=stmts.map(s=>s.execute());sqlite.exec('COMMIT');return out;}
      catch(e){sqlite.exec('ROLLBACK');throw e;}
    }
  };
}
const origin='https://studio.example.test';
const owner={id:'owner'};
function request(path,form) {
  return new Request(origin+path,form?{method:'POST',headers:{origin},body:new URLSearchParams(form)}:{});
}
test('the owner inbox records inquiries, reviews and grants independently, with durable unread state and export',async()=>{
  const db=fixture();
  await ensureAccessTables(db);
  const enquiry = await saveAccessRequest(request('/access-request',{name:'Sample <Studio>',email:'inquiry@example.test',interest:'individual',consent:'yes'}),db);
  assert.equal(enquiry.status,201);
  const {requestId}=await enquiry.json();
  const page=await ownerAccessResponse(request('/admin/inquiries'),db,owner);
  assert.match(await page.text(),/Sample &lt;Studio&gt;/);
  assert.deepEqual({...await ownerUnreadCounts(db)},{requests:1,signups:1});
  const review={id:requestId,revision:'1',action:'approve'};
  assert.equal((await ownerAccessResponse(request('/admin/requests',review),db,owner)).status,200);
  assert.equal((await ownerAccessResponse(request('/admin/requests',review),db,owner)).status,409);
  assert.equal(db.sqlite.prepare('SELECT count(*) AS n FROM access_audit WHERE action=?').get('request.approve').n,1);
  assert.equal(db.sqlite.prepare('SELECT count(*) AS n FROM memberships').get().n,1);

  const fields={user_id:'tester',revision:'0',display_name:'QA',directory_access:'yes'};
  assert.equal((await ownerAccessResponse(request('/admin/profile',fields),db,owner)).status,200);
  assert.equal(db.sqlite.prepare('SELECT directory_access FROM account_profiles WHERE user_id=?').get('tester').directory_access,1);
  assert.equal((await ownerAccessResponse(request('/admin/profile',fields),db,owner)).status,409);
  assert.equal((await ownerAccessResponse(request('/admin/profile',{...fields,user_id:'owner'}),db,owner)).status,403);
  db.sqlite.exec("UPDATE access_people SET state='paused' WHERE user_id='tester'");
  assert.equal((await ownerAccessResponse(request('/admin/profile',{...fields,revision:'1'}),db,owner)).status,403);
  assert.equal((await ownerAccessResponse(request('/admin/profile',{...fields,revision:'1',directory_access:''}),db,owner)).status,200);
  const now=Date.now();
  assert.equal((await ownerAccessResponse(request('/admin/read',{through:String(now)}),db,owner)).status,200);
  assert.deepEqual({...await ownerUnreadCounts(db)},{requests:0,signups:0});
  db.sqlite.prepare("INSERT INTO memberships VALUES('new','new@example.test','pending',?,?,1)").run(now+9000,now+9000);
  await ownerAccessResponse(request('/admin/read',{through:String(now)}),db,owner);
  assert.deepEqual({...await ownerUnreadCounts(db)},{requests:0,signups:1});

  assert.equal((await ownerAccessResponse(request('/admin/export'),db,{id:'tester'})).status,403);
  const exp=await ownerAccessResponse(request('/admin/export'),db,owner);
  assert.match(exp.headers.get('cache-control'),/no-store/);
  const data=await exp.json();
  assert.equal(data.requests[0].status,'approved');assert.equal(data.accounts.length,2);
  assert.equal(data.profiles.find(p=>p.user_id==='tester').directory_access,0);
  assert.ok(data.history.some(r=>r.action==='profile.updated'));
  assert.doesNotMatch(JSON.stringify(data),/token_hash|fingerprint|last_operation_id/);
  db.sqlite.close();
});

test('the real marked showcase offers a guest inquiry, and only the owner can review it and grant access',async()=>{
  const db=fixture();
  const tour=readFileSync(new URL('../protected/showcase.html',import.meta.url),'utf8');
  const marker='data-vinoryx-public-tour="synthetic"';
  assert.ok(tour.includes(marker));
  const identities={
    visitor:{id:'visitor',email:'visitor@example.test'},
    tester:{id:'tester',email:'tester@example.test'},
    owner:{id:'owner',email:'owner@example.test'}
  };
  const env={DB:db,OWNER_EMAIL:identities.owner.email};
  const program=async()=>new Response('PRIVATE PROGRAM FIXTURE');
  const route=(path,{form,role,method,from=origin,template=tour,accept}={})=>{
    const native=new Request(origin+path,{
      method:method||(form?'POST':'GET'),
      body:form?new URLSearchParams(form):undefined,
    });
    if(form)native.headers.set('origin',from);
    if(accept)native.headers.set('accept',accept);
    if(role){
      native.headers.set('oai-authenticated-user-id',identities[role].id);
      native.headers.set('oai-authenticated-user-email',identities[role].email);
    }
    return portal(native,env,program,template);
  };
  const home=await route('/');
  assert.match(await home.text(),/href="\/showcase#access"/);
  for(const role of [undefined,'visitor','tester','owner']){
    const res=await route('/showcase',{role});
    assert.equal(res.status,200);
    const rendered=await res.text();
    assert.ok(rendered.includes(marker));
    assert.match(rendered,/<form id="access-form"[^>]*action="\/access-request"/);
    assert.equal(rendered.includes('href="/admin#queue-alert"'),role==='owner');
    assert.ok(!rendered.includes('<!--VINORYX_OWNER_TOOLS-->'));
    assert.ok(!rendered.includes('PRIVATE PROGRAM FIXTURE'));
    assert.match(res.headers.get('cache-control'),/no-store/);
    const head=await route('/showcase',{role,method:'HEAD'});
    assert.equal(head.status,200);assert.equal(await head.text(),'');
  }
  const unmarked=tour.replace(marker,'');
  for(const role of [undefined,'visitor']){
    assert.doesNotMatch(await (await route('/showcase',{role,template:unmarked})).text(),/id="access-form"/);
    for(const path of ['/app','/app/contacts','/admin/inquiries','/admin/export']){
      assert.equal((await route(path,{role})).status,role?403:401);
    }
  }
  const enquiry={name:'Example Reviewer',email:identities.visitor.email,interest:'individual',consent:'yes',organization:'',message:'Studio tour'};
  assert.equal((await route('/access-request',{form:enquiry,from:'https://other.example.test'})).status,403);
  assert.equal((await route('/access-request',{form:{...enquiry,consent:''}})).status,400);
  const submitted=await route('/access-request',{form:enquiry,accept:'application/json'});
  assert.equal(submitted.status,201);
  const {requestId}=await submitted.json();
  const repeated=await route('/access-request',{form:enquiry,accept:'text/html'});
  assert.equal(repeated.status,200);assert.match(await repeated.text(),/Request saved/);
  assert.equal(db.sqlite.prepare('SELECT count(*) AS n FROM access_requests').get().n,1);
  assert.equal((await route('/admin/notifications',{role:'tester'})).status,403);
  const counts=await (await route('/admin/notifications',{role:'owner'})).json();
  assert.equal(counts.unread.requests,1);
  const decision={action:'approve',revision:'1',id:requestId};
  assert.equal((await route('/admin/requests',{role:'tester',form:decision})).status,403);
  assert.match(await (await route('/admin/inquiries',{role:'owner'})).text(),/Example Reviewer/);
  assert.equal((await route('/admin/requests',{role:'owner',form:decision})).status,200);
  assert.equal((await route('/app',{role:'visitor'})).status,403);
  assert.equal(db.sqlite.prepare('SELECT count(*) AS n FROM memberships WHERE user_id=?').get('visitor').n,0);
  assert.equal((await route('/admin/people',{role:'owner',form:{
    action:'add',name:enquiry.name,email:enquiry.email,organization:''
  }})).status,201);
  assert.equal(await (await route('/app',{role:'visitor'})).text(),'PRIVATE PROGRAM FIXTURE');
  for(const path of ['/admin/export','/admin/inquiries','/app/contacts']){
    assert.equal((await route(path,{role:'visitor'})).status,403);
  }
  const data=await (await route('/admin/export',{role:'owner'})).json();
  assert.equal(data.requests.find(r=>r.id===requestId).status,'approved');
  db.sqlite.close();
});
