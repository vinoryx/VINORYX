import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync, readdirSync} from 'node:fs';
import {ensureAccessDirectory, listAccessPeople, mutateAccessPerson, ensurePersonMembership} from '../lib/access-directory.mjs';
import {createInvitation, listInvitations} from '../lib/invites.mjs';
import {accountNamespace} from '../lib/program.mjs';

// Actual production SQL in SQLite, including transactional D1 batch behavior.
// Fixtures are synthetic; no hosted account, sharing grant or invitation is used.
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
    if (this.beforeBatch) {const hook = this.beforeBatch; this.beforeBatch = null; hook();}
    this.raw.exec('BEGIN IMMEDIATE');
    try {const out = statements.map(statement => statement.runSync()); this.raw.exec('COMMIT'); return out;}
    catch (error) {this.raw.exec('ROLLBACK'); throw error;}
  }
  close() {this.raw.close();}
}

const owner = {id: 'owner-directory-synthetic', email: 'owner@example.test'};
const alex = {id: 'alex-directory-synthetic', email: 'alex@example.test'};
const jamie = {id: 'jamie-directory-synthetic', email: 'jamie@example.test'};
const taylor = {id: 'taylor-directory-synthetic', email: 'taylor@example.test'};
const beta = {configured: true, valid: true, testers: [{name: 'Alex Reviewer', email: alex.email}, {name: 'Jamie Tester', email: jamie.email}]};
const emptyBeta = {configured: false, valid: true, testers: []};
const tests = [], test = (name, run) => tests.push({name, run});
const seed = (db, policy = beta) => ensureAccessDirectory(db, policy, owner.email);
const people = db => listAccessPeople(db);
const person = async (db, email = alex.email) => (await people(db)).find(row => row.email === email);
const mutate = (db, args) => mutateAccessPerson(db, {...args, owner});
const act = (db, p, action, extra = {}) => mutate(db, {action, id: p.id, revision: p.revision, ...extra});
const member = (db, user = alex, status = 'approved') => db.raw.prepare('INSERT INTO memberships (user_id,email,status,requested_at,updated_at) VALUES (?,?,?,?,?)').run(user.id, user.email, status, 10, 20);
const count = (db, table) => Number(db.raw.prepare('SELECT COUNT(*) AS total FROM ' + table).get().total);

test('migration is additive and initial seed preserves the configured people exactly once', async db => {
  await seed(db); const original = await people(db);
  assert.equal(original.length, 2); assert.ok(original.every(row => row.state === 'allowed' && row.user_id === null && row.ready));
  assert.equal(count(db, 'memberships'), 0); assert.equal(count(db, 'access_directory_state'), 1);
  await seed(db, {...beta, testers: [{name: 'Unrequested', email: taylor.email}]});
  assert.deepEqual(await people(db), original);
});

test('parallel initialization produces one roster and marker', async db => {
  await Promise.all(Array.from({length: 10}, () => seed(db)));
  assert.equal(count(db, 'access_people'), 2); assert.equal(count(db, 'access_directory_state'), 1);
});

test('invalid initial setting is recoverable only through explicit owner Add', async db => {
  assert.deepEqual(await seed(db, {configured: true, valid: false, testers: []}), {initialized: false, invalidSeed: true});
  assert.equal(count(db, 'access_people'), 0); assert.equal(count(db, 'access_directory_state'), 0);
  assert.equal((await ensurePersonMembership(db, alex, {allowBind: true})).status, 'none');
  const invalid = await mutate(db, {action: 'add', name: '', email: taylor.email});
  assert.equal(invalid.status, 400); assert.equal(count(db, 'access_directory_state'), 0);
  const added = await mutate(db, {action: 'add', name: 'Taylor', email: taylor.email});
  assert.equal(added.ok, true); assert.equal(count(db, 'access_directory_state'), 1);
  await seed(db); assert.deepEqual((await people(db)).map(row => row.email), [taylor.email]);
});

test('legacy seed retains membership, invitation, and blocked-state history', async db => {
  member(db, alex, 'denied'); member(db, jamie, 'revoked'); member(db, taylor, 'approved');
  const inviteEmail = 'invited@example.test'; await createInvitation(db, inviteEmail);
  await createInvitation(db, 'expired@example.test'); db.raw.prepare('UPDATE invitations SET expires_at=1 WHERE email=?').run('expired@example.test');
  await seed(db, emptyBeta);
  const rows = await people(db); assert.equal(rows.length, 4);
  for (const [user, status] of [[alex, 'denied'], [jamie, 'revoked']]) {
    const row = rows.find(p => p.email === user.email); assert.equal(row.state, 'paused'); assert.equal(row.user_id, user.id);
    assert.equal(row.member.status, status); assert.equal((await ensurePersonMembership(db, user, {allowBind: true})).status, status);
  }
  assert.equal((await person(db, inviteEmail)).state, 'allowed'); assert.equal((await person(db, taylor.email)).member.status, 'approved');
});

test('HEAD-style checks do not enroll; direct permitted visit binds once and consumes old invite', async db => {
  const invitation = await createInvitation(db, alex.email); assert.ok(invitation.token); await seed(db);
  const before = await person(db);
  assert.equal((await ensurePersonMembership(db, alex, {allowBind: false})).status, 'none');
  assert.equal(count(db, 'memberships'), 0); assert.equal((await person(db)).revision, before.revision);
  assert.equal((await listInvitations(db)).length, 1);
  const enrolled = await ensurePersonMembership(db, alex, {allowBind: true}); assert.equal(enrolled.status, 'approved');
  assert.equal(count(db, 'memberships'), 1); assert.equal((await listInvitations(db)).length, 0);
  const after = await person(db); assert.equal(after.user_id, alex.id); assert.equal(after.member.status, 'approved');
  await ensurePersonMembership(db, alex, {allowBind: true}); assert.equal((await person(db)).revision, after.revision);
});

test('unknown identity, missing identity, owner and same-email replacement ID cannot self-enroll', async db => {
  await seed(db);
  for (const user of [null, {}, {id: 'x'}, taylor, owner]) assert.equal((await ensurePersonMembership(db, user, {allowBind: true})).status, 'none');
  await ensurePersonMembership(db, alex, {allowBind: true});
  assert.equal((await ensurePersonMembership(db, {...alex, id: 'another-id'}, {allowBind: true})).status, 'none');
  assert.equal(count(db, 'memberships'), 1);
});

test('parallel first visits create one membership; a racing second ID cannot inherit it', async db => {
  await seed(db);
  const outcomes = await Promise.all(Array.from({length: 8}, (_, i) => ensurePersonMembership(db, {...alex, id: i === 7 ? 'different-id' : alex.id}, {allowBind: true})));
  assert.ok(outcomes.slice(0, 7).every(outcome => outcome.status === 'approved'));
  assert.equal(outcomes[7].status, 'none'); assert.equal(count(db, 'memberships'), 1);
});

test('Add persists a third person and normalizes email without changing existing grants', async db => {
  await seed(db);
  const added = await mutate(db, {action: 'add', name: 'Taylor', email: '  TAYLOR@EXAMPLE.TEST ', organization: 'Example Motors'});
  assert.equal(added.status, 201); assert.equal(added.person.email, taylor.email); assert.equal(added.person.organization, 'Example Motors');
  await seed(db); assert.equal((await people(db)).length, 3);
  assert.equal((await ensurePersonMembership(db, taylor, {allowBind: true})).status, 'approved');
});

test('Edit unjoined details updates the same record and invalidates old email invitation', async db => {
  await seed(db); await createInvitation(db, alex.email);
  const initial = await person(db);
  const edited = await act(db, initial, 'edit', {name: 'Alex Changed', email: 'alex.updated@example.test', organization: 'Other Motors'});
  assert.equal(edited.ok, true); assert.equal(edited.person.id, initial.id); assert.equal(edited.person.user_id, null);
  assert.equal((await listInvitations(db)).length, 0);
  assert.equal((await ensurePersonMembership(db, alex, {allowBind: true})).status, 'none');
  assert.equal((await ensurePersonMembership(db, {...alex, email: edited.person.email}, {allowBind: true})).status, 'approved');
});

test('Edit joined name retains account ID and namespace', async db => {
  await seed(db); await ensurePersonMembership(db, alex, {allowBind: true});
  const before = await person(db); const edited = await act(db, before, 'edit', {name: 'Alex New Name', organization: 'Example'});
  assert.equal(edited.ok, true); assert.equal(edited.person.id, before.id); assert.equal(edited.person.user_id, alex.id);
  assert.equal(await accountNamespace(edited.person.user_id), await accountNamespace(before.user_id));
  assert.equal((await ensurePersonMembership(db, alex, {allowBind: false})).status, 'approved');
});

test('Edit joined email safely replaces identity without moving old account data', async db => {
  await seed(db); await ensurePersonMembership(db, alex, {allowBind: true});
  const before = await person(db);
  const changed = await act(db, before, 'edit', {email: taylor.email, name: 'Taylor'});
  assert.equal(changed.status, 201); assert.notEqual(changed.person.id, before.id); assert.equal(changed.person.user_id, null);
  const old = await person(db); assert.equal(old.state, 'removed'); assert.equal(old.user_id, alex.id); assert.equal(old.member.status, 'revoked');
  assert.equal((await ensurePersonMembership(db, alex, {allowBind: true})).status, 'revoked');
  assert.equal((await ensurePersonMembership(db, {...alex, email: taylor.email}, {allowBind: true})).status, 'none');
  assert.equal((await ensurePersonMembership(db, taylor, {allowBind: true})).status, 'approved');
  assert.notEqual(await accountNamespace(alex.id), await accountNamespace(taylor.id));
});

test('Replace unjoined person closes old grant and invitation; seed does not recreate it', async db => {
  await seed(db); await createInvitation(db, alex.email);
  const replaced = await act(db, await person(db), 'replace', {name: 'Taylor', email: taylor.email});
  assert.equal(replaced.ok, true); assert.equal(replaced.person.user_id, null); assert.equal((await listInvitations(db)).length, 0);
  await seed(db); assert.equal((await person(db)).state, 'removed'); assert.equal((await people(db)).length, 3);
  assert.equal((await ensurePersonMembership(db, alex, {allowBind: true})).status, 'revoked');
});

test('Pause, resume, remove and restore update membership transactionally with retained identity', async db => {
  await seed(db); await ensurePersonMembership(db, alex, {allowBind: true});
  for (const [action, state, status] of [['pause', 'paused', 'revoked'], ['resume', 'allowed', 'approved'], ['remove', 'removed', 'revoked'], ['resume', 'allowed', 'approved']]) {
    const outcome = await act(db, await person(db), action); assert.equal(outcome.ok, true);
    const row = await person(db); assert.equal(row.state, state); assert.equal(row.user_id, alex.id); assert.equal(row.member.status, status);
    assert.equal((await ensurePersonMembership(db, alex, {allowBind: false})).status, status);
  }
});

test('legacy denied/revoked remains blocked until explicit Resume, including allowed directory discrepancy', async db => {
  member(db, alex, 'denied'); await seed(db);
  let row = await person(db); assert.equal(row.state, 'paused');
  assert.equal((await act(db, row, 'resume')).ok, true);
  assert.equal((await ensurePersonMembership(db, alex, {allowBind: false})).status, 'approved');
  db.raw.prepare("UPDATE memberships SET status='revoked' WHERE user_id=?").run(alex.id);
  row = await person(db); assert.equal(row.state, 'allowed'); assert.equal(row.member.status, 'revoked');
  assert.equal((await ensurePersonMembership(db, alex, {allowBind: true})).status, 'revoked');
  assert.equal((await act(db, row, 'resume')).ok, true);
  assert.equal((await ensurePersonMembership(db, alex, {allowBind: false})).status, 'approved');
});

test('duplicates, removed emails, owner identities and malformed profiles are rejected', async db => {
  await seed(db);
  for (const args of [
    {name: 'Duplicate', email: alex.email}, {name: 'Owner', email: owner.email},
    {name: '', email: taylor.email}, {name: 'A'.repeat(101), email: taylor.email},
    {name: 'Taylor', email: 'broken'}, {name: 'Taylor', email: taylor.email, organization: 'X'.repeat(161)},
  ]) assert.equal((await mutate(db, {action: 'add', ...args})).ok, false);
  await act(db, await person(db), 'remove');
  assert.equal((await mutate(db, {action: 'add', name: 'Re-add', email: alex.email})).status, 409);
  assert.equal(count(db, 'access_people'), 2);
});

test('nonowner caller and owner-looking unpinned ID cannot modify directory', async db => {
  await seed(db);
  for (const badOwner of [alex, {...owner, id: 'different-owner-id'}, null]) {
    assert.equal((await mutateAccessPerson(db, {action: 'add', name: 'Taylor', email: taylor.email, owner: badOwner})).status, 403);
  }
  assert.equal(count(db, 'access_people'), 2);
});

test('owner identity is omitted from initial seed and cannot be targeted even if a legacy row exists', async db => {
  await seed(db, {...beta, testers: [{name: 'Owner', email: owner.email}, {name: 'Alex', email: alex.email}]});
  assert.equal((await people(db)).length, 1);
  db.raw.prepare('INSERT INTO access_people (id,name,email,organization,state,user_id,revision,created_at,updated_at,last_operation_id) VALUES (?,?,?,?,?,?,?,?,?,?)')
    .run('owner-legacy', 'Owner', owner.email, '', 'allowed', owner.id, 1, 1, 1, 'legacy');
  for (const action of ['edit', 'replace', 'pause', 'resume', 'remove']) {
    assert.equal((await act(db, await person(db, owner.email), action, {name: 'Changed', email: taylor.email})).status, 403);
  }
});

test('stale revision cannot edit, replace, pause or remove a changed person', async db => {
  await seed(db); const before = await person(db);
  assert.equal((await act(db, before, 'edit', {name: 'Current'})).ok, true);
  for (const action of ['edit', 'replace', 'pause', 'remove']) {
    assert.equal((await act(db, before, action, {name: 'Stale', email: taylor.email})).status, 409);
  }
  assert.equal((await person(db)).name, 'Current'); assert.equal(count(db, 'access_people'), 2);
});

test('replacement target added after preflight rolls back old removal, revoke and invitation deletion', async db => {
  await seed(db); await ensurePersonMembership(db, alex, {allowBind: true});
  // A legacy unused invitation is retained to make unintended partial deletion observable.
  db.raw.prepare('INSERT INTO invitations (id,email,token_hash,expires_at) VALUES (?,?,?,?)').run('old-link', alex.email, 'synthetic-hash', Date.now() + 100000);
  const original = await person(db);
  db.beforeBatch = () => db.raw.prepare('INSERT INTO access_people (id,name,email,organization,state,revision,created_at,updated_at,last_operation_id) VALUES (?,?,?,?,?,?,?,?,?)')
    .run('raced-target', 'Other owner tab', taylor.email, '', 'allowed', 1, 1, 1, 'competing-add');
  const outcome = await act(db, original, 'replace', {name: 'Taylor', email: taylor.email});
  assert.equal(outcome.status, 409);
  const after = await person(db); assert.equal(after.state, 'allowed'); assert.equal(after.revision, original.revision);
  assert.equal(after.member.status, 'approved'); assert.equal((await listInvitations(db)).length, 1);
  assert.equal(db.raw.prepare("SELECT COUNT(*) AS n FROM access_directory_events WHERE action='replaced'").get().n, 0);
});

test('failed membership insertion rolls back binding and keeps invitation available', async db => {
  await seed(db); await createInvitation(db, alex.email); const before = await person(db);
  db.raw.exec("CREATE TRIGGER reject_join BEFORE INSERT ON memberships BEGIN SELECT RAISE(ABORT,'synthetic failure'); END");
  await assert.rejects(() => ensurePersonMembership(db, alex, {allowBind: true}));
  const after = await person(db); assert.equal(after.user_id, null); assert.equal(after.revision, before.revision);
  assert.equal((await listInvitations(db)).length, 1); assert.equal(count(db, 'memberships'), 0);
  db.raw.exec('DROP TRIGGER reject_join'); assert.equal((await ensurePersonMembership(db, alex, {allowBind: true})).status, 'approved');
});

test('pause racing first enrollment wins and prevents new membership or invitation consumption', async db => {
  await seed(db); await createInvitation(db, alex.email);
  db.beforeBatch = () => db.raw.prepare("UPDATE access_people SET state='paused', revision=revision+1 WHERE email=?").run(alex.email);
  assert.equal((await ensurePersonMembership(db, alex, {allowBind: true})).status, 'revoked');
  assert.equal(count(db, 'memberships'), 0); assert.equal((await listInvitations(db)).length, 1);
});

test('duplicate legacy account emails fail closed and cannot be blindly resumed', async db => {
  member(db, alex); member(db, {...alex, id: 'duplicate-legacy'}); await seed(db);
  const row = await person(db); assert.equal(row.state, 'paused'); assert.equal(row.user_id, null);
  assert.equal((await ensurePersonMembership(db, alex, {allowBind: true})).status, 'revoked');
  assert.equal((await act(db, row, 'resume')).status, 409);
});

test('adding a legacy blocked email preserves blocked status and requires explicit resume', async db => {
  await seed(db); member(db, taylor, 'revoked');
  const outcome = await mutate(db, {action: 'add', name: 'Taylor', email: taylor.email});
  assert.equal(outcome.ok, true); const row = await person(db, taylor.email); assert.equal(row.state, 'paused');
  assert.equal((await ensurePersonMembership(db, taylor, {allowBind: true})).status, 'revoked');
  assert.equal((await act(db, row, 'resume')).ok, true); assert.equal((await ensurePersonMembership(db, taylor, {allowBind: false})).status, 'approved');
});

test('public directory projection excludes operation marker and preserves audit history', async db => {
  await seed(db); const original = await person(db); await act(db, original, 'edit', {name: 'New Name'});
  const rows = await people(db); assert.ok(rows.every(row => !Object.hasOwn(row, 'last_operation_id')));
  const event = db.raw.prepare('SELECT action,actor_user_id,details FROM access_directory_events').get();
  assert.equal(event.action, 'edit'); assert.equal(event.actor_user_id, owner.id); assert.equal(JSON.parse(event.details).name, 'New Name');
});

let failed = 0;
for (const {name, run} of tests) {
  const db = new D1(); db.raw.prepare('INSERT INTO site_owner (slot,user_id) VALUES (1,?)').run(owner.id);
  try {await run(db); console.log('PASS ' + name);}
  catch (error) {failed++; console.error('FAIL ' + name + '\n' + error.stack);}
  finally {db.close();}
}
console.log(JSON.stringify({passed: tests.length - failed, failed, total: tests.length, scope: 'Real SQL directory mutations, first-login binding, race rollback, owner protection, preserved histories and isolated account IDs; synthetic data only'}));
process.exitCode = failed ? 1 : 0;
