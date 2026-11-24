const lifetime = 7 * 24 * 60 * 60 * 1000;

function hex(bytes) {
  return Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
}

async function tokenHash(token) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return hex(new Uint8Array(digest));
}

export function normalizeEmail(raw) {
  const email = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  return email.length <= 254 && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email) ? email : null;
}

export async function listInvitations(db) {
  const { results } = await db.prepare(
    "SELECT id, email, expires_at FROM invitations WHERE expires_at > ? ORDER BY expires_at DESC, email"
  ).bind(Date.now()).all();
  return results;
}

export async function createInvitation(db, email) {
  const token = hex(crypto.getRandomValues(new Uint8Array(32)));
  const digest = await tokenHash(token);
  const now = Date.now();
  const expiresAt = now + lifetime;
  const [, result] = await db.batch([
    db.prepare("DELETE FROM invitations WHERE expires_at <= ?").bind(now),
    db.prepare(`INSERT INTO invitations (id, email, token_hash, expires_at)
      SELECT ?, ?, ?, ? WHERE NOT EXISTS (
        SELECT 1 FROM memberships WHERE lower(email) = ? AND status <> 'pending'
      )
      ON CONFLICT(email) DO UPDATE SET id = excluded.id,
        token_hash = excluded.token_hash, expires_at = excluded.expires_at`)
      .bind(crypto.randomUUID(), email, digest, expiresAt, email),
  ]);
  return result.meta.changes === 1 ? { token, expiresAt } : null;
}

export async function cancelInvitation(db, id) {
  if (typeof id !== "string" || id.length !== 36) return false;
  const result = await db.prepare("DELETE FROM invitations WHERE id = ?").bind(id).run();
  return result.meta.changes === 1;
}

export async function redeemInvitation(db, token, user) {
  const email = normalizeEmail(user.email);
  if (!email || typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) return false;
  const digest = await tokenHash(token);
  const now = Date.now();

  // D1 runs the batch in a transaction. A successful claim replaces the
  // owner-facing row ID with a fresh transaction marker. The grant and deletion
  // both require that marker, so unsuccessful claims cannot alter either record.
  const claimId = crypto.randomUUID();
  const [claim, membership, deletion] = await db.batch([
    db.prepare(`UPDATE invitations SET id = ? WHERE token_hash = ? AND email = ? AND expires_at > ?
      AND NOT EXISTS (SELECT 1 FROM memberships WHERE lower(email) = ? AND user_id <> ?)
      AND NOT EXISTS (SELECT 1 FROM memberships WHERE user_id = ? AND (status <> 'pending' OR lower(email) <> ?))`)
      .bind(claimId, digest, email, now, email, user.id, user.id, email),
    db.prepare(`INSERT INTO memberships (user_id, email, status, requested_at, updated_at)
      SELECT ?, ?, 'approved', ?, ? FROM invitations WHERE id = ? AND token_hash = ?
      ON CONFLICT(user_id) DO UPDATE SET status = 'approved',
        updated_at = excluded.updated_at, revision = memberships.revision + 1`)
      .bind(user.id, email, now, now, claimId, digest),
    db.prepare("DELETE FROM invitations WHERE id = ? AND token_hash = ?").bind(claimId, digest),
  ]);
  return [claim, membership, deletion].every(result => result.meta.changes === 1);
}
