import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync, readdirSync} from 'node:fs';
import {portal, adminData} from '../lib/membership.mjs';
import {createInvitation, listInvitations} from '../lib/invites.mjs';
import {betaPolicy} from '../lib/beta-policy.mjs';

class D1 {
  constructor() {this.raw=new DatabaseSync(':memory:');for(const name of readdirSync(new URL('../drizzle/',import.meta.url)).filter(name=>/^\d+.*\.sql$/.test(name)).sort())this.raw.exec(readFileSync(new URL('../drizzle/'+name,import.meta.url),'utf8'));}
  withSession(){return this;}
  prepare(sql){const db=this.raw;return {args:[],bind(...args){this.args=args;return this;},runSync(){return {meta:{changes:Number(db.prepare(sql).run(...this.args).changes)}};},async run(){return this.runSync();},async first(){return db.prepare(sql).get(...this.args)||null;},async all(){return {results:db.prepare(sql).all(...this.args)};}};}
  async batch(statements){this.raw.exec('BEGIN IMMEDIATE');try{const out=statements.map(s=>s.runSync());this.raw.exec('COMMIT');return out;}catch(error){this.raw.exec('ROLLBACK');throw error;}}
  close(){this.raw.close();}
}
const origin='https://vinoryx.example.test';
const owner={id:'owner-test',email:'owner@example.test'};
const alex={id:'alex-test',email:'alex@example.test'},jamie={id:'jamie-test',email:'jamie@example.test'};
const testers=[{name:'Alex Reviewer',email:alex.email},{name:'Jamie Tester',email:jamie.email}];
const beta=betaPolicy(JSON.stringify(testers)),tests=[];
const test=(name,run)=>tests.push({name,run});
function request(path,{user=owner,method='GET',body,requestOrigin=origin}={}){
 const headers=new Headers();if(user){headers.set('oai-authenticated-user-id',user.id);headers.set('oai-authenticated-user-email',user.email);}
 if(method==='POST'){headers.set('Origin',requestOrigin);headers.set('Content-Type','application/x-www-form-urlencoded');}
 return new Request(origin+path,{method,headers,body:body?new URLSearchParams(body):undefined});
}
const call=(db,path,options)=>portal(request(path,options),{DB:db,OWNER_EMAIL:owner.email,BETA_TESTERS:JSON.stringify(testers)},async()=>new Response('PRIVATE_PROGRAM'),'<main>SHOWCASE<!--VINORYX_OWNER_TOOLS--></main>');
const data=(db,path='/admin')=>adminData(db,new URL(path,origin),beta);
const insert=(db,user,status='pending',updated=1)=>db.raw.prepare('INSERT INTO memberships(user_id,email,status,requested_at,updated_at) VALUES(?,?,?,?,?)').run(user.id,user.email,status,1,updated);
async function create(db,email=alex.email,return_to='/admin'){
 const response=await call(db,'/admin/invites',{method:'POST',body:{email,return_to}}),markup=await response.text();
 assert.equal(response.status,201);assert.ok(markup.includes('id="admin-hub"'),'creation returns the complete owner hub');
 const token=markup.match(/\/invite#([a-f0-9]{64})/)?.[1];assert.ok(token,'created link is available to copy');
 return {response,markup,token,id:(await listInvitations(db)).find(row=>row.email===email).id};
}

test('full configured roster survives query, status, and account pagination',async db=>{
 insert(db,alex,'approved',2);await createInvitation(db,jamie.email);
 for(let i=0;i<53;i++)insert(db,{id:'account-'+i,email:'account-'+i+'@example.test'},'approved',10+i);
 const result=await data(db,'/admin?status=approved&q=account&page=3');
 assert.equal(result.rows.length,3);assert.equal(result.page,3);assert.equal(result.pages,3);assert.equal(result.counts.all,54);assert.equal(result.matchCounts.all,53);assert.equal(result.totalMatching,53);
 assert.equal(result.roster.length,2);assert.equal(result.roster[0].member.user_id,alex.id);assert.ok(result.roster[1].invitation);
 assert.equal(result.rosterCounts.approved,1);assert.equal(result.rosterCounts.invited,1);assert.equal(result.rosterMatchCounts.all,0);
 assert.equal(result.returnTo,'/admin?status=approved&q=account&page=3');
 assert.equal(result.rows[0].betaEligible,false,'legacy account status does not imply current beta eligibility');
 assert.equal(result.roster[0].member.betaEligible,true);
 const byName=await data(db,'/admin?q=alex+reviewer');assert.equal(byName.rows.length,1);assert.equal(byName.rows[0].user_id,alex.id);assert.equal(byName.rows[0].name,'Alex Reviewer');
 const byEmail=await data(db,'/admin?q=ALEx%40EXAMPLE');assert.equal(byEmail.rows.length,1);
});
test('Invited and Not joined filters include configured people before account activation',async db=>{
 let result=await data(db,'/admin?status=not_joined');assert.equal(result.filter,'not_joined');assert.equal(result.rosterCounts.not_joined,2);assert.equal(result.rows.length,0);
 insert(db,alex);await createInvitation(db,alex.email);
 result=await data(db,'/admin?status=invited&q=alex');assert.equal(result.filter,'invited');assert.equal(result.rosterCounts.invited,1);assert.equal(result.rosterCounts.not_joined,1);assert.equal(result.totalMatching,1);assert.equal(result.rows[0].status,'pending');
 assert.equal(result.rosterMatchCounts.invited,1);assert.equal(result.roster.length,2);
});
test('Needs approval pagination excludes live invited accounts before counting or selecting rows',async db=>{
 const invited=new Set(),waiting=new Set();
 for(let i=0;i<27;i++){
  const user={id:'invited-'+i,email:'invited-'+i+'@example.test'};insert(db,user,'pending',1000+i);await createInvitation(db,user.email);invited.add(user.id);
 }
 for(let i=0;i<28;i++){
  const user={id:'waiting-'+i,email:'waiting-'+i+'@example.test'};insert(db,user,'pending',100+i);waiting.add(user.id);
 }
 const expired={id:'expired-invitation',email:'expired@example.test'};insert(db,expired,'pending',1);await createInvitation(db,expired.email);
 db.raw.prepare('UPDATE invitations SET expires_at = 1 WHERE email = ?').run(expired.email);waiting.add(expired.id);
 const first=await data(db,'/admin?status=pending'),second=await data(db,'/admin?status=pending&page=2');
 assert.equal(first.counts.pending,56,'raw membership counts remain explicit');
 assert.equal(first.totalMatching,29);assert.equal(first.pages,2);assert.equal(first.rows.length,25);
 assert.equal(second.totalMatching,29);assert.equal(second.pages,2);assert.equal(second.page,2);assert.equal(second.rows.length,4);
 const actual=new Set([...first.rows,...second.rows].map(row=>row.user_id));assert.deepEqual(actual,waiting);
 assert.ok([...actual].every(id=>!invited.has(id)),'live invited records never consume a Needs approval page slot');
 assert.equal((await data(db,'/admin?status=pending&q=expired')).totalMatching,1,'expired invitations return to Needs approval');
});
test('search is literal and bound; invalid filters and pages normalize without extra rows',async db=>{
 insert(db,{id:'literal',email:'prefix_one@example.test'});insert(db,{id:'other',email:'prefixXone@example.test'});
 assert.equal((await data(db,'/admin?q=prefix_one')).rows.length,1);
 assert.equal((await data(db,'/admin?q=%25')).rows.length,0);
 assert.equal((await data(db,"/admin?q="+encodeURIComponent("' OR 1=1 --"))).rows.length,0);
 const result=await data(db,'/admin?status=invalid&page=-1&ignored=yes');assert.equal(result.filter,'all');assert.equal(result.page,1);assert.equal(result.returnTo,'/admin');
});
test('create/copy/replace/cancel stays in full hub and never restores a one-use token on GET',async db=>{
 const first=await create(db,alex.email,'/admin?status=invited&q=Alex');
 assert.match(first.response.headers.get('cache-control'),/no-store/);assert.equal(first.response.headers.get('referrer-policy'),'no-referrer');
 const current=await data(db,'/admin?status=revoked');assert.equal(current.roster[0].invitation.id,first.id);assert.equal(current.roster[0].member,null);
 assert.ok(!(await (await call(db,'/admin')).text()).includes(first.token),'refresh cannot recover plaintext invitation');
 assert.ok(!JSON.stringify(current).includes(first.token));assert.ok(!JSON.stringify(current).includes('token_hash'));
 const second=await create(db);assert.notEqual(second.token,first.token);assert.notEqual(second.id,first.id);
 const stale=await call(db,'/admin/invites/revoke',{method:'POST',body:{id:first.id,return_to:'/admin?status=invited&q=Alex'}});
 assert.equal(stale.status,409);assert.ok((await stale.text()).includes('id="admin-hub"'));assert.equal((await listInvitations(db))[0].id,second.id);
 const cancelled=await call(db,'/admin/invites/revoke',{method:'POST',body:{id:second.id,return_to:'/admin?status=invited&q=Alex&page=2&unsafe=ignored'}});
 assert.equal(cancelled.status,303);assert.equal(cancelled.headers.get('location'),'/admin?status=invited&q=Alex&page=2');assert.equal((await listInvitations(db)).length,0);
 for(const token of [first.token,second.token])assert.equal((await call(db,'/invite/accept',{user:alex,method:'POST',body:{token}})).status,410);
});
test('redeem acknowledgement, revoke, stale decision, and resume use existing atomic revision workflow',async db=>{
 const invite=await create(db),receipt='a'.repeat(32);
 const accepted=await call(db,'/invite/accept',{user:alex,method:'POST',body:{token:invite.token,receipt}});
 assert.equal(accepted.status,303);assert.equal(accepted.headers.get('location'),'/members?invitation=activated&receipt='+receipt);
 const confirmed=await call(db,accepted.headers.get('location'),{user:alex});const markup=await confirmed.text();assert.ok(markup.includes('id="invitation-activated"'));assert.ok(markup.includes(receipt));
 assert.equal((await call(db,'/invite/accept',{user:alex,method:'POST',body:{token:invite.token}})).status,410);
 let roster=(await data(db,'/admin?status=not_joined')).roster[0];assert.equal(roster.member.status,'approved');assert.equal(roster.invitation,null);
 const action={user_id:alex.id,revision:String(roster.member.revision),action:'revoke',return_to:'/admin?status=revoked&q=Alex'};
 assert.equal((await call(db,'/admin/membership',{method:'POST',body:action})).headers.get('location'),'/admin?status=revoked&q=Alex');
 for(const method of ['GET','HEAD'])assert.equal((await call(db,'/app',{user:alex,method})).status,403);
 const stale=await call(db,'/admin/membership',{method:'POST',body:action});assert.equal(stale.status,409);assert.ok((await stale.text()).includes('id="admin-hub"'));
 const blocked=await call(db,'/admin/invites',{method:'POST',body:{email:alex.email}});assert.equal(blocked.status,403);assert.ok((await blocked.text()).includes('id="admin-hub"'));
 roster=(await data(db)).roster[0];assert.equal(roster.member.status,'revoked');
 const resumed=await call(db,'/admin/membership',{method:'POST',body:{user_id:alex.id,revision:String(roster.member.revision),action:'approve',return_to:'/admin?q=Alex'}});
 assert.equal(resumed.status,303);assert.equal(resumed.headers.get('location'),'/admin?q=Alex');assert.equal((await call(db,'/app',{user:alex})).status,200);
});
test('return_to cannot redirect to another origin or route',async db=>{
 for(const value of ['https://evil.example.test/admin','//evil.example.test/admin','/app','/admin/desktop','/admin#fragment','/admin\\evil']){
  const invite=await createInvitation(db,alex.email),id=(await listInvitations(db))[0].id;
  assert.ok(invite.token);
  const response=await call(db,'/admin/invites/revoke',{method:'POST',body:{id,return_to:value}});assert.equal(response.status,303);assert.equal(response.headers.get('location'),'/admin');
 }
});
test('owner home/member entry redirect to hub; showcase remains separate; false activation pages do not acknowledge',async db=>{
 for(const path of ['/','/members','/members?invitation=activated'])for(const method of ['GET','HEAD']){
  const response=await call(db,path,{method});assert.equal(response.status,303);assert.equal(response.headers.get('location'),'/admin');
 }
 const showcase=await call(db,'/showcase');assert.equal(showcase.status,200);assert.ok((await showcase.text()).includes('/admin#queue-alert'));
 for(const user of [null,{id:'unlisted',email:'unlisted@example.test'}]){const markup=await (await call(db,'/members?invitation=activated&receipt='+'a'.repeat(32),{user})).text();assert.ok(!markup.includes('id="invitation-activated"'));}
 assert.equal((await call(db,'/admin',{user:{...owner,id:'replacement-owner'}})).status,403);
});
test('temporary activation failure rolls back and provides retry without logging token or identity',async db=>{
 const invite=await createInvitation(db,alex.email),id=(await listInvitations(db))[0].id;
 db.raw.exec("CREATE TRIGGER reject_membership BEFORE INSERT ON memberships BEGIN SELECT RAISE(ABORT,'private details must not be logged'); END");
 const output=[],previous=console.error;console.error=(...parts)=>output.push(parts.join(' '));let response;
 try{response=await call(db,'/invite/accept',{user:alex,method:'POST',body:{token:invite.token}});}finally{console.error=previous;}
 assert.equal(response.status,503);assert.equal(response.headers.get('x-vinoryx-error'),'INVITATION_ACTIVATION_UNAVAILABLE');assert.ok((await response.text()).includes('href="/invite"'));
 assert.deepEqual(output,['VINORYX_PORTAL_ERROR INVITATION_ACTIVATION_UNAVAILABLE']);assert.equal((await listInvitations(db))[0].id,id);
 db.raw.exec('DROP TRIGGER reject_membership');assert.equal((await call(db,'/invite/accept',{user:alex,method:'POST',body:{token:invite.token,receipt:'not-valid'}})).headers.get('location'),'/members?invitation=activated');
});

let failed=0;
for(const {name,run} of tests){const db=new D1();try{await run(db);console.log('PASS '+name);}catch(error){failed++;console.error('FAIL '+name+'\n'+error.stack);}finally{db.close();}}
console.log(JSON.stringify({passed:tests.length-failed,failed,total:tests.length,scope:'Actual portal handlers and SQLite transactions with synthetic accounts; no production writes or browser actions'}));
process.exitCode=failed?1:0;
