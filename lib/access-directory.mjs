import { normalizeEmail } from './invites.mjs';

const personColumns = 'id, name, email, organization, state, user_id, revision, created_at, updated_at';
const states = new Set(['allowed', 'paused', 'removed']);
const actions = new Set(['add', 'edit', 'replace', 'pause', 'resume', 'remove']);
const blocked = new Set(['denied', 'revoked']);
const fail = (status, message) => ({ok: false, status, message});
const uuid = () => crypto.randomUUID();
const changes = result => Number(result?.meta?.changes || 0);

function cleanText(value, limit) {
  if (typeof value !== 'string') return null;
  const text = value.replace(/[\u0000-\u001f\u007f]/g, ' ').trim();
  return text.length <= limit ? text : null;
}

function identityValid(user) {
  return typeof user?.id === 'string' && user.id.length > 0 && user.id.length <= 512 && Boolean(normalizeEmail(user.email));
}

async function personById(db, id) {
  return db.prepare(`SELECT ${personColumns} FROM access_people WHERE id = ?`).bind(id).first();
}

// A marker installed in the same transaction as the seed makes initialization
// once-only. Changing/clearing BETA_TESTERS later cannot resurrect removed people.
// Malformed initial configuration fails closed without installing a marker.
export async function ensureAccessDirectory(db, beta, ownerEmail) {
  if (await db.prepare('SELECT slot FROM access_directory_state WHERE slot = 1').first()) return {initialized: true};
  if (!beta?.valid || !Array.isArray(beta.testers)) return {initialized: false, invalidSeed: true};
  const owner = normalizeEmail(ownerEmail);
  const configured = Boolean(beta.configured);
  const people = new Map();
  if (configured) {
    for (const tester of beta.testers) {
      const email = normalizeEmail(tester.email), name = cleanText(tester.name, 100);
      if (!email || !name) return {initialized: false, invalidSeed: true};
      if (email !== owner) people.set(email, name);
    }
  } else {
    const {results} = await db.prepare('SELECT email FROM memberships UNION SELECT email FROM invitations WHERE expires_at > ?').bind(Date.now()).all();
    for (const row of results) {
      const email = normalizeEmail(row.email);
      if (email && email !== owner) people.set(email, email);
    }
  }
  const now = Date.now(), marker = uuid();
  const statements = [db.prepare('INSERT INTO access_directory_state (slot, initialized_at, seed_marker) VALUES (1, ?, ?) ON CONFLICT(slot) DO NOTHING').bind(now, marker)];
  for (const [email, name] of people) {
    statements.push(db.prepare(`INSERT INTO access_people
      (id, name, email, organization, state, user_id, revision, created_at, updated_at, last_operation_id)
      SELECT ?, ?, ?, '',
        CASE WHEN EXISTS (SELECT 1 FROM memberships WHERE lower(email) = ? AND status IN ('denied', 'revoked'))
          OR (SELECT COUNT(*) FROM memberships WHERE lower(email) = ?) > 1 THEN 'paused' ELSE 'allowed' END,
        CASE WHEN (SELECT COUNT(*) FROM memberships WHERE lower(email) = ?) = 1
          THEN (SELECT user_id FROM memberships WHERE lower(email) = ?) ELSE NULL END,
        1, ?, ?, ?
      WHERE EXISTS (SELECT 1 FROM access_directory_state WHERE slot = 1 AND seed_marker = ?)
        AND NOT EXISTS (SELECT 1 FROM memberships m JOIN site_owner o ON o.user_id = m.user_id WHERE lower(m.email) = ?)
      ON CONFLICT(email) DO NOTHING`).bind(uuid(), name, email, email, email, email, email, now, now, marker, marker, email));
  }
  await db.batch(statements);
  return {initialized: true};
}

export async function listAccessPeople(db) {
  const {results} = await db.prepare(`SELECT p.id, p.name, p.email, p.organization, p.state, p.user_id,
    p.revision, p.created_at, p.updated_at,
    m.user_id AS member_user_id, m.email AS member_email, m.status AS member_status,
    m.requested_at AS member_requested_at, m.updated_at AS member_updated_at, m.revision AS member_revision
    FROM access_people p LEFT JOIN memberships m ON m.user_id = p.user_id OR
      (p.user_id IS NULL AND lower(m.email) = p.email AND (SELECT COUNT(*) FROM memberships m2 WHERE lower(m2.email) = p.email) = 1)
    ORDER BY CASE p.state WHEN 'allowed' THEN 0 WHEN 'paused' THEN 1 ELSE 2 END, lower(p.name), p.email, p.id`).all();
  return results.map(row => {
    const {member_user_id, member_email, member_status, member_requested_at, member_updated_at, member_revision, ...person} = row;
    const member = member_user_id ? {user_id: member_user_id, email: member_email, status: member_status,
      requested_at: member_requested_at, updated_at: member_updated_at, revision: member_revision} : null;
    return {...person, member, ready: person.state === 'allowed' && (!member || member.status === 'pending')};
  });
}

function audit(db, {op, personId, owner, action, now, details, sourceId = personId}) {
  return db.prepare(`INSERT INTO access_directory_events (id, person_id, actor_user_id, action, created_at, details)
    SELECT ?, ?, ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM access_people WHERE id = ? AND last_operation_id = ?)`)
    .bind(uuid(), personId, owner.id, action, now, JSON.stringify(details), sourceId, op);
}

function cancelForOperation(db, email, sourceId, op) {
  return db.prepare(`DELETE FROM invitations WHERE email = ? AND EXISTS
    (SELECT 1 FROM access_people WHERE id = ? AND last_operation_id = ?)`).bind(email, sourceId, op);
}

function membershipForOperation(db, email, state, now, sourceId, op) {
  return db.prepare(`UPDATE memberships SET status = ?, updated_at = ?, revision = revision + 1
    WHERE lower(email) = ? AND status <> ? AND EXISTS
      (SELECT 1 FROM access_people WHERE id = ? AND last_operation_id = ?)`)
    .bind(state, now, email, state, sourceId, op);
}

function insertPerson(db, {id, name, email, organization, now, op, sourceId = null}) {
  return db.prepare(`INSERT INTO access_people
    (id, name, email, organization, state, user_id, revision, created_at, updated_at, last_operation_id)
    SELECT ?, ?, ?, ?,
      CASE WHEN EXISTS (SELECT 1 FROM memberships WHERE lower(email) = ? AND status IN ('denied', 'revoked'))
        OR (SELECT COUNT(*) FROM memberships WHERE lower(email) = ?) > 1 THEN 'paused' ELSE 'allowed' END,
      CASE WHEN ? = 0 AND (SELECT COUNT(*) FROM memberships WHERE lower(email) = ?) = 1
        THEN (SELECT user_id FROM memberships WHERE lower(email) = ?) ELSE NULL END,
      1, ?, ?, ?
    WHERE ${sourceId ? 'EXISTS (SELECT 1 FROM access_people WHERE id = ? AND last_operation_id = ?)' : 'NOT EXISTS (SELECT 1 FROM access_people WHERE email = ?)'}`)
    .bind(id, name, email, organization, email, email, sourceId ? 1 : 0, email, email, now, now, op,
      ...(sourceId ? [sourceId, op] : [email]));
}

function conflict(error) {
  // Constraint errors contain no values in our response; never log an identity.
  return /unique constraint|constraint failed.*unique|SQLITE_CONSTRAINT_UNIQUE/i.test(String(error?.message || error));
}

export async function mutateAccessPerson(db, input) {
  const {action, owner} = input || {};
  if (!identityValid(owner)) return fail(403, 'Owner access is required.');
  const pinned = await db.prepare('SELECT user_id FROM site_owner WHERE slot = 1').first();
  if (pinned?.user_id !== owner.id) return fail(403, 'Owner access is required.');
  if (!actions.has(action)) return fail(400, 'Choose an available people action.');
  const initialized = Boolean(await db.prepare('SELECT slot FROM access_directory_state WHERE slot = 1').first());
  if (!initialized && action !== 'add') return fail(503, 'The people list is not ready. Add a person to initialize it.');
  const ownerEmail = normalizeEmail(owner.email);
  let current = null;
  if (action !== 'add') {
    if (typeof input.id !== 'string' || !input.id || input.id.length > 80 || !Number.isSafeInteger(Number(input.revision)) || Number(input.revision) < 1) {
      return fail(400, 'Choose a person from the current list.');
    }
    current = await personById(db, input.id);
    if (!current || current.revision !== Number(input.revision)) return fail(409, 'This person changed. Refresh the list before trying again.');
    if (current.email === ownerEmail || current.user_id === owner.id) return fail(403, 'Your owner account cannot be changed from the people list.');
  }

  const editable = ['add', 'edit', 'replace'].includes(action);
  const name = editable ? cleanText(input.name ?? current?.name ?? '', 100) : current.name;
  const organization = editable ? cleanText(input.organization ?? current?.organization ?? '', 160) : current.organization;
  const email = editable ? normalizeEmail(input.email ?? current?.email) : current.email;
  if (editable && (!name || organization === null || !email)) return fail(400, 'Enter a name, a valid ChatGPT email, and an organization of 160 characters or fewer.');
  if (email === ownerEmail) return fail(403, 'Your owner account cannot be added or replaced in the people list.');
  if (editable) {
    const ownerMatch = await db.prepare('SELECT m.user_id FROM memberships m JOIN site_owner o ON o.user_id = m.user_id WHERE lower(m.email) = ?').bind(email).first();
    if (ownerMatch) return fail(403, 'Your owner account cannot be added or replaced in the people list.');
    const duplicate = await db.prepare('SELECT id, state FROM access_people WHERE email = ? AND id <> ?').bind(email, current?.id || '').first();
    if (duplicate) return fail(409, 'This email is already on your people list. Edit or restore that person instead.');
  }
  const legacy = current ? await db.prepare('SELECT user_id, status FROM memberships WHERE lower(email) = ? LIMIT 1').bind(current.email).first() : null;
  if (action === 'replace' && email === current.email) return fail(400, 'Use a different email to replace this person, or Edit to update their details.');
  if (action === 'pause' && current.state !== 'allowed') return fail(409, 'This person is already paused or removed. Refresh the list.');
  if (action === 'resume' && current.state === 'allowed' && !blocked.has(legacy?.status)) return fail(409, 'This person already has permission. Refresh the list.');
  if (action === 'remove' && current.state === 'removed') return fail(409, 'This person is already removed.');
  if (action === 'resume') {
    const history = await db.prepare('SELECT COUNT(*) AS total FROM memberships WHERE lower(email) = ?').bind(current.email).first();
    if (Number(history.total) > 1) return fail(409, 'More than one account has used this email. Resolve the account conflict before restoring access.');
  }

  const now = Date.now(), op = uuid();
  const replacing = action === 'replace' || action === 'edit' && email !== current.email && Boolean(current.user_id || legacy);
  const id = action === 'add' || replacing ? uuid() : current.id;
  const statements = [];
  let successIndex = 0, claimIndex = 0;
  if (action === 'add') {
    if (!initialized) {
      // Explicit owner Add is the recovery path for an invalid initial beta
      // setting. It grants only the entered person, never the malformed list.
      statements.push(db.prepare('INSERT INTO access_directory_state (slot, initialized_at, seed_marker) VALUES (1, ?, ?) ON CONFLICT(slot) DO NOTHING').bind(now, op));
      successIndex = claimIndex = 1;
    }
    statements.push(insertPerson(db, {id, name, email, organization, now, op}));
  } else if (replacing) {
    // Claim the old revision first. Every following side effect is tied to this
    // random operation marker, including creation of the replacement person.
    statements.push(db.prepare(`UPDATE access_people SET state = 'removed', revision = revision + 1,
      updated_at = ?, last_operation_id = ? WHERE id = ? AND revision = ?`)
      .bind(now, op, current.id, current.revision));
    statements.push(membershipForOperation(db, current.email, 'revoked', now, current.id, op));
    statements.push(cancelForOperation(db, current.email, current.id, op));
    // The replacement uses a new record and its own authenticated account. Any
    // existing blocked destination membership is preserved as paused.
    statements.push(insertPerson(db, {id, name, email, organization, now, op, sourceId: current.id}));
    successIndex = 3;
    statements.push(audit(db, {op, personId: current.id, owner, action: 'replaced', now, details: {replacement_id: id}, sourceId: current.id}));
  } else if (action === 'edit') {
    statements.push(db.prepare(`UPDATE access_people SET name = ?, email = ?, organization = ?,
      state = CASE WHEN email <> ? AND (EXISTS (SELECT 1 FROM memberships WHERE lower(email) = ? AND status IN ('denied', 'revoked'))
        OR (SELECT COUNT(*) FROM memberships WHERE lower(email) = ?) > 1) THEN 'paused' ELSE state END,
      user_id = CASE WHEN email <> ? THEN CASE WHEN (SELECT COUNT(*) FROM memberships WHERE lower(email) = ?) = 1
        THEN (SELECT user_id FROM memberships WHERE lower(email) = ?) ELSE NULL END ELSE user_id END,
      revision = revision + 1, updated_at = ?, last_operation_id = ? WHERE id = ? AND revision = ?`)
      .bind(name, email, organization, email, email, email, email, email, email, now, op, current.id, current.revision));
    if (email !== current.email) statements.push(cancelForOperation(db, current.email, current.id, op));
  } else {
    const next = action === 'resume' ? 'allowed' : action === 'pause' ? 'paused' : 'removed';
    statements.push(db.prepare(`UPDATE access_people SET state = ?,
      user_id = COALESCE(user_id, CASE WHEN (SELECT COUNT(*) FROM memberships WHERE lower(email) = access_people.email) = 1
        THEN (SELECT user_id FROM memberships WHERE lower(email) = access_people.email) ELSE NULL END),
      revision = revision + 1, updated_at = ?, last_operation_id = ?
      WHERE id = ? AND revision = ? AND (? <> 'allowed' OR (SELECT COUNT(*) FROM memberships WHERE lower(email) = access_people.email) <= 1)`)
      .bind(next, now, op, current.id, current.revision, next));
    statements.push(membershipForOperation(db, current.email, action === 'resume' ? 'approved' : 'revoked', now, current.id, op));
    statements.push(cancelForOperation(db, current.email, current.id, op));
  }
  statements.push(audit(db, {op, personId: id, owner, action: replacing ? 'replacement_added' : action, now,
    details: editable ? {name, email, organization, previous_email: current?.email || null} : {previous_state: current.state}, sourceId: id}));
  let results;
  try { results = await db.batch(statements); }
  catch (error) {
    if (conflict(error)) return fail(409, 'This email or account already belongs to another person on the list. Refresh and edit that person instead.');
    throw error;
  }
  if (changes(results[claimIndex]) !== 1 || changes(results[successIndex]) !== 1) return fail(409, 'This person changed. Refresh the list before trying again.');
  const person = await personById(db, id);
  const messages = {add: 'Person added.', edit: 'Details saved.', replace: 'Person replaced. Previous access is closed.', pause: 'Access paused.', resume: 'Access restored.', remove: 'Person removed. Access is closed.'};
  return {ok: true, status: action === 'add' || replacing ? 201 : 200, message: replacing ? messages.replace : messages[action], person};
}

async function accessSnapshot(db, user, email) {
  const person = await db.prepare(`SELECT ${personColumns} FROM access_people WHERE email = ?`).bind(email).first();
  if (!person || !states.has(person.state)) return {status: 'none'};
  const member = await db.prepare('SELECT user_id, email, status FROM memberships WHERE user_id = ?').bind(user.id).first();
  if (person.user_id && person.user_id !== user.id) return {status: 'none', person};
  if (person.state !== 'allowed') return {status: member?.status === 'denied' ? 'denied' : 'revoked', person};
  if (member && normalizeEmail(member.email) !== email) return {status: 'none', person};
  if (blocked.has(member?.status)) return {status: member.status, person};
  const other = await db.prepare('SELECT user_id FROM memberships WHERE lower(email) = ? AND user_id <> ? LIMIT 1').bind(email, user.id).first();
  if (other) return {status: 'none', person};
  if (person.user_id === user.id && member?.status === 'approved') return {status: 'approved', person};
  return {status: member?.status === 'pending' ? 'pending' : 'none', person, canBind: true};
}

export async function ensurePersonMembership(db, user, {allowBind = false} = {}) {
  if (!identityValid(user)) return {status: 'none'};
  const email = normalizeEmail(user.email);
  if (await db.prepare('SELECT user_id FROM site_owner WHERE user_id = ?').bind(user.id).first()) return {status: 'none'};
  const before = await accessSnapshot(db, user, email);
  if (!before.canBind || !allowBind) {
    const {canBind, ...result} = before;
    return result;
  }
  const {person} = before, now = Date.now(), op = uuid();
  const result = await db.batch([
    db.prepare(`UPDATE access_people SET user_id = ?, revision = revision + 1, updated_at = ?, last_operation_id = ?
      WHERE id = ? AND revision = ? AND state = 'allowed' AND (user_id IS NULL OR user_id = ?)
        AND NOT EXISTS (SELECT 1 FROM memberships WHERE user_id = ? AND (lower(email) <> ? OR status NOT IN ('pending', 'approved')))
        AND NOT EXISTS (SELECT 1 FROM memberships WHERE lower(email) = ? AND user_id <> ?)
        AND NOT EXISTS (SELECT 1 FROM access_people WHERE user_id = ? AND id <> ?)
        AND NOT EXISTS (SELECT 1 FROM site_owner WHERE user_id = ?)`)
      .bind(user.id, now, op, person.id, person.revision, user.id, user.id, email, email, user.id, user.id, person.id, user.id),
    db.prepare(`INSERT INTO memberships (user_id, email, status, requested_at, updated_at)
      SELECT ?, ?, 'approved', ?, ? FROM access_people WHERE id = ? AND last_operation_id = ?
      ON CONFLICT(user_id) DO UPDATE SET status = 'approved', updated_at = excluded.updated_at, revision = memberships.revision + 1
        WHERE lower(memberships.email) = excluded.email AND memberships.status IN ('pending', 'approved')`)
      .bind(user.id, email, now, now, person.id, op),
    cancelForOperation(db, email, person.id, op),
    audit(db, {op, personId: person.id, owner: user, action: 'joined', now, details: {}}),
  ]);
  const after = await accessSnapshot(db, user, email);
  const {canBind, ...out} = after;
  // A competing first visit may already have completed the exact same binding.
  // A changed owner decision is reflected by the fresh snapshot instead.
  if (changes(result[0]) === 1 && changes(result[1]) !== 1) throw new Error('ACCESS_DIRECTORY_BIND_INCOMPLETE');
  return out;
}
