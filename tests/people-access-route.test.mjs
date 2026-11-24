import assert from 'node:assert/strict';
import test from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { portal } from '../lib/membership.mjs';
import { accountNamespace } from '../lib/program.mjs';

// Exercise real route authorization and SQL transactions against synthetic,
// in-memory accounts. No hosted identity service or production data is used.
class D1 {
  constructor() {
    this.raw = new DatabaseSync(':memory:');
    for (const name of readdirSync(new URL('../drizzle/', import.meta.url)).filter(name => /^\d+.*\.sql$/.test(name)).sort()) {
      this.raw.exec(readFileSync(new URL('../drizzle/' + name, import.meta.url), 'utf8'));
    }
  }
  withSession() { return this; }
  prepare(sql) {
    const db = this.raw;
    return { args: [], bind(...args) { this.args = args; return this; },
      runSync() { return {success: true, meta: {changes: Number(db.prepare(sql).run(...this.args).changes)}}; },
      async run() { return this.runSync(); },
      async first() { return db.prepare(sql).get(...this.args) || null; },
      async all() { return {results: db.prepare(sql).all(...this.args)}; },
    };
  }
  async batch(statements) {
    this.raw.exec('BEGIN IMMEDIATE');
    try { const results = statements.map(statement => statement.runSync()); this.raw.exec('COMMIT'); return results; }
    catch (error) { this.raw.exec('ROLLBACK'); throw error; }
  }
  close() { this.raw.close(); }
}

const origin = 'https://vinoryx.example.test';
const owner = {id: 'route-owner', email: 'owner@example.test'};
const alex = {id: 'route-alex', email: 'alex@example.test'};
const jamie = {id: 'route-jamie', email: 'jamie@example.test'};
const outsider = {id: 'route-outsider', email: 'outsider@example.test'};
const beta = JSON.stringify([{name: 'Alex Reviewer', email: alex.email}, {name: 'Jamie Tester', email: jamie.email}]);

function request(path, {user = owner, method = 'GET', body, originHeader = origin, fetchSite, type = 'application/x-www-form-urlencoded', purpose} = {}) {
  const headers = new Headers();
  if (user) {
    headers.set('oai-authenticated-user-id', user.id);
    headers.set('oai-authenticated-user-email', user.email);
  }
  if (method === 'POST') {
    if (originHeader !== null) headers.set('Origin', originHeader);
    headers.set('Content-Type', type);
  }
  if (fetchSite) headers.set('Sec-Fetch-Site', fetchSite);
  if (purpose) headers.set('Sec-Purpose', purpose);
  return new Request(origin + path, {method, headers, body: body ? new URLSearchParams(body) : undefined});
}

function fixture(t, rawBeta = beta) {
  const db = new D1(); t.after(() => db.close());
  const env = {DB: db, OWNER_EMAIL: owner.email, BETA_TESTERS: rawBeta};
  const program = async ({request: input, owner: ownerRole}) => new Response(JSON.stringify({
    namespace: await accountNamespace(input.headers.get('oai-authenticated-user-id')),
    owner: ownerRole,
  }));
  const call = (path, options) => portal(request(path, options), env, program, '<main>PRIVATE_SHOWCASE<!--VINORYX_OWNER_TOOLS--></main>');
  const edit = (action, fields = {}, options = {}) => call('/admin/people', {method: 'POST', body: {action, ...fields}, ...options});
  const person = email => db.raw.prepare('SELECT * FROM access_people WHERE email = ?').get(email);
  return {db, env, call, edit, person};
}

test('existing listed friends use the ordinary app link without a second invitation', async t => {
  const {db, call, person} = fixture(t);
  for (const user of [alex, jamie]) {
    const response = await call('/app', {user});
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {namespace: await accountNamespace(user.id), owner: false});
    assert.equal(person(user.email).user_id, user.id);
    assert.equal(db.raw.prepare('SELECT status FROM memberships WHERE user_id = ?').get(user.id).status, 'approved');
    assert.equal((await call('/invite', {user})).headers.get('location'), '/app');
    assert.equal((await call('/app', {user, method: 'HEAD'})).status, 204);
    assert.equal((await call('/admin', {user})).status, 403);
  }
  assert.equal(db.raw.prepare('SELECT COUNT(*) AS n FROM invitations').get().n, 0);
});

test('missing identity, unlisted email and a second ID for an existing email cannot obtain the program', async t => {
  const {call} = fixture(t);
  assert.equal((await call('/app', {user: null})).status, 401);
  assert.equal((await call('/app', {user: outsider})).status, 403);
  assert.equal((await call('/app', {user: alex})).status, 200);
  assert.equal((await call('/app', {user: {...alex, id: 'different-account-id'}})).status, 403);
  for (const path of ['/admin', '/admin/desktop']) assert.equal((await call(path, {user: alex})).status, 403);
  const markup = await (await call('/app', {user: outsider})).text();
  assert.match(markup, /Switch ChatGPT account/);
  assert.ok(markup.includes(outsider.email));
  assert.ok(!markup.includes(alex.email) && !markup.includes(jamie.email));
});

test('HEAD and speculative navigation do not enroll a listed friend', async t => {
  const {db, call, person} = fixture(t);
  assert.equal((await call('/app', {user: alex, method: 'HEAD'})).status, 403);
  assert.equal((await call('/app', {user: alex, purpose: 'prefetch;prerender'})).status, 403);
  assert.equal(person(alex.email).user_id, null);
  assert.equal(db.raw.prepare('SELECT COUNT(*) AS n FROM memberships').get().n, 0);
  assert.equal((await call('/app', {user: alex})).status, 200);
  assert.equal((await call('/app', {user: alex, method: 'HEAD'})).status, 204);
});

test('a browser null Origin is accepted only with browser-proven same-origin Fetch Metadata', async t => {
  const {call, edit, person} = fixture(t);
  for (const [index, originHeader] of ['null', null].entries()) {
    const email = `new-person-${index}@example.test`;
    const response = await edit('add', {name: 'New Person', email}, {originHeader, fetchSite: 'same-origin'});
    assert.ok(response.status >= 200 && response.status < 300, String(response.status));
    assert.ok(person(email));
  }
  const cases = [
    {originHeader: 'null'}, {originHeader: null},
    {originHeader: 'null', fetchSite: 'cross-site'},
    {originHeader: 'null', fetchSite: 'same-site'},
    {originHeader: 'https://evil.example.test', fetchSite: 'same-origin'},
    {originHeader: origin, fetchSite: 'cross-site'},
    {originHeader: origin, fetchSite: 'same-origin', type: 'application/json'},
  ];
  for (const [index, options] of cases.entries()) {
    const email = `blocked-${index}@example.test`;
    assert.equal((await edit('add', {name: 'Blocked', email}, options)).status, 403);
    assert.equal(person(email), undefined);
  }
  assert.equal((await call('/admin/people')).status, 405);
});

test('the owner can add, edit, pause and resume beyond the original two-person seed', async t => {
  const {call, edit, person} = fixture(t);
  const riley = {id: 'route-riley', email: 'riley@example.test'};
  let response = await edit('add', {name: 'Riley', email: '  RILEY@EXAMPLE.TEST  ', organization: 'Example Motors'});
  assert.ok(response.ok);
  assert.equal(person(riley.email).organization, 'Example Motors');
  assert.equal((await call('/app', {user: riley})).status, 200);
  let row = person(riley.email);
  response = await edit('edit', {id: row.id, revision: row.revision, name: 'Riley Updated', email: row.email, organization: 'Updated Motors'});
  assert.ok(response.ok);
  assert.equal(person(riley.email).user_id, riley.id);
  assert.equal(person(riley.email).name, 'Riley Updated');
  assert.equal((await edit('edit', {id: row.id, revision: row.revision, name: 'Stale Name', email: row.email})).status, 409);
  assert.equal(person(riley.email).name, 'Riley Updated');
  row = person(riley.email);
  assert.ok((await edit('pause', {id: row.id, revision: row.revision})).ok);
  for (const method of ['GET', 'HEAD']) assert.equal((await call('/app', {user: riley, method})).status, 403);
  row = person(riley.email);
  assert.ok((await edit('resume', {id: row.id, revision: row.revision})).ok);
  assert.equal((await call('/app', {user: riley})).status, 200);
  assert.equal(person(riley.email).user_id, riley.id);
});

test('replacement stops the old account without transferring its identity or saved-work namespace', async t => {
  const {db, call, edit, person} = fixture(t);
  await call('/app', {user: alex});
  const before = person(alex.email), replacement = {id: 'route-morgan', email: 'morgan@example.test'};
  const unconfirmed = await edit('replace', {id: before.id, revision: before.revision, name: 'Morgan', email: replacement.email});
  assert.equal(unconfirmed.status, 400);
  assert.equal(person(alex.email).state, 'allowed');
  assert.equal(person(replacement.email), undefined);
  const response = await edit('replace', {id: before.id, revision: before.revision, name: 'Morgan', email: replacement.email, organization: 'Example Motors', confirm_replace: 'yes'});
  assert.ok(response.ok);
  assert.equal(person(alex.email).state, 'removed');
  assert.equal(person(alex.email).user_id, alex.id);
  assert.equal(person(replacement.email).user_id, null);
  assert.notEqual(person(replacement.email).id, before.id);
  assert.equal(db.raw.prepare('SELECT status FROM memberships WHERE user_id = ?').get(alex.id).status, 'revoked');
  assert.equal((await call('/app', {user: alex})).status, 403);
  const next = await call('/app', {user: replacement});
  assert.equal(next.status, 200);
  assert.equal((await next.json()).namespace, await accountNamespace(replacement.id));
  assert.notEqual(await accountNamespace(alex.id), await accountNamespace(replacement.id));
  await call('/admin');
  assert.equal(person(alex.email).state, 'removed', 'old beta setting cannot repopulate a replaced person');
});

test('removal is reversible and a stale edit cannot silently reinstate access', async t => {
  const {call, edit, person} = fixture(t);
  await call('/app', {user: alex});
  const before = person(alex.email);
  assert.ok((await edit('remove', {id: before.id, revision: before.revision})).ok);
  assert.equal((await call('/app', {user: alex})).status, 403);
  assert.equal((await edit('resume', {id: before.id, revision: before.revision})).status, 409);
  const removed = person(alex.email);
  assert.ok((await edit('resume', {id: removed.id, revision: removed.revision})).ok);
  assert.equal(person(alex.email).id, before.id);
  assert.equal(person(alex.email).user_id, alex.id);
  assert.equal((await call('/app', {user: alex})).status, 200);
});

test('people mutations are owner-only and cannot replace or impersonate the owner', async t => {
  const {call, edit, person} = fixture(t);
  await call('/admin');
  for (const user of [null, alex, outsider, {...owner, id: 'other-owner-account'}]) {
    const response = await edit('add', {name: 'Blocked', email: 'blocked@example.test'}, {user});
    assert.equal(response.status, user ? 403 : 401);
    assert.equal(person('blocked@example.test'), undefined);
  }
  const existing = person(alex.email);
  assert.ok(!(await edit('add', {name: 'Fake owner', email: owner.email})).ok);
  assert.ok(!(await edit('replace', {id: existing.id, revision: existing.revision, name: 'Fake owner', email: owner.email, confirm_replace: 'yes'})).ok);
  assert.equal(person(alex.email).state, 'allowed');
  assert.equal((await call('/admin')).status, 200);
});

test('legacy revoked and denied membership stays blocked until an explicit owner resume', async t => {
  const {db, call, edit, person} = fixture(t);
  for (const [user, status] of [[alex, 'revoked'], [jamie, 'denied']]) {
    db.raw.prepare('INSERT INTO memberships(user_id,email,status,requested_at,updated_at) VALUES(?,?,?,?,?)').run(user.id, user.email, status, 1, 1);
  }
  for (const user of [alex, jamie]) {
    assert.equal((await call('/app', {user})).status, 403);
    const row = person(user.email);
    assert.ok((await edit('resume', {id: row.id, revision: row.revision})).ok);
    assert.equal((await call('/app', {user})).status, 200);
  }
});

test('directory notices escape member input and cannot redirect the owner off-site', async t => {
  const {call, edit, person} = fixture(t);
  const name = '<script>alert("member")</script>';
  const created = await edit('add', {name, email: 'markup@example.test', organization: '<img src=x onerror=alert(1)>', return_to: 'https://evil.example.test/admin'});
  assert.ok(created.ok);
  const markup = await created.text();
  assert.ok(!markup.includes(name));
  assert.ok(markup.includes('&lt;script&gt;'));
  assert.ok(!markup.includes('data-return-to="https://evil.example.test'));
  assert.ok(person('markup@example.test'));
  const ownerHTML = await (await call('/admin?status=ready&q=markup')).text();
  assert.ok(ownerHTML.includes('data-return-to="/admin?status=ready&amp;q=markup"'));
  assert.ok(ownerHTML.includes('Viewer') && ownerHTML.includes('Sharing'), 'the separate hosting viewer step is disclosed');
});
