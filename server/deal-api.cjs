'use strict';

const { InvalidTokenError } = require('./auth.cjs');

const MAX_BODY_BYTES = 1024 * 1024;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function respond(res, status, value, headers = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...headers,
  });
  res.end(JSON.stringify(value));
}

function respondDeal(res, status, row) {
  const version = String(row.version);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ETag: `"${version}"`,
  });
  res.end(`{"id":${JSON.stringify(row.id)},"version":${JSON.stringify(version)},"payload":${row.payload}}`);
}

async function readPayload(req) {
  if (!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(req.headers['content-type'] || '')) {
    throw new RequestError(415, 'Content-Type must be application/json.');
  }
  const chunks = [];
  let size = 0;
  let tooLarge = false;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) {
      tooLarge = true;
      chunks.length = 0;
    } else if (!tooLarge) {
      chunks.push(chunk);
    }
  }
  if (tooLarge) throw new RequestError(413, 'Deal is too large.');
  let raw, value;
  try {
    raw = new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks));
    value = JSON.parse(raw);
  } catch {
    throw new RequestError(400, 'Deal must be valid JSON.');
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new RequestError(400, 'Deal must be a JSON object.');
  }
  return { raw, value };
}

function getToken(req) {
  if (req.headersDistinct?.authorization?.length !== 1) {
    throw new RequestError(401, 'Authentication required.');
  }
  const match = /^Bearer ([A-Za-z0-9._-]{1,8192})$/.exec(req.headers.authorization || '');
  if (!match) throw new RequestError(401, 'Authentication required.');
  return match[1];
}

function getVersion(req) {
  if (req.headersDistinct?.['if-match']?.length !== 1) {
    throw new RequestError(428, 'A current deal version is required.');
  }
  const match = /^"([1-9][0-9]{0,17})"$/.exec(req.headers['if-match'] || '');
  if (!match) throw new RequestError(400, 'Invalid deal version.');
  return match[1];
}

async function scopedQuery(pool, identity, isOwner, sql, values) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      `SELECT set_config('vinoryx.issuer', $1, true), set_config('vinoryx.subject', $2, true),
        set_config('vinoryx.is_owner', $3, true)`,
      [identity.issuer, identity.subject, String(isOwner)],
    );
    const result = await client.query(sql, values);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch (rollbackError) {
      console.error(`Deal API transaction rollback failed (${rollbackError.code || 'UNKNOWN'}).`);
    }
    throw error;
  } finally {
    client.release();
  }
}

function createDealHandler({ pool, verifyToken }) {
  if (!pool || typeof pool.query !== 'function' || typeof verifyToken !== 'function') {
    throw new Error('A database pool and verified-token provider are required.');
  }
  return async (req, res) => {
    try {
      const identity = await verifyToken(getToken(req));
      const params = [identity.issuer, identity.subject];
      let isOwner = false;
      const query = (sql, values) => scopedQuery(pool, identity, isOwner, sql, values);
      const member = await query(
        'SELECT id, role FROM vinoryx_members WHERE issuer = $1 AND subject = $2 AND active',
        params,
      );
      if (member.rowCount !== 1) throw new RequestError(403, 'Access denied.');
      isOwner = member.rows[0].role === 'owner';

      const url = new URL(req.url, 'http://localhost');
      if (url.pathname === '/api/session' && req.method === 'GET') {
        return respond(res, 200, { role: member.rows[0].role });
      }
      if (url.pathname === '/api/admin/members' && req.method === 'GET') {
        if (member.rows[0].role !== 'owner') throw new RequestError(403, 'Access denied.');
        const members = await query(
          `SELECT id, subject, active FROM vinoryx_members
           WHERE issuer = $1 AND role = 'member' ORDER BY subject`,
          [identity.issuer],
        );
        return respond(res, 200, { members: members.rows });
      }
      if (url.pathname === '/api/admin/members' && req.method === 'POST') {
        if (member.rows[0].role !== 'owner') throw new RequestError(403, 'Access denied.');
        const { value } = await readPayload(req);
        if (Object.keys(value).length !== 1 || typeof value.subject !== 'string' ||
            !/^[A-Za-z0-9._:@-]{1,255}$/.test(value.subject)) {
          throw new RequestError(400, 'A valid identity-provider subject is required.');
        }
        const added = await query(
          `INSERT INTO vinoryx_members (issuer, subject, role, active)
           VALUES ($1, $2, 'member', false) ON CONFLICT (issuer, subject) DO NOTHING
           RETURNING id, subject, active`,
          [identity.issuer, value.subject],
        );
        if (!added.rowCount) throw new RequestError(409, 'Member already exists.');
        return respond(res, 201, { member: added.rows[0] });
      }
      const memberMatch = /^\/api\/admin\/members\/([^/]+)$/.exec(url.pathname);
      if (memberMatch && UUID.test(memberMatch[1]) && req.method === 'PUT') {
        if (member.rows[0].role !== 'owner') throw new RequestError(403, 'Access denied.');
        const { value } = await readPayload(req);
        if (Object.keys(value).length !== 1 || typeof value.active !== 'boolean') {
          throw new RequestError(400, 'An active status is required.');
        }
        const updated = await query(
          `UPDATE vinoryx_members SET active = $3
           WHERE issuer = $1 AND id = $2 AND role = 'member'
           RETURNING id, subject, active`,
          [identity.issuer, memberMatch[1], value.active],
        );
        if (!updated.rowCount) throw new RequestError(404, 'Member not found.');
        return respond(res, 200, { member: updated.rows[0] });
      }
      if (url.pathname === '/api/deals' && req.method === 'GET') {
        const limit = url.searchParams.get('limit') || '50';
        const offset = url.searchParams.get('offset') || '0';
        if (!/^[1-9][0-9]{0,2}$/.test(limit) || Number(limit) > 100 ||
            !/^(?:0|[1-9][0-9]{0,6})$/.test(offset) || Number(offset) > 1000000) {
          throw new RequestError(400, 'Invalid pagination.');
        }
        const rows = await query(
          `SELECT d.id, d.version::text, d.created_at, d.updated_at
           FROM vinoryx_deals d JOIN vinoryx_members m ON m.id = d.member_id
           WHERE m.issuer = $1 AND m.subject = $2 AND m.active
           ORDER BY d.updated_at DESC, d.id LIMIT $3 OFFSET $4`,
          [...params, Number(limit), Number(offset)],
        );
        return respond(res, 200, { deals: rows.rows });
      }
      if (url.pathname === '/api/deals' && req.method === 'POST') {
        const { raw: payload } = await readPayload(req);
        const created = await query(
          `INSERT INTO vinoryx_deals (member_id, payload)
           SELECT id, $3::jsonb FROM vinoryx_members WHERE issuer = $1 AND subject = $2 AND active
           RETURNING id, version::text, payload::text`,
          [...params, payload],
        );
        if (!created.rowCount) throw new RequestError(403, 'Access denied.');
        return respondDeal(res, 201, created.rows[0]);
      }
      const match = /^\/api\/deals\/([^/]+)$/.exec(url.pathname);
      if (match && UUID.test(match[1]) && req.method === 'GET') {
        const found = await query(
          `SELECT d.id, d.version::text, d.payload::text
           FROM vinoryx_deals d JOIN vinoryx_members m ON m.id = d.member_id
           WHERE m.issuer = $1 AND m.subject = $2 AND m.active AND d.id = $3`,
          [...params, match[1]],
        );
        if (!found.rowCount) throw new RequestError(404, 'Deal not found.');
        return respondDeal(res, 200, found.rows[0]);
      }
      if (match && UUID.test(match[1]) && req.method === 'PUT') {
        const version = getVersion(req);
        const { raw: payload } = await readPayload(req);
        const updated = await query(
          `UPDATE vinoryx_deals d SET payload = $5::jsonb, version = d.version + 1, updated_at = now()
           FROM vinoryx_members m
           WHERE m.id = d.member_id AND m.issuer = $1 AND m.subject = $2 AND m.active
             AND d.id = $3 AND d.version = $4::bigint
           RETURNING d.id, d.version::text, d.payload::text`,
          [...params, match[1], version, payload],
        );
        if (updated.rowCount) return respondDeal(res, 200, updated.rows[0]);
        const found = await query(
          `SELECT 1 FROM vinoryx_deals d JOIN vinoryx_members m ON m.id = d.member_id
           WHERE m.issuer = $1 AND m.subject = $2 AND m.active AND d.id = $3`,
          [...params, match[1]],
        );
        throw new RequestError(found.rowCount ? 412 : 404, found.rowCount ? 'Deal has changed.' : 'Deal not found.');
      }
      throw new RequestError(404, 'Not found.');
    } catch (error) {
      if (error instanceof InvalidTokenError) return respond(res, 401, { error: 'Authentication required.' });
      if (error instanceof RequestError) return respond(res, error.status, { error: error.message });
      const code = typeof error.code === 'string' && /^[A-Z0-9_]{1,32}$/.test(error.code) ? error.code : 'UNKNOWN';
      console.error(`Deal API unavailable (${code}).`);
      return respond(res, 503, { error: 'Service unavailable.' });
    }
  };
}

module.exports = { createDealHandler, MAX_BODY_BYTES };
