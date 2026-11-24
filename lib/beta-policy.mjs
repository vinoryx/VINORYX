import { normalizeEmail } from './invites.mjs';

// An omitted setting preserves the general owner-managed membership model.
// A configured but invalid beta list fails closed.
export function betaPolicy(raw) {
  if (raw === undefined || raw === null || raw === '') return {configured:false,valid:true,testers:[]};
  try {
    const rows = JSON.parse(raw);
    if (!Array.isArray(rows) || rows.length !== 2) throw new Error('Expected two testers');
    const testers = rows.map(row => ({email:normalizeEmail(row?.email),name:String(row?.name || '').trim().slice(0,100)}));
    if (testers.some(row => !row.email || !row.name) || new Set(testers.map(row=>row.email)).size !== 2) throw new Error('Invalid testers');
    return {configured:true,valid:true,testers};
  } catch { return {configured:true,valid:false,testers:[]}; }
}

export function betaAllows(policy, email) {
  return policy.valid && (!policy.configured || policy.testers.some(row=>row.email === normalizeEmail(email)));
}
