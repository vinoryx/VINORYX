import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync, readdirSync} from 'node:fs';
import {portal} from '../lib/membership.mjs';
import {createHostedProgramLoader} from '../lib/hosted-program.mjs';
import {accountNamespace} from '../lib/program.mjs';

class D1 {
  constructor() {
    this.raw = new DatabaseSync(':memory:');
    for (const name of readdirSync(new URL('../drizzle/', import.meta.url)).filter(name => /^\d+.*\.sql$/.test(name)).sort()) {
      this.raw.exec(readFileSync(new URL('../drizzle/' + name, import.meta.url), 'utf8'));
    }
  }
  prepare(sql) {
    const db = this.raw;
    return {args: [], bind(...args) {this.args = args; return this;},
      runSync() {return {meta: {changes: Number(db.prepare(sql).run(...this.args).changes)}};},
      async run() {return this.runSync();}, async first() {return db.prepare(sql).get(...this.args) || null;},
      async all() {return {results: db.prepare(sql).all(...this.args)};}};
  }
  async batch(statements) {
    this.raw.exec('BEGIN IMMEDIATE');
    try {const out = statements.map(statement => statement.runSync()); this.raw.exec('COMMIT'); return out;}
    catch (error) {this.raw.exec('ROLLBACK'); throw error;}
  }
  close() {this.raw.close();}
}

const origin='https://vinoryx.example.test',path='/app/queue/pushover';
const owner={id:'owner-sound-fixture',email:'owner@example.test'};
const token='A'.repeat(30),user='B'.repeat(30);
const settings={operation:'notify',token,user,sound:'vinoryx_queue',kind:'call',eventId:'fixture-event-1'};
function send(db,{identity=owner,method='POST',requestOrigin=origin,type='application/json',body=JSON.stringify(settings),headers:extra={}}={}){
  const headers={'Content-Type':type,...extra};if(requestOrigin!==null)headers.Origin=requestOrigin;
  if(identity){headers['oai-authenticated-user-id']=identity.id;headers['oai-authenticated-user-email']=identity.email;}
  return portal(new Request(origin+path,{method,headers,body:['GET','HEAD'].includes(method)?undefined:body}),{DB:db,OWNER_EMAIL:owner.email},async()=>new Response('unused program'));
}

test('phone sound relay permits authorized owner and member JSON POSTs from the exact application origin',async t=>{
  const db=new D1();t.after(()=>db.raw.close());let calls=0;
  t.mock.method(globalThis,'fetch',async()=>{calls++;return new Response(JSON.stringify({status:1,request:'fixture-receipt'}));});
  for(const method of ['GET','HEAD','PUT'])assert.equal((await send(db,{method})).status,405);
  for(const requestOrigin of [null,'https://other.example','https://vinoryx.example.test.evil.example'])assert.equal((await send(db,{requestOrigin})).status,403);
  assert.equal((await send(db,{type:'application/x-www-form-urlencoded'})).status,403);
  assert.equal((await send(db,{identity:null})).status,401);
  // Bind the sole owner; an account with the same email must not inherit it.
  assert.equal((await send(db)).status,200);assert.equal(calls,1);
  const member={id:'ordinary-member',email:'member@example.test'};
  db.raw.prepare('INSERT INTO memberships(user_id,email,status,requested_at,updated_at) VALUES(?,?,?,?,?)').run(member.id,member.email,'approved',1,1);
  db.raw.prepare("INSERT INTO access_people(id,name,email,organization,state,user_id,revision,created_at,updated_at,last_operation_id) VALUES(?,?,?,'','allowed',?,1,1,1,'add')").run('test-member','Demo',member.email,member.id);
  assert.equal((await send(db,{identity:member})).status,200);
  db.raw.prepare("UPDATE access_people SET state = 'paused' WHERE id = 'test-member'").run();
  for(const identity of [member,{id:'different-owner-id',email:owner.email}])assert.equal((await send(db,{identity})).status,403);
  assert.equal(calls,2,'rejected requests do not reach the notification provider');
});

test('phone sound relay rejects oversized and malformed bodies without forwarding or echoing secrets',async t=>{
  const db=new D1();t.after(()=>db.raw.close());let calls=0;
  t.mock.method(globalThis,'fetch',async()=>{calls++;throw Error('must not forward');});
  for(const [body,status]of [['{broken',400],['x'.repeat(8193),413],['null',400],['[]',400]]){
    const response=await send(db,{body});assert.equal(response.status,status);assert.match(response.headers.get('cache-control'),/no-store/);
    const text=await response.text();assert.ok(!text.includes(token));assert.ok(!text.includes(user));
  }
  assert.equal((await send(db,{headers:{'Content-Length':'999999'}})).status,413);
  assert.equal(calls,0);
});

test('authorized phone sound lookup uses only the fixed provider and returns no token or key',async t=>{
  const db=new D1();t.after(()=>db.raw.close());const requests=[];
  t.mock.method(globalThis,'fetch',async(url,options)=>{requests.push({url:String(url),options});return new Response(JSON.stringify({status:1,sounds:{vinoryx_queue:'VINORYX Queue',cosmic:'Cosmic'}}));});
  const response=await send(db,{body:JSON.stringify({operation:'sounds',token})});assert.equal(response.status,200);
  const text=await response.text();assert.ok(!text.includes(token));assert.ok(!text.includes(user));
  assert.deepEqual(JSON.parse(text),{ok:true,sounds:{vinoryx_queue:'VINORYX Queue',cosmic:'Cosmic'}});
  const url=new URL(requests[0].url);assert.equal(url.origin,'https://api.pushover.net');assert.equal(url.pathname,'/1/sounds.json');
  assert.equal(requests[0].options.redirect,'error');assert.equal(requests[0].options.credentials,'omit');
});

test('the separate monitor uses the same account-scoped queue as Home and honors revoked access', async t => {
  const db = new D1();
  t.after(() => db.close());
  const member = {id:'monitor-invitee', email:'monitor@example.test'};
  const environment = {DB:db, OWNER_EMAIL:owner.email, BETA_TESTERS:JSON.stringify([
    {name:'Synthetic manager', email:member.email}, {name:'Second manager',email:'second@example.test'}
  ])};
  const queueEmbedded = readFileSync(new URL('../lib/queue-embedded.js', import.meta.url), 'utf8');
  const load = createHostedProgramLoader({queueEmbedded});
  function open(identity, method = 'GET') {
    const headers = identity ? {'oai-authenticated-user-id':identity.id, 'oai-authenticated-user-email':identity.email} : {};
    return portal(new Request(origin + '/app/queue', {method, headers}), environment, load);
  }
  assert.equal((await open(null)).status, 401);
  for (const identity of [owner, member]) {
    const response = await open(identity);
    assert.equal(response.status, 200);
    assert.match(response.headers.get('cache-control'), /private, no-store/);
    const html = await response.text();
    const namespace = await accountNamespace(identity.id);
    assert.ok(html.includes("const ns='" + namespace + "'"));
    assert.ok(!html.includes('__QUEUE_ACCOUNT_NAMESPACE__'));
    assert.match(html, /vinoryx-queue:/);
    assert.match(html, /id="applyArea"/);
    const head = await open(identity, 'HEAD');
    assert.equal(head.status, 200);
    assert.equal(await head.text(), '');
  }
  db.raw.prepare("UPDATE access_people SET state='paused' WHERE email=?").run(member.email);
  assert.equal((await open(member)).status, 403);
  assert.equal((await open({id:'outsider', email:'outside@example.test'})).status, 403);
});
