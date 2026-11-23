'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { test } = require('node:test');
const { Pool } = require('pg');
const { createTokenVerifier, InvalidTokenError } = require('../server/auth.cjs');
const { createDealHandler, MAX_BODY_BYTES } = require('../server/deal-api.cjs');
const { createRuntime } = require('../server/runtime.cjs');
const { createVercelHandler } = require('../server/vercel-handler.cjs');

const issuer = 'https://identity.example.invalid/';
const audience = 'vinoryx-fictional-api';

async function identityFixture() {
  const jose = await import('jose');
  const { publicKey, privateKey } = await jose.generateKeyPair('RS256', { extractable: true });
  const publicJwk = { ...await jose.exportJWK(publicKey), kid: 'fictional-key', alg: 'RS256', use: 'sig' };
  const verifier = await createTokenVerifier({
    issuer, audience, keyResolver: jose.createLocalJWKSet({ keys: [publicJwk] }),
  });
  const token = (subject, overrides = {}) => new jose.SignJWT({})
    .setProtectedHeader({ alg: 'RS256', kid: 'fictional-key' })
    .setIssuer(overrides.issuer || issuer)
    .setAudience(overrides.audience || audience)
    .setSubject(subject)
    .setIssuedAt()
    .setExpirationTime(overrides.expires || '5m')
    .sign(privateKey);
  return { verifier, token };
}

test('verified identity rejects wrong issuer, audience, expiry and signature', async () => {
  const first = await identityFixture();
  const second = await identityFixture();
  assert.deepEqual(await first.verifier(await first.token('fictional-owner')), {
    issuer, subject: 'fictional-owner',
  });
  for (const token of [
    await first.token('fictional-owner', { issuer: 'https://other.example.invalid/' }),
    await first.token('fictional-owner', { audience: 'another-api' }),
    await first.token('fictional-owner', { expires: '-1m' }),
    await second.token('fictional-owner'),
  ]) {
    await assert.rejects(first.verifier(token), InvalidTokenError);
  }
});

test('runtime fails closed without verified TLS and identity configuration', async () => {
  await assert.rejects(createRuntime({}), /PostgreSQL URL/);
  await assert.rejects(createRuntime({
    VINORYX_DATABASE_URL: 'postgresql://localhost/vinoryx_test',
  }), /sslmode=verify-full/);
  await assert.rejects(createRuntime({
    VINORYX_DATABASE_URL: 'postgresql://localhost/vinoryx_test?sslmode=verify-full',
    VINORYX_OIDC_ISSUER: 'http://identity.example.invalid/',
  }), /OIDC issuer/);
  const runtime = await createRuntime({
    VINORYX_DATABASE_URL: 'postgresql://unused:unused@db.example.invalid/vinoryx?sslmode=verify-full',
    VINORYX_OIDC_ISSUER: issuer,
    VINORYX_OIDC_AUDIENCE: audience,
    VINORYX_OIDC_JWKS_URL: 'https://identity.example.invalid/.well-known/jwks.json',
  });
  assert.equal(typeof runtime.handler, 'function');
  await runtime.close();
});

test('Vercel handler returns a generic unavailable response when configuration is missing', async () => {
  let attempts = 0;
  const handler = createVercelHandler(async () => {
    attempts += 1;
    throw new Error('private configuration detail');
  });
  const invoke = async () => {
    const response = {
      headers: {},
      writeHead(status, headers) { this.status = status; this.headers = headers; },
      end(body) { this.body = body; },
    };
    await handler({}, response);
    return response;
  };
  const first = await invoke();
  const second = await invoke();
  assert.equal(first.status, 503);
  assert.equal(first.body, '{"error":"Service unavailable."}');
  assert.doesNotMatch(first.body, /private configuration detail/);
  assert.equal(second.status, 503);
  assert.equal(attempts, 1);
});

function testDatabase() {
  if (process.env.VINORYX_TEST_PG_SOCKET) {
    if (!path.isAbsolute(process.env.VINORYX_TEST_PG_SOCKET)) throw new Error('Test socket path must be absolute.');
    return { host: process.env.VINORYX_TEST_PG_SOCKET, user: 'vinoryx_test', database: 'vinoryx_test' };
  }
  if (!process.env.VINORYX_TEST_DATABASE_URL) return null;
  const url = new URL(process.env.VINORYX_TEST_DATABASE_URL);
  if (!['postgres:', 'postgresql:'].includes(url.protocol) ||
      !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) || url.pathname !== '/vinoryx_test') {
    throw new Error('Tests require the local synthetic vinoryx_test database.');
  }
  return { connectionString: process.env.VINORYX_TEST_DATABASE_URL };
}

function request(socketPath, method, url, token, body, extraHeaders = {}) {
  return new Promise((resolve, reject) => {
    const headers = { ...extraHeaders };
    if (token) headers.authorization = `Bearer ${token}`;
    if (body !== undefined && !headers['content-type']) headers['content-type'] = 'application/json';
    const req = http.request({ socketPath, path: url, method, headers }, res => {
      const chunks = [];
      res.on('data', chunk => chunks.push(chunk));
      res.on('end', () => resolve({
        status: res.statusCode,
        headers: res.headers,
        text: Buffer.concat(chunks).toString('utf8'),
      }));
      res.on('error', reject);
    });
    req.on('error', reject);
    req.end(body);
  });
}

const databaseConfig = testDatabase();
test('authenticated fictional deals persist privately with conflict protection', { skip: !databaseConfig }, async () => {
  const schema = 'vinoryx_test_' + randomUUID().replace(/-/g, '');
  const admin = new Pool(databaseConfig);
  const apiRole = schema + '_api';
  const pool = new Pool({
    ...databaseConfig,
    options: `-c search_path=${schema} -c role=${apiRole}`,
  });
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'vinoryx-deal-api-'));
  const socketPath = path.join(directory, 'http.sock');
  let server, migrationClient;
  try {
    await admin.query(`CREATE SCHEMA ${schema}`);
    await admin.query(`CREATE ROLE ${apiRole} NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS`);
    migrationClient = await admin.connect();
    await migrationClient.query(`SET search_path TO ${schema}`);
    await migrationClient.query(fs.readFileSync(path.join(__dirname, '../server/migrations/001_deal_storage.sql'), 'utf8'));
    migrationClient.release();
    migrationClient = null;
    await admin.query(`GRANT USAGE ON SCHEMA ${schema} TO ${apiRole}`);
    await admin.query(`GRANT SELECT, INSERT, UPDATE ON vinoryx_members TO ${apiRole}`);
    await admin.query(`GRANT SELECT, INSERT, UPDATE ON vinoryx_deals TO ${apiRole}`);
    for (const [subject, role, active] of [
      ['fictional-owner', 'owner', true], ['fictional-member-a', 'member', true],
      ['fictional-member-b', 'member', true], ['fictional-disabled', 'member', false],
    ]) {
      await admin.query(`INSERT INTO ${schema}.vinoryx_members (issuer, subject, role, active) VALUES ($1, $2, $3, $4)`,
        [issuer, subject, role, active]);
    }
    const ownerId = (await admin.query(
      `SELECT id FROM ${schema}.vinoryx_members WHERE issuer = $1 AND subject = 'fictional-owner'`,
      [issuer],
    )).rows[0].id;
    const { verifier, token } = await identityFixture();
    const owner = await token('fictional-owner');
    const a = await token('fictional-member-a');
    const b = await token('fictional-member-b');
    const disabled = await token('fictional-disabled');
    server = http.createServer(createDealHandler({ pool, verifyToken: verifier }));
    await new Promise((resolve, reject) => server.listen(socketPath, resolve).once('error', reject));

    assert.equal((await request(socketPath, 'GET', '/api/session')).status, 401);
    assert.equal((await request(socketPath, 'GET', '/api/session', disabled)).status, 403);
    assert.equal((await request(socketPath, 'GET', '/api/session', await token('fictional-unregistered'))).status, 403);
    assert.deepEqual(JSON.parse((await request(socketPath, 'GET', '/api/session', owner)).text), { role: 'owner' });
    assert.deepEqual(JSON.parse((await request(socketPath, 'GET', '/api/session', a)).text), { role: 'member' });
    assert.equal((await request(socketPath, 'GET', '/api/admin/members', a)).status, 403);
    assert.equal((await request(socketPath, 'POST', '/api/admin/members', a, '{"subject":"fictional-new"}')).status, 403);
    const listedMembers = await request(socketPath, 'GET', '/api/admin/members', owner);
    assert.equal(listedMembers.status, 200);
    assert.equal(JSON.parse(listedMembers.text).members.length, 3);
    const invited = await request(socketPath, 'POST', '/api/admin/members', owner, '{"subject":"fictional-new-manager"}');
    assert.equal(invited.status, 201);
    const invitedMember = JSON.parse(invited.text).member;
    const newManager = await token('fictional-new-manager');
    assert.equal((await request(socketPath, 'GET', '/api/session', newManager)).status, 403);
    assert.equal((await request(socketPath, 'POST', '/api/admin/members', owner, '{"subject":"fictional-new-manager"}')).status, 409);
    assert.equal((await request(socketPath, 'PUT', `/api/admin/members/${ownerId}`, owner, '{"active":false}')).status, 404);
    assert.equal((await request(socketPath, 'PUT', `/api/admin/members/${invitedMember.id}`, owner, '{"active":true}')).status, 200);
    assert.deepEqual(JSON.parse((await request(socketPath, 'GET', '/api/session', newManager)).text), { role: 'member' });
    assert.equal((await request(socketPath, 'PUT', `/api/admin/members/${invitedMember.id}`, newManager, '{"active":false}')).status, 403);

    const payload = '{"customer":"Fictional Customer","basePayment":620.71,"payment":701.93,' +
      '"productPrice":0,"captured":"original OCR","precise":9007199254740993}';
    const created = await request(socketPath, 'POST', '/api/deals', a, payload);
    assert.equal(created.status, 201);
    assert.match(created.text, /"precise":\s*9007199254740993/);
    assert.equal(created.headers.etag, '"1"');
    assert.equal((await pool.query('SELECT id FROM vinoryx_deals')).rowCount, 0,
      'database row security must fail closed without a verified member context');
    const id = JSON.parse(created.text).id;
    assert.equal((await request(socketPath, 'GET', `/api/deals/${id}`, b)).status, 404);
    assert.equal((await request(socketPath, 'GET', `/api/deals/${id}`, owner)).status, 404);
    assert.equal((await request(socketPath, 'PUT', `/api/deals/${id}`, b, '{}', { 'if-match': '"1"' })).status, 404);
    assert.deepEqual(JSON.parse((await request(socketPath, 'GET', '/api/deals', b)).text).deals, []);
    assert.equal(JSON.parse((await request(socketPath, 'GET', '/api/deals', a)).text).deals[0].id, id);
    assert.equal((await request(socketPath, 'PUT', `/api/deals/${id}`, a, '{}')).status, 428);
    assert.equal((await request(socketPath, 'PUT', `/api/deals/${id}`, a, '{}', { 'if-match': '1' })).status, 400);
    const writes = await Promise.all([
      request(socketPath, 'PUT', `/api/deals/${id}`, a, '{"correction":"first"}', { 'if-match': '"1"' }),
      request(socketPath, 'PUT', `/api/deals/${id}`, a, '{"correction":"second"}', { 'if-match': '"1"' }),
    ]);
    assert.deepEqual(writes.map(item => item.status).sort(), [200, 412]);
    assert.equal((await request(socketPath, 'GET', `/api/deals/${id}`, a)).headers.etag, '"2"');
    assert.equal((await request(socketPath, 'POST', '/api/deals', a, '[]')).status, 400);
    assert.equal((await request(socketPath, 'POST', '/api/deals', a, '{', { 'content-type': 'text/plain' })).status, 415);
    assert.equal((await request(socketPath, 'POST', '/api/deals', a, JSON.stringify({ x: 'x'.repeat(MAX_BODY_BYTES) }))).status, 413);
    await admin.query(`UPDATE ${schema}.vinoryx_members SET active = false WHERE issuer = $1 AND subject = $2`,
      [issuer, 'fictional-member-a']);
    assert.equal((await request(socketPath, 'GET', `/api/deals/${id}`, a)).status, 403);

    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    server = http.createServer(createDealHandler({ pool, verifyToken: verifier }));
    await new Promise((resolve, reject) => server.listen(socketPath, resolve).once('error', reject));
    await admin.query(`UPDATE ${schema}.vinoryx_members SET active = true WHERE issuer = $1 AND subject = $2`,
      [issuer, 'fictional-member-a']);
    const restored = await request(socketPath, 'GET', `/api/deals/${id}`, a);
    assert.equal(restored.status, 200);
    assert.equal(JSON.parse(restored.text).version, '2');
  } finally {
    if (server?.listening) await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    migrationClient?.release();
    await pool.end();
    await admin.query(`DROP OWNED BY ${apiRole}`);
    await admin.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
    await admin.query(`DROP ROLE IF EXISTS ${apiRole}`);
    await admin.end();
    fs.rmdirSync(directory);
  }
});
