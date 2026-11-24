// Additive access metadata. The existing identity provider, sole owner slot and
// memberships table stay authoritative. No billing or identity credentials live here.
const initialized = new WeakSet();
export const accessSchema = [
  `CREATE TABLE IF NOT EXISTS account_profiles (user_id TEXT PRIMARY KEY NOT NULL, display_name TEXT NOT NULL DEFAULT '', organization TEXT NOT NULL DEFAULT '', team_role TEXT NOT NULL DEFAULT '', store TEXT NOT NULL DEFAULT '', region TEXT NOT NULL DEFAULT '', access_mode TEXT NOT NULL DEFAULT 'active' CHECK(access_mode IN ('active','suspended','revoked','archived')), directory_access INTEGER NOT NULL DEFAULT 0 CHECK(directory_access IN (0,1)), first_seen_at INTEGER, last_seen_at INTEGER, read_at INTEGER, revision INTEGER NOT NULL DEFAULT 1)`,
  `CREATE TABLE IF NOT EXISTS access_requests (id TEXT PRIMARY KEY NOT NULL, fingerprint TEXT NOT NULL UNIQUE, user_id TEXT, name TEXT NOT NULL, email TEXT NOT NULL, organization TEXT NOT NULL DEFAULT '', interest TEXT NOT NULL, message TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','reviewed','approved','declined','archived')), created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, read_at INTEGER, revision INTEGER NOT NULL DEFAULT 1)`,
  `CREATE INDEX IF NOT EXISTS access_requests_status_created ON access_requests(status,created_at)`,
  `CREATE TABLE IF NOT EXISTS access_request_limits (bucket TEXT PRIMARY KEY NOT NULL, count INTEGER NOT NULL, expires_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS access_audit (id TEXT PRIMARY KEY NOT NULL, actor TEXT NOT NULL, action TEXT NOT NULL, target TEXT NOT NULL, created_at INTEGER NOT NULL, detail TEXT NOT NULL DEFAULT '')`,
  `CREATE INDEX IF NOT EXISTS access_audit_created ON access_audit(created_at)`,
];
export async function ensureAccessTables(db) {
  if (initialized.has(db)) return;
  for (const sql of accessSchema) await db.prepare(sql).run();
  initialized.add(db);
}
export function cleanText(value, max = 120) {
  return typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0,max) : '';
}
export async function digest(value) {
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),n=>n.toString(16).padStart(2,'0')).join('');
}
export function auditStatement(db, actor, action, target, now = Date.now(), detail = '', id = crypto.randomUUID()) {
  return db.prepare('INSERT OR IGNORE INTO access_audit(id,actor,action,target,created_at,detail) VALUES(?,?,?,?,?,?)').bind(id,cleanText(actor,512),cleanText(action,80),cleanText(target,512),now,cleanText(detail,300));
}
export async function accessSummary(db,search='') {
  await ensureAccessTables(db);
  const q=String(search||'').trim().toLowerCase(),like='%'+q.replace(/[\\%_]/g,'\\$&')+'%';
  const [requests, unread, history, profiles] = await Promise.all([
    db.prepare("SELECT id,user_id,name,email,organization,interest,message,status,created_at,updated_at,read_at,revision FROM access_requests WHERE lower(name||' '||email||' '||organization||' '||interest||' '||status||' '||message) LIKE ? ESCAPE '\\' ORDER BY CASE WHEN read_at IS NULL THEN 0 ELSE 1 END,created_at DESC LIMIT 100").bind(like).all(),
    db.prepare("SELECT (SELECT COUNT(*) FROM access_requests WHERE read_at IS NULL AND status <> 'archived') AS requests,(SELECT COUNT(*) FROM memberships m LEFT JOIN account_profiles p ON m.user_id=p.user_id WHERE p.read_at IS NULL) AS signups").first(),
    db.prepare('SELECT actor,action,target,created_at,detail FROM access_audit ORDER BY created_at DESC,id DESC LIMIT 100').all(),
    db.prepare('SELECT * FROM account_profiles').all(),
  ]);
  return {requests:requests.results,unread,history:history.results,profiles:profiles.results,billing:'Not enabled'};
}
export async function observeAccount(db,user) {
  await ensureAccessTables(db);
  const now=Date.now();
  await db.prepare(`INSERT INTO account_profiles(user_id,first_seen_at,last_seen_at) VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET first_seen_at=COALESCE(account_profiles.first_seen_at,excluded.first_seen_at),last_seen_at=excluded.last_seen_at WHERE account_profiles.last_seen_at IS NULL OR account_profiles.last_seen_at < ?`).bind(user.id,now,now,now-60000).run();
}
export async function saveAccessRequest(request,db,user=null) {
  const json=(body,status=200)=>{
    const html=request.headers.get('accept')?.includes('text/html')&&!request.headers.get('accept')?.includes('application/json');
    const escape=value=>String(value||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const content=html?`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>VINORYX access request</title><style>body{font:18px/1.6 system-ui;background:#101722;color:#eef5ff;margin:0;padding:clamp(24px,8vw,100px)}main{max-width:700px}a{color:#92d7ff}h1{line-height:1.2}</style><main><p>VINORYX</p><h1>${body.ok?'Request saved':'Request needs attention'}</h1><p>${escape(body.message)}</p><a href="/showcase#access">Return to VINORYX</a></main></html>`:JSON.stringify(body);
    return new Response(content,{status,headers:{'Content-Type':html?'text/html; charset=utf-8':'application/json; charset=utf-8','Cache-Control':'private, no-store','CDN-Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Vary':'Cookie, Origin, Accept'}});
  };
  if(Number(request.headers.get('content-length'))>8192)return json({ok:false,message:'Please shorten the request and try again.'},413);
  const raw=await request.text();
  if(new TextEncoder().encode(raw).length>8192)return json({ok:false,message:'Please shorten the request and try again.'},413);
  const form=new URLSearchParams(raw), fields=['name','email','organization','interest','message','consent'];
  if([...form.keys()].some(k=>!fields.includes(k))||fields.some(k=>form.getAll(k).length>1))return json({ok:false,message:'Please use the request form and try again.'},400);
  const values=Object.fromEntries(fields.map(k=>[k,form.get(k)||'']));
  const email=values.email.trim().toLowerCase();
  if(!values.name.trim()||values.name.length>100||email.length>254||!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)||values.organization.length>120||values.message.length>1200||!['individual','dealership','group'].includes(values.interest)||values.consent!=='yes')return json({ok:false,message:'Enter your name, a valid email, your interest, and permission to review your request.'},400);
  await ensureAccessTables(db);
  const now=Date.now(),name=cleanText(values.name,100),organization=cleanText(values.organization),message=cleanText(values.message,1200);
  const fingerprint=await digest(JSON.stringify([name,email,organization,values.interest,message]));
  const old=await db.prepare('SELECT id FROM access_requests WHERE fingerprint=?').bind(fingerprint).first();
  if(old)return json({ok:true,message:'Your request is saved for the owner to review. This does not activate membership.',requestId:old.id});
  const source=user?.id||request.headers.get('cf-connecting-ip')||'hosted-anonymous';
  const hour=Math.floor(now/3600000),day=Math.floor(now/86400000);
  const bucket=await digest('request-source/'+source+'/'+hour), emailBucket=await digest('request-email/'+email+'/'+day);
  // Both increments are atomic; concurrent callers cannot bypass the persisted bounds.
  await db.batch([
    db.prepare('DELETE FROM access_request_limits WHERE expires_at < ?').bind(now),
    db.prepare('INSERT INTO access_request_limits(bucket,count,expires_at) VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET count=count+1').bind(bucket,now+3600000),
    db.prepare('INSERT INTO access_request_limits(bucket,count,expires_at) VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET count=count+1').bind(emailBucket,now+86400000),
  ]);
  const limits=await db.prepare('SELECT bucket,count FROM access_request_limits WHERE bucket IN (?,?)').bind(bucket,emailBucket).all();
  if(limits.results.some(row=>row.count>(row.bucket===bucket?5:3)))return json({ok:false,message:'Your recent requests are saved. Please wait before submitting another request.'},429);
  const id=crypto.randomUUID();
  const [insert]=await db.batch([
    db.prepare('INSERT OR IGNORE INTO access_requests(id,fingerprint,user_id,name,email,organization,interest,message,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)').bind(id,fingerprint,user?.id||null,name,email,organization,values.interest,message,now,now),
    db.prepare("INSERT OR IGNORE INTO access_audit(id,actor,action,target,created_at,detail) SELECT ?,?,'request.received',id,?,'' FROM access_requests WHERE id=?").bind('request:'+id,user?.id||'visitor',now,id),
  ]);
  const result=insert.meta.changes?{id}:await db.prepare('SELECT id FROM access_requests WHERE fingerprint=?').bind(fingerprint).first();
  return json({ok:true,message:'Your request is saved for the owner to review. This does not activate membership.',requestId:result.id},201);
}
