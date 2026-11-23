'use strict';

class InvalidTokenError extends Error {}

function requireHttps(value, name) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${name} must be an HTTPS URL.`);
  }
  if (url.protocol !== 'https:' || url.username || url.password || url.hash) {
    throw new Error(`${name} must be an HTTPS URL without credentials or a fragment.`);
  }
  return url;
}

async function createTokenVerifier({ issuer, audience, jwksUrl, keyResolver }) {
  requireHttps(issuer, 'OIDC issuer');
  if (typeof audience !== 'string' || !audience.trim()) {
    throw new Error('An OIDC API audience is required.');
  }
  const jose = await import('jose');
  const keys = keyResolver || jose.createRemoteJWKSet(requireHttps(jwksUrl, 'OIDC JWKS URL'));
  const invalidCodes = new Set([
    'ERR_JWT_EXPIRED', 'ERR_JWT_CLAIM_VALIDATION_FAILED', 'ERR_JWT_INVALID',
    'ERR_JWS_INVALID', 'ERR_JWS_SIGNATURE_VERIFICATION_FAILED',
    'ERR_JOSE_ALG_NOT_ALLOWED', 'ERR_JWKS_NO_MATCHING_KEY',
  ]);
  return async token => {
    let payload;
    try {
      ({ payload } = await jose.jwtVerify(token, keys, {
        issuer, audience, algorithms: ['RS256'], requiredClaims: ['iss', 'sub', 'aud', 'iat', 'exp'],
        maxTokenAge: '1h', clockTolerance: 5,
      }));
    } catch (error) {
      if (invalidCodes.has(error.code)) throw new InvalidTokenError('Invalid access token.');
      throw error;
    }
    if (typeof payload.sub !== 'string' || !payload.sub || payload.sub.length > 255) {
      throw new InvalidTokenError('Invalid access token.');
    }
    return { issuer, subject: payload.sub };
  };
}

module.exports = { createTokenVerifier, InvalidTokenError };
