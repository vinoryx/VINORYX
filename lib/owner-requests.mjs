import { cleanText, ensureAccessTables } from './access-state.mjs';
import { ownerInboxView } from './console.mjs';

const outcomes = {review:'reviewed', approve:'approved', decline:'declined', archive:'archived'};
const accountColumns = `m.user_id, m.email, m.status, m.requested_at, m.updated_at,
  p.display_name, p.organization, p.team_role, p.store, p.region, p.directory_access, p.read_at, p.first_seen_at, p.last_seen_at,
  p.revision AS profile_revision, person.name AS person_name,
  CASE WHEN person.state='allowed' AND lower(person.email)=lower(m.email) THEN 1 ELSE 0 END AS linked`;
const accountJoin = `FROM memberships m LEFT JOIN account_profiles p ON p.user_id=m.user_id
  LEFT JOIN access_people person ON person.user_id=m.user_id WHERE NOT EXISTS
  (SELECT 1 FROM site_owner o WHERE o.slot=1 AND o.user_id=m.user_id)`;

const combinedHistory = `SELECT actor,action,target,created_at,detail FROM access_audit
  UNION ALL SELECT actor_user_id AS actor,'people.'||action AS action,person_id AS target,created_at,details AS detail FROM access_directory_events`;

export async function ownerUnreadCounts(db) {
  await ensureAccessTables(db);
  return db.prepare(`SELECT
    (SELECT COUNT(*) FROM access_requests WHERE read_at IS NULL AND status<>'archived') AS requests,
    (SELECT COUNT(*) FROM memberships m LEFT JOIN account_profiles p ON p.user_id=m.user_id
      WHERE p.read_at IS NULL AND NOT EXISTS (SELECT 1 FROM site_owner o WHERE o.user_id=m.user_id)) AS signups`).first();
}

function afterChange(db, actor, action, target, now) {
  return db.prepare('INSERT INTO access_audit(id,actor,action,target,created_at,detail) SELECT ?,?,?,?,?,? WHERE changes()=1')
    .bind(crypto.randomUUID(),actor,action,target,now,'');
}

async function inbox(db,url,notices=[]) {
  const asOf = Date.now();
  const q = cleanText(url.searchParams.get('q'),120);
  const search = '%' + q.toLowerCase().replace(/[\\%_]/g,'\\$&') + '%';
  const requestedStatus=url.searchParams.get('status');
  const status=['pending','reviewed','approved','declined','archived'].includes(requestedStatus)?requestedStatus:'';
  const [requests,accounts,totals,history,unread] = await Promise.all([
    db.prepare(`SELECT id,name,email,organization,interest,message,status,created_at,updated_at,read_at,revision
      FROM access_requests WHERE (?='' OR status=?) AND lower(name||' '||email||' '||organization||' '||interest||' '||message) LIKE ? ESCAPE '\\'
      ORDER BY read_at IS NULL DESC,created_at DESC,id LIMIT 100`).bind(status,status,search).all(),
    db.prepare(`SELECT ${accountColumns} ${accountJoin}
      AND lower(m.email||' '||COALESCE(person.name,'')||' '||COALESCE(p.display_name,'')||' '||COALESCE(p.organization,'')||' '||COALESCE(p.team_role,'')||' '||COALESCE(p.store,'')||' '||COALESCE(p.region,'')) LIKE ? ESCAPE '\\'
      ORDER BY p.read_at IS NULL DESC,m.requested_at DESC,m.user_id LIMIT 100`).bind(search).all(),
    db.prepare('SELECT (SELECT COUNT(*) FROM memberships) AS accounts, (SELECT COUNT(*) FROM invitations WHERE expires_at>?) AS invitations').bind(asOf).first(),
    db.prepare(combinedHistory+' ORDER BY created_at DESC LIMIT 100').all(),
    ownerUnreadCounts(db)
  ]);
  return ownerInboxView({requests:requests.results,status,unread,history:history.results,accounts:accounts.results,notices,totals,asOf,q});
}

async function profile(db,body,user,now) {
  const target = body.get('user_id');
  const revision = body.get('revision');
  const directory = body.get('directory_access') === 'yes' ? 1 : 0;
  if (typeof target !== 'string' || !target || target.length>512 || !/^\d+$/.test(revision||'') || !Number.isSafeInteger(Number(revision))) {
    return [400,'Choose a current account profile to edit.'];
  }
  const member = await db.prepare(`SELECT ${accountColumns} ${accountJoin} AND m.user_id=?`).bind(target).first();
  if (!member || (directory && (member.status!=='approved' || member.linked!==1))) return [403,'This account is unavailable for that permission change.'];
  if (Number(member.profile_revision || 0)!==Number(revision)) return [409,'This profile changed. Review its current values before saving.'];
  const fields=['display_name','organization','team_role','store','region'];
  const values=fields.map(name=>cleanText(body.get(name),name==='display_name'?100:120));
  const upsert=db.prepare(`INSERT INTO account_profiles(user_id,display_name,organization,team_role,store,region,directory_access)
    SELECT m.user_id,?,?,?,?,?,? ${accountJoin} AND m.user_id=? AND
    ((?=0 AND p.user_id IS NULL) OR p.revision=?) AND
    (?=0 OR (m.status='approved' AND person.state='allowed' AND lower(person.email)=lower(m.email)))
    ON CONFLICT(user_id) DO UPDATE SET display_name=excluded.display_name,organization=excluded.organization,
    team_role=excluded.team_role,store=excluded.store,region=excluded.region,directory_access=excluded.directory_access,revision=account_profiles.revision+1`)
    .bind(...values,directory,target,Number(revision),Number(revision),directory);
  const [change] = await db.batch([upsert,afterChange(db,user.id,'profile.updated',target,now)]);
  return change.meta.changes===1 ? [200,'The account profile and directory permission were saved.'] : [409,'This profile changed. Review its current values before saving.'];
}

async function review(db,body,user,now) {
  const id=body.get('id'), decision=body.get('action'), revision=body.get('revision');
  if(typeof id!=='string' || !id || id.length>512 || !Object.hasOwn(outcomes,decision) || !/^[1-9]\d*$/.test(revision||'') || !Number.isSafeInteger(Number(revision))) {
    return [400,'Choose a current request and review decision.'];
  }
  const [change]=await db.batch([
    db.prepare('UPDATE access_requests SET status=?,read_at=?,updated_at=?,revision=revision+1 WHERE id=? AND revision=?')
      .bind(outcomes[decision],now,now,id,Number(revision)), afterChange(db,user.id,'request.'+decision,id,now)
  ]);
  return change.meta.changes===1 ? [200,'The inquiry was marked '+outcomes[decision]+'.'] : [409,'This inquiry changed. Review its current status before choosing a decision.'];
}

async function readReceived(db,body,user,now) {
  const through=Number(body.get('through'));
  if (!Number.isSafeInteger(through) || through<1 || through>now) return [400,'Open the current inbox before marking activity as read.'];
  await db.batch([
    db.prepare('UPDATE access_requests SET read_at=? WHERE read_at IS NULL AND created_at<=?').bind(now,through),
    db.prepare(`INSERT INTO account_profiles(user_id,read_at) SELECT user_id,? FROM memberships WHERE requested_at<=?
      ON CONFLICT(user_id) DO UPDATE SET read_at=excluded.read_at WHERE account_profiles.read_at IS NULL`).bind(now,through),
    db.prepare('INSERT INTO access_audit(id,actor,action,target,created_at,detail) VALUES(?,?,?, ?,?,?)')
      .bind(crypto.randomUUID(),user.id,'notifications.read','owner-inbox',now,'')
  ]);
  return [200,'The activity received by the time you opened this inbox is marked as read.'];
}

async function exportRecords(db) {
  const queries={
    accounts:'SELECT user_id,email,status,requested_at,updated_at,revision FROM memberships ORDER BY requested_at',
    profiles:'SELECT * FROM account_profiles ORDER BY user_id',
    requests:'SELECT id,user_id,name,email,organization,interest,message,status,created_at,updated_at,read_at,revision FROM access_requests ORDER BY created_at',
    history:combinedHistory+' ORDER BY created_at',
    people:'SELECT id,name,email,organization,state,user_id,revision,created_at,updated_at FROM access_people ORDER BY created_at',
    invitations:'SELECT email,expires_at FROM invitations WHERE expires_at>? ORDER BY expires_at'
  };
  const now=Date.now();
  const results=await db.batch(Object.entries(queries).map(([key,sql])=>key==='invitations'?db.prepare(sql).bind(now):db.prepare(sql)));
  return {schema:'vinoryx-access-export',version:1,exportedAt:new Date(now).toISOString(),billing:'Not enabled',
    ...Object.fromEntries(Object.keys(queries).map((name,i)=>[name,results[i].results]))};
}

export async function ownerAccessResponse(request,db,user,privateHeaders={}) {
  const url=new URL(request.url);
  const path=url.pathname.replace(/\/$/,'');
  const respond=(content,status=200,type='text/html; charset=utf-8',extra={})=>new Response(request.method==='HEAD'?null:content,{
    status,headers:{...privateHeaders,'Content-Type':type,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',...extra}
  });
  if(!user?.id || !(await db.prepare('SELECT 1 FROM site_owner WHERE slot=1 AND user_id=?').bind(user.id).first())) return respond('Owner access required.',403);
  await ensureAccessTables(db);
  if(request.method==='GET' || request.method==='HEAD') {
    if(path==='/admin/inquiries') return respond(await inbox(db,url));
    if(path==='/admin/notifications') return respond(JSON.stringify({ok:true,unread:await ownerUnreadCounts(db),billing:'Not enabled'}),200,'application/json');
    if(path==='/admin/export') return respond(JSON.stringify(await exportRecords(db)),200,'application/json',{'Content-Disposition':'attachment; filename="VINORYX-access-records.json"'});
    return respond('Method unavailable.',405);
  }
  const handler={'/admin/read':readReceived,'/admin/requests':review,'/admin/profile':profile}[path];
  if(request.method!=='POST' || !handler) return respond('Method unavailable.',405);
  if(request.headers.get('origin')!==url.origin || request.headers.get('content-type')?.split(';')[0].trim()!=='application/x-www-form-urlencoded') return respond('Open the owner inbox to change a record.',403);
  const [status,message]=await handler(db,await request.formData(),user,Date.now());
  return respond(await inbox(db,url,[{error:status>=400,message}]),status);
}
