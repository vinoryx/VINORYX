import assert from 'node:assert/strict';
import test from 'node:test';
import { pathToFileURL } from 'node:url';

const root = process.env.VINORYX_REVIEW_ROOT || new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const { betaPolicy, betaAllows } = await import(pathToFileURL(root + '/lib/beta-policy.mjs'));
const { adminView } = await import(pathToFileURL(root + '/lib/console.mjs'));
const testers = [
  {name:'Kareem',email:'fictional3@example.test'},
  {name:'Jake',email:'fictional4@example.test'},
];
const valid = JSON.stringify(testers);
const admin = (list, extra = {}) => adminView({rows:[],counts:{all:0,pending:0,approved:0,denied:0,revoked:0},page:1,pages:1,filter:'all',testers:list,...extra});

test('configured beta accepts exactly the two named recipients',()=>{
  assert.deepEqual(betaPolicy(valid),{configured:true,valid:true,testers});
  const policy=betaPolicy(valid);
  for(const tester of testers)assert.equal(betaAllows(policy,tester.email),true);
  assert.equal(betaAllows(policy,'third@example.test'),false);
});

test('policy normalizes case and surrounding whitespace, preserves exact email identity',()=>{
  const policy=betaPolicy(JSON.stringify([{name:' Kareem ',email:' fictional6@example.test '},{name:' Jake ',email:' fictional7@example.test '} ]));
  assert.deepEqual(policy.testers,testers);
  assert.equal(betaAllows(policy,'  fictional6@example.test  '),true);
  assert.equal(betaAllows(policy,'fictional7@example.test'),true);
  for(const email of ['fictional8@example.test','fictional9@example.test','jdenver@another.example.test','fictional10@example.test','fictional3@example.test.evil.test',null,''])
    assert.equal(betaAllows(policy,email),false,String(email));
});

test('configured malformed JSON, wrong counts and missing fields fail closed',()=>{
  const bad = ['{',' ','null','true','42','"two"','{}','[]',JSON.stringify(testers.slice(0,1)),
    JSON.stringify([...testers,{name:'Third',email:'third@example.test'}]),
    JSON.stringify([null,testers[1]]),JSON.stringify([{email:testers[0].email},testers[1]]),
    JSON.stringify([{name:' ',email:testers[0].email},testers[1]]),JSON.stringify([{name:'Kareem'},testers[1]])];
  for(const raw of bad){
    const policy=betaPolicy(raw);
    assert.deepEqual(policy,{configured:true,valid:false,testers:[]},raw);
    assert.equal(betaAllows(policy,testers[0].email),false,raw);
    assert.equal(betaAllows(policy,'third@example.test'),false,raw);
  }
});

test('duplicate normalized recipients and malformed emails fail closed',()=>{
  const bad=[
    [{name:'First',email:'fictional6@example.test'},{name:'Second',email:' fictional3@example.test '}],
    [{name:'First',email:'missing-at'},testers[1]],
    [{name:'First',email:'@group1auto.com'},testers[1]],
    [{name:'First',email:'bad\fictional11@example.test'},testers[1]],
    [{name:'First',email:'<bad>@group1auto.com'},testers[1]],
  ];
  for(const rows of bad){const policy=betaPolicy(JSON.stringify(rows));assert.equal(policy.valid,false);assert.equal(betaAllows(policy,testers[1].email),false);}
});

test('omitted beta setting intentionally preserves the legacy owner-managed model',()=>{
  // This backward-compatible branch is distinct from malformed configured JSON.
  for(const raw of [undefined,null,'']){
    const policy=betaPolicy(raw);
    assert.deepEqual(policy,{configured:false,valid:true,testers:[]});
    assert.equal(betaAllows(policy,'synthetic@example.test'),true);
  }
});

test('configured admin UI renders two named cards, fixed recipient values and no free-form invite input',()=>{
  const html=admin(betaPolicy(valid).testers);
  assert.equal((html.match(/class="tester-card"/g)||[]).length,2);
  for(const {name,email} of testers){
    assert.ok(html.includes('<h3>'+name+'</h3>'));
    assert.ok(html.includes('type="hidden" name="email" value="'+email+'"'));
    assert.ok(html.includes('aria-label="Create invitation for '+name+'"'));
  }
  assert.doesNotMatch(html,/id="tester-email"/);
  assert.match(html,/Two-person private beta/);
  assert.match(html,/Create one-use link/);
});

test('invalid configured beta UI pauses invitations without reverting to unrestricted form',()=>{
  const policy=betaPolicy('{');
  const html=admin(policy.testers,{notice:'Beta invitations are paused because the tester list needs correction.'});
  assert.doesNotMatch(html,/class="tester-card"|id="tester-email"|action="\/admin\/invites"/);
  assert.match(html,/Invitations are paused/);
});

test('named tester cards escape text and attribute contexts',()=>{
  const html=admin([
    {name:'Kareem <img src=x onerror=alert(1)> & "one"',email:'evil" autofocus onfocus="alert(1)@example.test'},
    {name:"Jake's <script>alert(2)</script>",email:'jake&co@example.test'},
  ]);
  assert.doesNotMatch(html,/<img src=x|<script>alert\(2\)|value="evil" autofocus/);
  assert.match(html,/&lt;img src=x onerror=alert\(1\)&gt; &amp; &quot;one&quot;/);
  assert.match(html,/value="evil&quot; autofocus onfocus=&quot;alert\(1\)@example\.test"/);
  assert.match(html,/Jake&#39;s &lt;script&gt;alert\(2\)&lt;\/script&gt;/);
  assert.match(html,/jake&amp;co@example\.test/);
});

test('long names are bounded without changing which two emails are allowed',()=>{
  const policy=betaPolicy(JSON.stringify([{name:'A'.repeat(500),email:testers[0].email},testers[1]]));
  assert.equal(policy.valid,true);assert.equal(policy.testers[0].name.length,100);
  assert.equal(betaAllows(policy,testers[0].email),true);assert.equal(betaAllows(policy,'third@example.test'),false);
});
