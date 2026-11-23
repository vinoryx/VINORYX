'use strict';

const { Pool } = require('pg');
const { createTokenVerifier } = require('./auth.cjs');
const { createDealHandler } = require('./deal-api.cjs');

async function createRuntime(env = process.env) {
  let database;
  try {
    database = new URL(env.VINORYX_DATABASE_URL);
  } catch {
    throw new Error('VINORYX_DATABASE_URL must be a PostgreSQL URL.');
  }
  if (!['postgres:', 'postgresql:'].includes(database.protocol) ||
      database.searchParams.get('sslmode') !== 'verify-full' ||
      database.searchParams.getAll('sslmode').length !== 1) {
    throw new Error('VINORYX_DATABASE_URL must require sslmode=verify-full.');
  }
  const verifyToken = await createTokenVerifier({
    issuer: env.VINORYX_OIDC_ISSUER,
    audience: env.VINORYX_OIDC_AUDIENCE,
    jwksUrl: env.VINORYX_OIDC_JWKS_URL,
  });
  const pool = new Pool({ connectionString: env.VINORYX_DATABASE_URL, ssl: { rejectUnauthorized: true }, max: 4 });
  return { handler: createDealHandler({ pool, verifyToken }), close: () => pool.end() };
}

module.exports = { createRuntime };
