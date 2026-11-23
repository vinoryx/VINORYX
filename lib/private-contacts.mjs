import {ensureAccessTables,auditStatement,cleanText,digest} from './access-state.mjs';
import {reconcileContacts,parseContactSources,phoneNumber,contactEmail,zoomRoom} from './contact-reconcile.mjs';
const initialized=new WeakSet();
const blank=()=>({version:1,people:[],review:[],imports:[]});
const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store, max-age=0','CDN-Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow','Vary':'Cookie, oai-authenticated-user-id, oai-authenticated-user-email'};
const json=(body,status=200,extra={})=>new Response(JSON.stringify(body),{status,headers:{...headers,...extra}});
export async function ensureContactTables(db){
  await ensureAccessTables(db);if(initialized.has(db))return;
  await db.prepare('CREATE TABLE IF NOT EXISTS private_contact_state(slot INTEGER PRIMARY KEY CHECK(slot=1),document TEXT NOT NULL,revision INTEGER NOT NULL DEFAULT 1,updated_at INTEGER NOT NULL)').run();
  await db.prepare('CREATE TABLE IF NOT EXISTS private_contact_preferences(user_id TEXT PRIMARY KEY NOT NULL,document TEXT NOT NULL,revision INTEGER NOT NULL DEFAULT 1)').run();
  await db.prepare('INSERT OR IGNORE INTO private_contact_state(slot,document,updated_at) VALUES(1,?,?)').bind(JSON.stringify(blank()),Date.now()).run();
  initialized.add(db);
}
export async function directoryAllowed(db,user,owner,approved){
  if(owner)return true;if(!approved)return false;await ensureAccessTables(db);
  const permission=await db.prepare('SELECT directory_access,access_mode FROM account_profiles WHERE user_id=?').bind(user.id).first();
  return permission?.directory_access===1&&permission.access_mode==='active';
}
async function stateRow(db){const row=await db.prepare('SELECT document,revision FROM private_contact_state WHERE slot=1').first();return {...row,state:JSON.parse(row.document)};}
async function preferences(db,id){const row=await db.prepare('SELECT document,revision FROM private_contact_preferences WHERE user_id=?').bind(id).first();return {revision:row?.revision||0,values:row?JSON.parse(row.document):{}};}
async function saveState(db,row,state,actor,action){
  const now=Date.now();
  const [result]=await db.batch([
    db.prepare('UPDATE private_contact_state SET document=?,revision=revision+1,updated_at=? WHERE slot=1 AND revision=?').bind(JSON.stringify(state),now,row.revision),
    db.prepare('INSERT INTO access_audit(id,actor,action,target,created_at,detail) SELECT ?,?,?,?, ?,? FROM private_contact_state WHERE slot=1 AND revision=? AND updated_at=?').bind(crypto.randomUUID(),actor,action,'private-contact-book',now,'No accounts or invitations changed.',row.revision+1,now),
  ]);
  return result.meta.changes===1;
}
function seedValue(raw){try{const seed=typeof raw==='string'?JSON.parse(raw):raw;return seed?.schema==='vinoryx-private-contact-seed'&&Array.isArray(seed.parsed?.rows)&&seed.parsed.rows.length<=3000?seed:null;}catch{return null;}}
async function applyImport(db,row,parsed,fingerprint,actor,label){
  const result=await reconcileContacts(row.state,parsed);
  result.state.imports=[...(row.state.imports||[]).filter(i=>i.fingerprint!==fingerprint),{fingerprint,label,at:Date.now(),counts:result.counts}].slice(-30);
  const saved=await saveState(db,row,result.state,actor,'contacts.import');
  return {saved,counts:result.counts,state:result.state};
}
export async function privateContactsResponse(request,db,user,{owner,seed:rawSeed,ledger=[]}){
  await ensureContactTables(db);
  let row=await stateRow(db);const seed=seedValue(rawSeed);
  if(!ledger.length&&Array.isArray(seed?.ledger))ledger=seed.ledger;
  if(owner&&seed&&!row.state.imports?.some(i=>i.fingerprint===seed.fingerprint)){
    const imported=await applyImport(db,row,seed.parsed,seed.fingerprint,user.id,'Supplied Doc Pro / VFI sources');
    if(!imported.saved)return json({ok:false,message:'The contact book changed. Refresh to continue.'},409);
    row=await stateRow(db);
  }
  if(request.method==='GET'||request.method==='HEAD'){
    const prefs=await preferences(db,user.id),exporting=new URL(request.url).searchParams.get('export')==='1';
    const payload={ok:true,schema:'vinoryx-private-contacts',version:1,revision:row.revision,owner,people:row.state.people,review:owner?row.state.review:[],imports:owner?row.state.imports:[],preferences:prefs.values,preferenceRevision:prefs.revision,zoomPhoneEntitlement:'unknown',musicConnection:'not configured'};
    return request.method==='HEAD'?new Response(null,{headers}):json(payload,200,exporting?{'Content-Disposition':'attachment; filename="VINORYX-private-contacts.json"'}:{});
  }
  const raw=await request.text();if(new TextEncoder().encode(raw).length>1000000)return json({ok:false,message:'This import is too large.'},413);
  const form=new URLSearchParams(raw),action=form.get('action');
  if(action==='preference'){
    const id=form.get('person_id');if(!row.state.people.some(p=>p.id===id))return json({ok:false,message:'Choose an existing person.'},400);
    const prefs=await preferences(db,user.id),expected=Number(form.get('preference_revision'));if(expected!==prefs.revision)return json({ok:false,message:'Your contact preferences changed. Refresh before saving.'},409);
    const person=row.state.people.find(p=>p.id===id),method=String(form.get('preferred_method')||'');
    if(method&&!['phone','zoom-phone','room','zoom-contact'].includes(method))return json({ok:false,message:'Choose a supported call method.'},400);
    const values={...prefs.values,[id]:{...prefs.values[id],favorite:form.get('favorite')==='yes',notes:cleanText(form.get('notes'),2000),preferredMethod:method,phoneVerified:form.get('phone_verified')==='yes'}};
    if(form.get('recent')==='yes')values[id].recentAt=Date.now();
    const result=await db.prepare('INSERT INTO private_contact_preferences(user_id,document,revision) SELECT ?,?,1 WHERE ?=0 ON CONFLICT(user_id) DO UPDATE SET document=excluded.document,revision=private_contact_preferences.revision+1 WHERE private_contact_preferences.revision=?').bind(user.id,JSON.stringify(values),prefs.revision,prefs.revision).run();
    // Existing rows use a separate CAS UPDATE because the INSERT SELECT is intentionally gated.
    let changes=result.meta.changes;
    if(prefs.revision>0){const update=await db.prepare('UPDATE private_contact_preferences SET document=?,revision=revision+1 WHERE user_id=? AND revision=?').bind(JSON.stringify(values),user.id,prefs.revision).run();changes=update.meta.changes;}
    return changes===1?json({ok:true,message:'Your contact preferences are saved.',preferences:values,preferenceRevision:prefs.revision+1}):json({ok:false,message:'Your preferences changed. Refresh before saving.'},409);
  }
  if(!owner)return json({ok:false,message:'Only the owner can change shared contact records or import sources.'},403);
  if(Number(form.get('revision'))!==row.revision)return json({ok:false,message:'The contact book changed. Refresh before saving.'},409);
  if(action==='import-seed'||action==='import'){
    let parsed,fingerprint,label;
    if(action==='import-seed'){if(!seed)return json({ok:false,message:'The supplied sources are unavailable.'},503);({parsed,fingerprint}=seed);label='Supplied sources imported again';}
    else{
      const text=form.get('source')||'',kind=form.get('kind');if(!['docpro','vfi'].includes(kind))return json({ok:false,message:'Choose the source layout.'},400);
      parsed=await parseContactSources([{id:cleanText(form.get('source_name')||'Owner import',100),kind,text}],ledger);fingerprint=await digest(JSON.stringify(parsed));label=cleanText(form.get('source_name')||'Owner import',100);
    }
    const imported=await applyImport(db,row,parsed,fingerprint,user.id,label);
    return imported.saved?json({ok:true,message:'Import reconciled. No missing person was deleted.',counts:imported.counts,revision:row.revision+1}):json({ok:false,message:'The directory changed. Refresh before importing again.'},409);
  }
  const state=row.state,id=form.get('person_id');let person=state.people.find(p=>p.id===id);
  if(action==='review'){
    const issue=state.review.find(i=>i.id===form.get('review_id'));if(!issue)return json({ok:false,message:'Choose a review case.'},400);
    const note=cleanText(form.get('note'),1000);if(!note)return json({ok:false,message:'Record the evidence for this review decision.'},400);
    issue.status=form.get('status')==='resolved'?'resolved':'pending';issue.resolution={note,actor:user.id,at:Date.now()};
  }else if(action==='edit'||action==='add'){
    const name=cleanText(form.get('name'),160),phone=phoneNumber(form.get('phone')),email=contactEmail(form.get('email')),room=zoomRoom(form.get('room'));
    const split=field=>[...new Set(String(form.get(field)||'').split(/[,\n]/).map(s=>cleanText(s,120)).filter(Boolean))].slice(0,30);
    const roles=split('roles'),teams=split('teams'),stores=split('stores'),cdkServers=split('cdk_servers');
    if(roles.some(r=>!['VFI Manager','Doc Pro','VFI Director','VFI Training'].includes(r))||stores.some(id=>!ledger.some(row=>String(row.id)===id)))return json({ok:false,message:'Use a supported role and store numbers from the verified ledger.'},400);
    if(!name||!/[a-z]/i.test(name)||(form.get('phone')&&!phone)||(form.get('email')&&!email)||(form.get('room')&&!room))return json({ok:false,message:'Enter a name and valid phone, email, or HTTPS Zoom room destinations.'},400);
    if(action==='add'){
      if(state.people.some(p=>email&&p.destinations.some(d=>d.kind==='email'&&d.value===email)))return json({ok:false,message:'That email already belongs to a contact. Edit the existing record.'},409);
      const newId=crypto.randomUUID();person={id:newId,identity:'manual:'+newId,name,roles:[],teams:[],aliases:[],associations:[],destinations:[],manual:{},provenance:[],archived:false,revision:1};state.people.push(person);
    }
    if(!person)return json({ok:false,message:'Contact unavailable.'},404);
    person.name=name;person.manual={...person.manual,name,phone,email,room,updatedBy:user.id,updatedAt:Date.now()};
    for(const [field,values]of [['roles',roles],['teams',teams],['cdkServers',cdkServers]])if(form.has(field==='cdkServers'?'cdk_servers':field)){person[field]=values;person.manual[field]=values;}
    if(form.has('stores')){person.associations=stores.map(id=>{const row=ledger.find(s=>String(s.id)===id);return {storeId:id,storeName:row.displayName||row.name,region:row.regionConflict?'':row.region||'',regionStatus:row.regionConflict?'review':row.region?'verified-ledger':'not supplied',provenance:[{source:'Owner confirmed association',actor:user.id,at:Date.now()}]};});person.manual.associations=stores;}
    const aliases=String(form.get('aliases')||'').split(/[,\n]/).map(s=>cleanText(s,160)).filter(Boolean).slice(0,20);
    for(const alias of aliases)if(!person.aliases.some(a=>(a.value||a).toLowerCase()===alias.toLowerCase()))person.aliases.push({value:alias,verified:true,provenance:[{source:'Owner confirmed',at:Date.now()}]});
    person.revision++;person.provenance.push({source:'Owner confirmed',at:Date.now(),actor:user.id});
  }else if(action==='archive'||action==='restore'){
    if(!person)return json({ok:false,message:'Contact unavailable.'},404);person.archived=action==='archive';person.revision++;
  }else return json({ok:false,message:'Choose a supported directory action.'},400);
  return await saveState(db,row,state,user.id,'contacts.'+action)?json({ok:true,message:'Contact book saved.',revision:row.revision+1}):json({ok:false,message:'The directory changed. Refresh before saving again.'},409);
}
