import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';

const root = process.env.VINORYX_REVIEW_ROOT || new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const { createInvitation, redeemInvitation, cancelInvitation, listInvitations, normalizeEmail } = await import(pathToFileURL(root + '/lib/invites.mjs'));
const { portal } = await import(pathToFileURL(root + '/lib/membership.mjs'));
const { accountNamespace, personalizedProgram } = await import(pathToFileURL(root + '/lib/program.mjs'));

// Real SQLite implements D1's prepare/bind and atomic batch semantics. It tests
// actual production SQL, not string matching, but does not simulate distributed D1.
class D1 {
  constructor() {
    this.raw = new DatabaseSync(':memory:');
    for (const file of readdirSync(root + '/drizzle').filter(name=>/^\d+.*\.sql$/.test(name)).sort()) {
      this.raw.exec(readFileSync(root + '/drizzle/' + file, 'utf8'));
    }
  }
  withSession() { return this; }
  prepare(sql) {
    const db = this.raw;
    const statement = {
      args: [],
      bind(...args) { this.args = args; return this; },
      runSync() { const r = db.prepare(sql).run(...this.args); return {success:true,meta:{changes:Number(r.changes)}}; },
      async run() { return this.runSync(); },
      async first() { return db.prepare(sql).get(...this.args) || null; },
      async all() { return {results:db.prepare(sql).all(...this.args)}; },
    };
    return statement;
  }
  async batch(statements) {
    this.raw.exec('BEGIN IMMEDIATE');
    try { const results = statements.map(s=>s.runSync()); this.raw.exec('COMMIT'); return results; }
    catch (error) { this.raw.exec('ROLLBACK'); throw error; }
  }
  close() { this.raw.close(); }
}

const owner = {id:'owner-synthetic-id',email:'owner@example.test'};
const alice = {id:'alice-synthetic-id',email:'alice@example.test'};
const bob = {id:'bob-synthetic-id',email:'bob@example.test'};
const tests = [];
const test = (name,run) => tests.push({name,run});
function request(path, {user=null, method='GET', body, origin='https://vinoryx.example.test', type='application/x-www-form-urlencoded'}={}) {
  const headers = new Headers();
  if(user) {headers.set('oai-authenticated-user-id',user.id); headers.set('oai-authenticated-user-email',user.email);}
  if(method==='POST') { if(origin!==null)headers.set('Origin',origin); headers.set('Content-Type',type); }
  return new Request('https://vinoryx.example.test'+path,{method,headers,body:body ? new URLSearchParams(body) : undefined});
}
const env = db => ({DB:db,OWNER_EMAIL:owner.email,DESKTOP_FILE_ID:'libfile_123abc'});
const program = async () => new Response('PROTECTED_SYNTHETIC_PROGRAM');
const showcase = '<main>PROTECTED_SYNTHETIC_SHOWCASE<!--VINORYX_OWNER_TOOLS--></main>';
const call = (db,path,options) => portal(request(path,options),env(db),program,showcase);
const betaTesters = [
  {name:'Kareem',email:'mkusez@group1auto.com'},
  {name:'Jake',email:'jdenver@group1auto.com'},
];
const betaSettings = JSON.stringify(betaTesters);
const kareem = {id:'beta-kareem-synthetic-id',email:betaTesters[0].email};
const jake = {id:'beta-jake-synthetic-id',email:betaTesters[1].email};
const callBeta = (db,path,options,raw=betaSettings) => portal(request(path,options),{...env(db),BETA_TESTERS:raw},program,showcase);
async function grant(db,user=alice) {const invite=await createInvitation(db,normalizeEmail(user.email));assert.equal(await redeemInvitation(db,invite.token,user),true);return invite;}
async function addPerson(db,user=alice) {const response=await call(db,'/admin/people',{user:owner,method:'POST',body:{action:'add',name:user.id,email:user.email}});assert.ok(response.ok,await response.text());}

test('normalize intended email; reject malformed addresses',async()=>{
  assert.equal(normalizeEmail('  ALICE@EXAMPLE.TEST  '),alice.email);
  for(const input of ['alice','@example.test','a@b','x\n@y.test', '<x>@y.test',null])assert.equal(normalizeEmail(input),null);
});
test('persist hash only; seven-day expiration; omit digest from owner listing',async db=>{
  const before=Date.now(), invite=await createInvitation(db,alice.email);
  assert.match(invite.token,/^[a-f0-9]{64}$/);
  const row=db.raw.prepare('SELECT * FROM invitations').get();
  assert.notEqual(row.token_hash,invite.token);
  assert.equal(row.token_hash,createHash('sha256').update(invite.token).digest('hex'));
  assert.ok(invite.expiresAt>=before+7*86400000&&invite.expiresAt<=Date.now()+7*86400000);
  assert.deepEqual(Object.keys((await listInvitations(db))[0]).sort(),['email','expires_at','id']);
});
test('correct email gets one membership and token is deleted',async db=>{
  const invite=await createInvitation(db,alice.email);
  assert.equal(await redeemInvitation(db,invite.token,alice),true);
  assert.equal(db.raw.prepare('SELECT COUNT(*) AS n FROM invitations').get().n,0);
  assert.equal(db.raw.prepare('SELECT status FROM memberships WHERE user_id=?').get(alice.id).status,'approved');
  assert.equal(await redeemInvitation(db,invite.token,alice),false);
});
test('wrong email cannot consume another tester invitation',async db=>{
  const invite=await createInvitation(db,alice.email);
  assert.equal(await redeemInvitation(db,invite.token,bob),false);
  assert.equal(db.raw.prepare('SELECT COUNT(*) AS n FROM invitations').get().n,1);
  assert.equal(db.raw.prepare('SELECT COUNT(*) AS n FROM memberships').get().n,0);
  assert.equal(await redeemInvitation(db,invite.token,alice),true);
});
test('simultaneous replay yields one winner',async db=>{
  const invite=await createInvitation(db,alice.email);
  const results=await Promise.all(Array.from({length:24},()=>redeemInvitation(db,invite.token,alice)));
  assert.equal(results.filter(Boolean).length,1);
  assert.equal(db.raw.prepare('SELECT COUNT(*) AS n FROM memberships').get().n,1);
});
test('same-email different IDs cannot both redeem',async db=>{
  const invite=await createInvitation(db,alice.email);
  const results=await Promise.all([redeemInvitation(db,invite.token,alice),redeemInvitation(db,invite.token,{...alice,id:'other-account'})]);
  assert.equal(results.filter(Boolean).length,1);
  assert.equal(db.raw.prepare('SELECT COUNT(*) AS n FROM memberships').get().n,1);
});
test('new invite replaces old link; stale cancellation cannot cancel replacement',async db=>{
  const first=await createInvitation(db,alice.email);
  const oldId=(await listInvitations(db))[0].id;
  const second=await createInvitation(db,alice.email);
  assert.equal(await cancelInvitation(db,oldId),false);
  assert.equal(await redeemInvitation(db,first.token,alice),false);
  assert.equal(await redeemInvitation(db,second.token,alice),true);
});
test('cancelled and expired links cannot be claimed',async db=>{
  const cancelled=await createInvitation(db,alice.email);
  assert.equal(await cancelInvitation(db,(await listInvitations(db))[0].id),true);
  assert.equal(await redeemInvitation(db,cancelled.token,alice),false);
  const expired=await createInvitation(db,alice.email);
  db.raw.exec('UPDATE invitations SET expires_at=1');
  assert.equal((await listInvitations(db)).length,0);
  assert.equal(await redeemInvitation(db,expired.token,alice),false);
});
test('invalid token never creates membership',async db=>{
  for(const token of [null,'', 'a'.repeat(63),'A'.repeat(64),"'; DROP TABLE memberships; --"])
    assert.equal(await redeemInvitation(db,token,alice),false);
  assert.equal(db.raw.prepare('SELECT COUNT(*) AS n FROM memberships').get().n,0);
});
test('failed membership insert rolls back claim and preserves invitation',async db=>{
  const invite=await createInvitation(db,alice.email);
  const oldId=(await listInvitations(db))[0].id;
  db.raw.exec("CREATE TRIGGER reject_membership BEFORE INSERT ON memberships BEGIN SELECT RAISE(ABORT,'test failure'); END");
  await assert.rejects(()=>redeemInvitation(db,invite.token,alice));
  assert.equal((await listInvitations(db))[0].id,oldId);
  db.raw.exec('DROP TRIGGER reject_membership');
  assert.equal(await redeemInvitation(db,invite.token,alice),true);
});
test('approved/denied/revoked membership blocks fresh self-enrollment',async db=>{
  await grant(db);
  for(const status of ['approved','denied','revoked']){
    db.raw.prepare('UPDATE memberships SET status=? WHERE user_id=?').run(status,alice.id);
    assert.equal(await createInvitation(db,alice.email),null);
  }
});
test('legacy pending request is approved with revision increment',async db=>{
  db.raw.prepare('INSERT INTO memberships(user_id,email,status,requested_at,updated_at) VALUES(?,?,?,?,?)').run(alice.id,alice.email,'pending',1,1);
  const invite=await createInvitation(db,alice.email);
  assert.equal(await redeemInvitation(db,invite.token,alice),true);
  const row=db.raw.prepare('SELECT * FROM memberships WHERE user_id=?').get(alice.id);
  assert.equal(row.status,'approved');assert.equal(row.revision,2);assert.equal(row.requested_at,1);
});
test('unrelated first visitor cannot claim owner; verified owner binds once',async db=>{
  assert.equal((await call(db,'/admin',{user:alice})).status,403);
  assert.equal(db.raw.prepare('SELECT COUNT(*) AS n FROM site_owner').get().n,0);
  assert.equal((await call(db,'/admin',{user:owner})).status,200);
  assert.equal(db.raw.prepare('SELECT user_id FROM site_owner').get().user_id,owner.id);
  assert.equal((await call(db,'/admin',{user:{...owner,id:'other-owner-id'}})).status,403);
});
test('anonymous and unapproved members cannot get program or owner download',async db=>{
  for(const path of ['/app','/admin','/admin/desktop'])assert.equal((await call(db,path)).status,401);
  for(const path of ['/app','/admin','/admin/desktop'])assert.equal((await call(db,path,{user:alice})).status,403);
});
test('approved member gets program but never owner console',async db=>{
  await grant(db);
  const response=await call(db,'/app',{user:alice});
  assert.equal(response.status,200);assert.equal(await response.text(),'PROTECTED_SYNTHETIC_PROGRAM');
  assert.match(response.headers.get('cache-control'),/no-store/);
  assert.equal((await call(db,'/admin',{user:alice})).status,403);
  assert.equal((await call(db,'/admin/desktop',{user:alice})).status,403);
});
test('non-owner cannot issue/cancel invites or change memberships',async db=>{
  await grant(db);
  for(const path of ['/admin/invites','/admin/invites/revoke','/admin/membership','/admin/people']){
    assert.equal((await call(db,path,{user:alice,method:'POST',body:{email:bob.email,id:'0'.repeat(36),user_id:alice.id,revision:'1',action:'approve'}})).status,403);
  }
});
test('owner issues a legacy invite for a listed person; response no-store and correct fragment URL',async db=>{
  await addPerson(db);
  const response=await call(db,'/admin/invites',{user:owner,method:'POST',body:{email:' ALICE@EXAMPLE.TEST '}});
  assert.equal(response.status,201);assert.match(response.headers.get('cache-control'),/no-store/);
  assert.match(await response.text(),/https:\/\/vinoryx\.example\.test\/invite#[a-f0-9]{64}/);
});
test('all mutations reject missing/wrong origin and unexpected content type',async db=>{
  for(const path of ['/admin/invites','/admin/invites/revoke','/admin/membership','/admin/people','/invite/accept']){
    for(const options of [{origin:null},{origin:'https://evil.example.test'},{type:'application/json'}]){
      assert.equal((await call(db,path,{user:owner,method:'POST',body:{email:alice.email},...options})).status,403);
    }
  }
});
test('GET cannot mutate; legacy public request route is closed',async db=>{
  for(const path of ['/admin/invites','/admin/invites/revoke','/admin/membership','/admin/people','/invite/accept'])assert.equal((await call(db,path,{user:owner})).status,405);
  assert.equal((await call(db,'/members/request',{user:alice,method:'POST',body:{}})).status,404);
});
test('revoke blocks next GET and HEAD; stale update rejected; owner can restore',async db=>{
  await grant(db);
  const args={user:owner,method:'POST',body:{user_id:alice.id,revision:'1',action:'revoke'}};
  assert.equal((await call(db,'/admin/membership',args)).status,303);
  for(const method of ['GET','HEAD'])assert.equal((await call(db,'/app',{user:alice,method})).status,403);
  assert.equal((await call(db,'/admin/membership',args)).status,409);
  assert.equal((await call(db,'/admin/membership',{user:owner,method:'POST',body:{user_id:alice.id,revision:'2',action:'approve'}})).status,303);
  assert.equal((await call(db,'/app',{user:alice})).status,200);
});
test('redeem route activates only correct signed-in account and rejects replay',async db=>{
  const invite=await createInvitation(db,alice.email);
  const options={method:'POST',body:{token:invite.token}};
  assert.equal((await call(db,'/invite/accept',options)).status,401);
  assert.equal((await call(db,'/invite/accept',{...options,user:bob})).status,410);
  assert.equal((await call(db,'/invite/accept',{...options,user:alice})).status,303);
  assert.equal((await call(db,'/invite/accept',{...options,user:alice})).status,410);
});
test('namespace differs per account; template refuses missing isolation marker',async()=>{
  assert.notEqual(await accountNamespace(alice.id),await accountNamespace(bob.id));
  const response=await personalizedProgram('<html>__VINORYX_ACCOUNT_NAMESPACE__</html>',alice.id);
  assert.equal(await response.text(),'<html>'+await accountNamespace(alice.id)+'</html>');
  await assert.rejects(()=>personalizedProgram('<html>no marker</html>',alice.id));
});
test('UI escapes untrusted email markup',async db=>{
  const response=await call(db,'/members',{user:{id:'markup-id',email:'<script>bad</script>@example.test'}});
  const html=await response.text();assert.ok(!html.includes('<script>bad</script>'));assert.ok(html.includes('&lt;script&gt;bad&lt;/script&gt;'));
});
test('database failure fails closed with 503',async()=>{
  const response=await portal(request('/app',{user:alice}),{DB:{prepare(){throw new Error('synthetic unavailable');}},OWNER_EMAIL:owner.email},program);
  assert.equal(response.status,503);assert.ok(!(await response.text()).includes('PROTECTED_SYNTHETIC_PROGRAM'));
});
test('guest and unapproved accounts never receive showcase content',async db=>{
  for(const path of ['/','/showcase']){
    for(const user of [null,alice]){
      const response=await call(db,path,{user});
      assert.ok(!(await response.text()).includes('PROTECTED_SYNTHETIC_SHOWCASE'));
      assert.match(response.headers.get('cache-control'),/no-store/);
    }
  }
});
test('showcase admits approved members and inserts owner shortcuts only for owner',async db=>{
  await grant(db);
  for(const path of ['/','/showcase']){
    const ownerResponse=await call(db,path,{user:owner});
    if(path==='/'){assert.equal(ownerResponse.status,303);assert.equal(ownerResponse.headers.get('location'),'/admin');}
    else {
      assert.equal(ownerResponse.status,200);
      const ownerHtml=await ownerResponse.text();
      assert.ok(ownerHtml.includes('PROTECTED_SYNTHETIC_SHOWCASE'));
      assert.ok(ownerHtml.includes('/admin#queue-alert'));
      assert.ok(ownerHtml.includes('/admin'));
      assert.ok(!ownerHtml.includes('<!--VINORYX_OWNER_TOOLS-->'));
    }
    const memberResponse=await call(db,path,{user:alice});
    assert.equal(memberResponse.status,200);
    const memberHtml=await memberResponse.text();
    assert.ok(memberHtml.includes('PROTECTED_SYNTHETIC_SHOWCASE'));
    assert.ok(!memberHtml.includes('queue-alert'));
    assert.ok(!memberHtml.includes('/admin'));
    assert.ok(!memberHtml.includes('<!--VINORYX_OWNER_TOOLS-->'));
    const head=await call(db,path,{user:alice,method:'HEAD'});
    assert.equal(head.status,200);assert.equal(await head.text(),'');
  }
});
test('former static showcase path is not served by the portal',async db=>{
  for(const user of [null,alice,owner])assert.equal(await call(db,'/showcase.html',{user}),null);
});
test('owner member entry redirects to hub with Queue Alert; member portal has no owner controls',async db=>{
  await grant(db);
  const entry=await call(db,'/members',{user:owner});assert.equal(entry.status,303);assert.equal(entry.headers.get('location'),'/admin');
  const ownerHtml=await (await call(db,'/admin',{user:owner})).text();
  assert.ok(ownerHtml.includes('id="queue-alert"'));
  assert.ok(ownerHtml.includes('id="popout-queue"'));
  assert.ok(ownerHtml.includes('/admin-hub.js'));
  for(const user of [null,alice,bob]){
    const markup=await (await call(db,'/members',{user})).text();
    assert.ok(!markup.includes('id="queue-alert"'));
    assert.ok(!markup.includes('id="popout-queue"'));
    assert.ok(!markup.includes('/workspace-tools.js'));
    assert.ok(!markup.includes('chris-queue-alert'));
  }
});
test('program callback receives server-derived owner role, never query claims',async db=>{
  await grant(db);
  const roles=[];
  const renderer=async ({owner})=>{roles.push(owner);return new Response('ROLE_AWARE_PROGRAM');};
  assert.equal((await portal(request('/app?owner=true',{user:alice}),env(db),renderer,showcase)).status,200);
  assert.equal((await portal(request('/app?owner=false',{user:owner}),env(db),renderer,showcase)).status,200);
  assert.deepEqual(roles,[false,true]);
});
test('console frame protection preserves legacy app PDF and inline script behavior',async db=>{
  const consoleResponse=await call(db,'/admin',{user:owner});
  assert.match(consoleResponse.headers.get('content-security-policy'),/frame-ancestors 'self'/);
  assert.match(consoleResponse.headers.get('content-security-policy'),/object-src 'none'/);
  const appResponse=await call(db,'/app',{user:owner});
  const policy=appResponse.headers.get('content-security-policy');
  assert.match(policy,/frame-ancestors 'self'/);
  assert.doesNotMatch(policy,/object-src|default-src|script-src|frame-src|child-src/);
  assert.equal(await appResponse.text(),'PROTECTED_SYNTHETIC_PROGRAM');
});

test('owner console seeds Kareem and Jake and offers an editable people directory',async db=>{
  const response=await callBeta(db,'/admin',{user:owner});
  assert.equal(response.status,200);const html=await response.text();
  assert.equal((html.match(/class="people-card"/g)||[]).length,2);
  for(const {name,email} of betaTesters){assert.ok(html.includes('<h3>'+name+'</h3>'));assert.ok(html.includes('<p class="person-email">'+email+'</p>'));}
  assert.ok(html.includes('id="person-add-email"'));
  assert.ok(html.includes('action="/admin/people"'));
  assert.equal(db.raw.prepare('SELECT COUNT(*) AS n FROM invitations').get().n,0);
});
test('legacy invitation creation rejects unlisted recipients without changing invitation state',async db=>{
  for(const email of [alice.email,bob.email,'mkusez+third@group1auto.com','jdenver@group1auto.com.evil.test']){
    const response=await callBeta(db,'/admin/invites',{user:owner,method:'POST',body:{email}});
    assert.equal(response.status,403,email);
  }
  assert.equal(db.raw.prepare('SELECT COUNT(*) AS n FROM invitations').get().n,0);
  assert.equal(db.raw.prepare('SELECT COUNT(*) AS n FROM memberships').get().n,0);
});
test('existing testers can still use normalized legacy links exactly once',async db=>{
  for(const user of [kareem,jake]){
    const created=await callBeta(db,'/admin/invites',{user:owner,method:'POST',body:{email:'  '+user.email.toUpperCase()+'  '}});
    assert.equal(created.status,201);
    const html=await created.text(),token=html.match(/\/invite#([a-f0-9]{64})/)?.[1];assert.ok(token);
    const row=db.raw.prepare('SELECT email FROM invitations WHERE email=?').get(user.email);assert.equal(row.email,user.email);
    const options={user:{...user,email:' '+user.email.toUpperCase()+' '},method:'POST',body:{token}};
    assert.equal((await callBeta(db,'/invite/accept',options)).status,303);
    assert.equal((await callBeta(db,'/invite/accept',options)).status,410);
    assert.equal(db.raw.prepare('SELECT COUNT(*) AS n FROM invitations WHERE email=?').get(user.email).n,0);
    assert.equal(db.raw.prepare('SELECT status FROM memberships WHERE user_id=?').get(user.id).status,'approved');
    assert.equal((await callBeta(db,'/app',{user})).status,200);
    assert.equal((await callBeta(db,'/app',{user,method:'HEAD'})).status,204);
    assert.equal((await callBeta(db,'/admin',{user})).status,403);
  }
  assert.equal(db.raw.prepare('SELECT COUNT(*) AS n FROM memberships').get().n,2);
  assert.equal(db.raw.prepare('SELECT COUNT(*) AS n FROM invitations').get().n,0);
});
test('configured seed refuses an unrelated old invitation without consuming it',async db=>{
  const invite=await createInvitation(db,alice.email);
  const before=db.raw.prepare('SELECT id,token_hash FROM invitations').get();
  const response=await callBeta(db,'/invite/accept',{user:alice,method:'POST',body:{token:invite.token}});
  assert.equal(response.status,410);
  assert.deepEqual(db.raw.prepare('SELECT id,token_hash FROM invitations').get(),before);
  assert.equal(db.raw.prepare('SELECT COUNT(*) AS n FROM memberships').get().n,0);
});
test('previously approved outsiders remain blocked until explicitly added to the directory',async db=>{
  await grant(db,alice);
  for(const path of ['/app','/','/showcase','/members'])for(const method of ['GET','HEAD']){
    const response=await callBeta(db,path,{user:alice,method});
    if(path==='/app')assert.equal(response.status,403);
    const html=await response.text();assert.ok(!html.includes('PROTECTED_SYNTHETIC_PROGRAM'));assert.ok(!html.includes('PROTECTED_SYNTHETIC_SHOWCASE'));assert.ok(!html.includes('id="queue-alert"'));
    assert.match(response.headers.get('cache-control'),/no-store/);
  }
  assert.equal(db.raw.prepare('SELECT status FROM memberships WHERE user_id=?').get(alice.id).status,'approved');
});
test('legacy approval cannot grant an account missing from the durable directory',async db=>{
  for(const [index,status] of ['pending','denied','revoked'].entries()){
    const id='third-status-'+index,email='third-'+index+'@example.test';
    db.raw.prepare('INSERT INTO memberships(user_id,email,status,requested_at,updated_at) VALUES(?,?,?,?,?)').run(id,email,status,1,1);
    const response=await callBeta(db,'/admin/membership',{user:owner,method:'POST',body:{user_id:id,revision:'1',action:'approve'}});
    assert.equal(response.status,403);
    const row=db.raw.prepare('SELECT status,revision FROM memberships WHERE user_id=?').get(id);assert.equal(row.status,status);assert.equal(row.revision,1);
  }
});
test('listed legacy pending accounts can be approved and every membership can be revoked',async db=>{
  db.raw.prepare('INSERT INTO memberships(user_id,email,status,requested_at,updated_at) VALUES(?,?,?,?,?)').run(kareem.id,kareem.email.toUpperCase(),'pending',1,1);
  assert.equal((await callBeta(db,'/admin/membership',{user:owner,method:'POST',body:{user_id:kareem.id,revision:'1',action:'approve'}})).status,303);
  assert.equal((await callBeta(db,'/app',{user:kareem})).status,200);
  assert.equal((await callBeta(db,'/admin/membership',{user:owner,method:'POST',body:{user_id:kareem.id,revision:'2',action:'revoke'}})).status,303);
  assert.equal((await callBeta(db,'/app',{user:kareem})).status,403);
  await grant(db,alice);
  assert.equal((await callBeta(db,'/admin/membership',{user:owner,method:'POST',body:{user_id:alice.id,revision:'1',action:'revoke'}})).status,303);
});
test('invalid initial beta seed fails closed while the owner can repair the editable directory',async db=>{
  await grant(db,kareem);
  db.raw.prepare('INSERT INTO memberships(user_id,email,status,requested_at,updated_at) VALUES(?,?,?,?,?)').run(jake.id,jake.email,'pending',1,1);
  const invitation=await createInvitation(db,jake.email),raw='{';
  assert.equal((await callBeta(db,'/admin/invites',{user:owner,method:'POST',body:{email:kareem.email}},raw)).status,403);
  assert.equal((await callBeta(db,'/invite/accept',{user:jake,method:'POST',body:{token:invitation.token}},raw)).status,410);
  assert.equal((await callBeta(db,'/app',{user:kareem},raw)).status,403);
  assert.equal((await callBeta(db,'/app',{user:kareem,method:'HEAD'},raw)).status,403);
  assert.equal((await callBeta(db,'/admin/membership',{user:owner,method:'POST',body:{user_id:jake.id,revision:'1',action:'approve'}},raw)).status,403);
  const admin=await callBeta(db,'/admin',{user:owner},raw);assert.equal(admin.status,200);
  assert.ok((await admin.text()).includes('id="person-add-email"'),'owner retains explicit recovery controls');
  const added=await callBeta(db,'/admin/people',{user:owner,method:'POST',body:{action:'add',name:'New tester',email:alice.email}},raw);
  assert.ok(added.ok);
  assert.equal((await callBeta(db,'/app',{user:alice},raw)).status,200,'explicit owner approval is authoritative');
  assert.equal(db.raw.prepare('SELECT status FROM memberships WHERE user_id=?').get(jake.id).status,'pending');
});
test('stored owner-managed directory remains authoritative when old beta settings change',async db=>{
  assert.equal((await callBeta(db,'/app',{user:kareem})).status,200);
  assert.equal((await callBeta(db,'/app',{user:kareem},'{')).status,200);
  assert.equal((await callBeta(db,'/app',{user:alice},JSON.stringify([{name:'Alice',email:alice.email},{name:'Jake',email:jake.email}]))).status,403,'a runtime change cannot silently add a person after initialization');
});
test('owner remains sole administrator and keeps app/download access under valid or invalid beta',async db=>{
  for(const raw of [betaSettings,'{']){
    assert.equal((await callBeta(db,'/admin',{user:owner},raw)).status,200);
    assert.equal((await callBeta(db,'/app',{user:owner},raw)).status,200);
    assert.equal((await callBeta(db,'/app',{user:owner,method:'HEAD'},raw)).status,204);
    assert.equal((await callBeta(db,'/admin/desktop',{user:owner},raw)).status,303);
    const entry=await callBeta(db,'/members',{user:owner},raw);assert.equal(entry.status,303);assert.equal(entry.headers.get('location'),'/admin');
    const html=await (await callBeta(db,'/admin',{user:owner},raw)).text();assert.ok(html.includes('id="queue-alert"'));
    assert.equal((await callBeta(db,'/admin',{user:{...owner,id:'other-owner-identity'}},raw)).status,403);
  }
  assert.equal(db.raw.prepare('SELECT COUNT(*) AS n FROM site_owner').get().n,1);
  assert.equal(db.raw.prepare('SELECT user_id FROM site_owner').get().user_id,owner.id);
  assert.equal(db.raw.prepare('SELECT COUNT(*) AS n FROM memberships').get().n,0);
});

const mediaInput={vin:'1FTFW1ED1RFA00001',year:'2024',make:'Ford',model:'F-150'};
test('vehicle media uses the same owner/member authorization and private response policy',async db=>{
  const options={method:'POST',body:mediaInput};
  assert.equal((await call(db,'/app/vehicle-media',options)).status,401);
  assert.equal((await call(db,'/app/vehicle-media',{...options,user:alice})).status,403);
  for(const user of [owner,alice]){
    if(user===alice){await addPerson(db,alice);await grant(db,alice);assert.equal((await call(db,'/app',{user:alice})).status,200);}
    const response=await call(db,'/app/vehicle-media',{...options,user});
    assert.equal(response.status,200);
    assert.match(response.headers.get('cache-control'),/private.*no-store/);
    assert.match(response.headers.get('content-type'),/^application\/json/);
    const data=await response.json();
    assert.equal(data.version,1);
    assert.equal(data.vin,mediaInput.vin);
    assert.equal(data.colorStatus,'not-configured');
  }
  db.raw.prepare('UPDATE memberships SET status=? WHERE user_id=?').run('revoked',alice.id);
  assert.equal((await call(db,'/app/vehicle-media',{...options,user:alice})).status,403);
});
test('vehicle media enforces the durable directory even on previously approved outsiders',async db=>{
  await grant(db,alice);await grant(db,kareem);
  const options={method:'POST',body:mediaInput};
  assert.equal((await callBeta(db,'/app/vehicle-media',{...options,user:alice})).status,403);
  assert.equal((await callBeta(db,'/app/vehicle-media',{...options,user:kareem})).status,200);
  assert.equal((await callBeta(db,'/app/vehicle-media',{...options,user:kareem},'{')).status,200,'initialized access is not revoked by a stale beta setting');
  assert.equal((await callBeta(db,'/app/vehicle-media',{...options,user:owner},'{')).status,200);
});
test('vehicle media rejects cross-origin, wrong content type and unsupported routes/methods',async db=>{
  for(const origin of [null,'https://evil.example','https://vinoryx.example.test.evil.example']){
    const response=await call(db,'/app/vehicle-media',{user:owner,method:'POST',body:mediaInput,origin});
    assert.equal(response.status,403);
    assert.match(response.headers.get('cache-control'),/no-store/);
  }
  assert.equal((await call(db,'/app/vehicle-media',{user:owner,method:'POST',body:mediaInput,type:'text/plain'})).status,403);
  for(const method of ['GET','HEAD','PUT','DELETE']){
    const response=await call(db,'/app/vehicle-media',{user:owner,method});
    assert.equal(response.status,405);assert.equal(response.headers.get('allow'),'POST');
  }
  assert.equal((await call(db,'/app/vehicle-media/arbitrary',{user:owner,method:'POST',body:mediaInput})).status,404);
});
test('vehicle media handles missing VIN without blocking YMM and rejects malformed payloads',async db=>{
  const send=body=>call(db,'/app/vehicle-media',{user:owner,method:'POST',body});
  const fallback=await send({...mediaInput,vin:''});
  assert.equal(fallback.status,200);assert.equal((await fallback.json()).vin,'');
  for(const body of [{...mediaInput,vin:'BAD'},{...mediaInput,make:''},{...mediaInput,year:'2024.5'},{...mediaInput,url:'https://evil.example'}]){
    assert.equal((await send(body)).status,400);
  }
  assert.equal((await send({...mediaInput,model:'X'.repeat(5000)})).status,413);
});

let failures=0;
for(const entry of tests){
  const db=new D1();
  try{await entry.run(db);console.log('PASS '+entry.name);}catch(error){failures++;console.error('FAIL '+entry.name+'\n'+error.stack);}finally{db.close();}
}
console.log(JSON.stringify({passed:tests.length-failures,failed:failures,total:tests.length,scope:'Real SQLite module tests; no production state, browser, or platform identity simulation'}));
process.exitCode=failures?1:0;
