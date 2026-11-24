// Private contact reconciliation. Source text is parsed on the server; it is
// never imported by marketing, member downloads, or public JavaScript bundles.
import {digest} from './access-state.mjs';
export const contactText=value=>String(value??'').replace(/\\@/g,'@').replace(/\[([^\]]+)\]\(mailto:[^)]+\)/gi,'$1').replace(/\u00a0/g,' ').replace(/[\u0000-\u001f\u007f]/g,' ').trim();
const key=value=>contactText(value).toLowerCase().replace(/\s+/g,' ');
const list=value=>Array.isArray(value)?value:[];
export function phoneNumber(value){const raw=contactText(value);if(!/^\+?[\d\s().-]+$/.test(raw))return '';const digits=raw.replace(/\D/g,'');return digits.length===10?'+1'+digits:digits.length===11&&digits[0]==='1'?'+'+digits:/^\+/.test(raw)&&digits.length>=8&&digits.length<=15?'+'+digits:'';}
export function contactEmail(value){const raw=key(value);return /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(raw)&&raw.length<=254?raw:'';}
export function zoomRoom(value){try{const u=new URL(contactText(value));return u.protocol==='https:'&&/(^|\.)zoom\.us$/.test(u.hostname)&&/^\/(j\/\d{9,11}|my\/[a-zA-Z0-9._-]+)\/?$/.test(u.pathname)&&!u.username&&!u.password?u.href:'';}catch{return '';}}
const goodName=value=>value&&value.length<=160&&!/^(?:tbd|#value!|sales people|phone|email|zoom|doc pro contact list|store number|vfi directors|vfi training extraordinaire)$/i.test(value)&&/[a-z]/i.test(value)&&/\s/.test(value);
const unique=(values,identity=v=>JSON.stringify(v))=>{const seen=new Set();return values.filter(v=>{const k=identity(v);if(seen.has(k))return false;seen.add(k);return true;});};
const union=(a,b,identity)=>unique([...list(a),...list(b)],identity);
const stable=async(prefix,value)=>prefix+'_'+(await digest(value)).slice(0,24);

export async function parseContactSources(sources,ledger=[]){
  const rows=[],review=[],excluded=[],stores=new Map(ledger.map(s=>[String(s.id),s]));
  async function flag(type,identity,detail,provenance,personKey=''){
    review.push({id:await stable('review',type+'|'+identity),type,detail,personKey,provenance:[provenance],status:'pending'});
  }
  async function add(c,meta,role,team='',store='',sourceStore='',cdk='',zone='',continuation=''){
    const [nameRaw,phoneRaw,emailRaw,zoomRaw]=c.map(contactText),name=nameRaw;
    if(!goodName(name)){if(name||store)excluded.push({...meta,reason:'blank, heading or non-person label'});return;}
    if(/[\/;]/.test(name)){await flag('multi-name',key(name),'Multiple names share a source cell without individual destinations. Keep this entry for review.',meta);excluded.push({...meta,reason:'multi-name destinations unresolved'});return;}
    const email=contactEmail(emailRaw),phone=phoneNumber(phoneRaw),zoomId=/^[\d -]{9,17}$/.test(zoomRaw)?zoomRaw.replace(/\D/g,''):'';
    const identity=email?'email:'+email:phone?'name-phone:'+key(name)+':'+phone:'name-role:'+key(name)+':'+role;
    const provenance={...meta,name,store:store||null,sourceStore:sourceStore||null,cdkServer:cdk||null};
    const destinations=[];
    if(phone)destinations.push({kind:'phone',value:phone,verified:true,verification:'supplied source',provenance:[meta]});
    if(email)destinations.push({kind:'email',value:email,verified:true,verification:'supplied source',provenance:[meta]});
    if(zoomId.length>=9&&zoomId.length<=11)destinations.push({kind:'zoom-id',value:zoomId,verified:true,verification:'source Zoom identifier; destination type not established',provenance:[meta]});
    if(phoneRaw&&!phone)await flag('invalid-phone',identity+'|'+phoneRaw,'Phone format needs review; not callable.',meta,identity);
    if(emailRaw&&!email)await flag('invalid-email',identity+'|'+emailRaw,'Email format needs review.',meta,identity);
    const associations=[];
    if(store){
      const verified=stores.get(store);
      if(verified)associations.push({storeId:store,storeName:verified.displayName||verified.name,region:verified.regionConflict?'':verified.region||'',regionStatus:verified.regionConflict?'review':verified.region?'verified-ledger':'not supplied',sourceStore,provenance:[meta]});
      else await flag('unknown-store',store,'Source store is not in the verified ledger; no confirmed store association was assigned.',provenance,identity);
    }
    if(continuation)await flag('continuation',identity+'|'+continuation,'Blank store columns: possible continuation of store '+continuation+'. No store was forward-filled.',provenance,identity);
    rows.push({identity,name,roles:[role],teams:team?[team]:[],associations,destinations,cdkServers:cdk?[cdk]:[],timeZones:zone?[zone]:[],provenance:[provenance],aliases:[]});
  }
  for(const source of sources){
    if(!source||typeof source.text!=='string'||source.text.length>500000)throw Error('Invalid contact source');
    const name=contactText(source.id||source.name||source.kind),lines=source.text.split(/\r?\n/);
    let priorStore='',section=0,role='VFI Manager',teams=['','',''];
    for(let line=0;line<lines.length;line++){
      if(!lines[line].includes('|'))continue;
      let c=lines[line].split('|').map(contactText);if(!c[0])c.shift();if(!c.at(-1))c.pop();
      if(!c.some(x=>x&&!/^[-:]+$/.test(x)))continue;
      const meta={source:name,line:line+1,section};
      if(source.kind==='docpro'){
        if(/doc pro contact list|store number/i.test(c.join(' '))){priorStore='';section++;continue;}
        const store=/^\d{1,5}$/.test(c[0])?c[0]:'';
        if(store)priorStore=store;
        if(store==='123'&&/mercedes/i.test(c[1]||''))await flag('store-conflict','123:two-dealerships','Store 123 has conflicting source dealership names. The verified ledger stays unchanged.',{...meta,sourceStore:c[1],store:'123'});
        await add([c[3]||'',c[4]||'',c[5]||'',''],meta,'Doc Pro','',store,c[1]||'',c[2]||'',c[6]||'',!store&&c[3]?priorStore:'');
      }else if(source.kind==='vfi'){
        const middle=c[6]||'';
        if(/^VFI DIRECTORS$/i.test(middle)){role='VFI Director';continue;}
        if(/^VFI TRAINING/i.test(middle)){role='VFI Training';continue;}
        if(/^TEAM\s*1$/i.test(c[1]||'')){role='VFI Manager';teams=[c[1],c[6],c[11]];continue;}
        for(const [i,start] of [1,6,11].entries()){
          if(!c[start]||/^(phone|email|zoom)$/i.test(c[start]))continue;
          await add([c[start],c[start+1]||'',c[start+2]||'',c[start+3]||''],{...meta,block:i+1},role,role==='VFI Manager'?teams[i]:'');
        }
      }else throw Error('Choose a Doc Pro or VFI source.');
    }
  }
  const phoneOwners=new Map();
  for(const person of rows)for(const d of person.destinations.filter(d=>d.kind==='phone')){const owners=phoneOwners.get(d.value)||[];if(!owners.some(p=>p.identity===person.identity))owners.push(person);phoneOwners.set(d.value,owners);}
  for(const [phone,owners]of phoneOwners)if(owners.length>1)await flag('shared-phone',owners.map(p=>p.identity).sort().join('|'),'A shared phone with different identity evidence does not establish the same person. Keep these records separate until reviewed.',{source:'cross-source identity review',phone,names:owners.map(p=>p.name)},owners.map(p=>p.identity).join('|'));
  return {rows,review:unique(review,r=>r.id),excluded};
}

export async function reconcileContacts(existing,parsed){
  const people=list(existing?.people).map(p=>structuredClone(p)),review=list(existing?.review).map(p=>structuredClone(p));
  const counts={added:0,enriched:0,unchanged:0,duplicateSkipped:0,excluded:parsed.excluded.length,reviewNeeded:0};
  const byIdentity=new Map();for(const p of people){byIdentity.set(p.identity,p);for(const i of list(p.identities))byIdentity.set(i,p);}
  const seen=new Set();
  const mergeDest=(a,b)=>{
    const out=list(a).map(d=>structuredClone(d));for(const value of b){const old=out.find(d=>d.kind===value.kind&&d.value===value.value);if(old)old.provenance=union(old.provenance,value.provenance);else out.push(value);}return out;
  };
  for(const row of parsed.rows){
    const rowKey=JSON.stringify([row.identity,row.roles,row.teams,row.associations.map(a=>[a.storeId,a.sourceStore]),row.destinations.map(d=>[d.kind,d.value]),row.cdkServers,row.name]);
    const duplicate=seen.has(rowKey);if(duplicate)counts.duplicateSkipped++;seen.add(rowKey);
    let person=byIdentity.get(row.identity);
    if(!person){person={id:await stable('person',row.identity),...structuredClone(row),manual:{},archived:false,revision:1};people.push(person);byIdentity.set(row.identity,person);counts.added++;continue;}
    const before=JSON.stringify(person);
    if(key(person.name)!==key(row.name)&&!person.aliases?.some(a=>key(a.value||a)===key(row.name)))person.aliases=union(person.aliases,[{value:row.name,verified:true,provenance:row.provenance}]);
    if(!Object.hasOwn(person.manual||{},'roles'))person.roles=union(person.roles,row.roles);
    if(!Object.hasOwn(person.manual||{},'teams'))person.teams=union(person.teams,row.teams);
    person.destinations=mergeDest(person.destinations,row.destinations);
    for(const field of ['cdkServers','timeZones','provenance'])if(!Object.hasOwn(person.manual||{},field))person[field]=union(person[field],row[field]);
    person.associations=list(person.associations);
    for(const association of row.associations){const old=person.associations.find(a=>a.storeId===association.storeId);if(old)old.provenance=union(old.provenance,association.provenance);else if(!Object.hasOwn(person.manual||{},'associations'))person.associations.push(association);}
    if(JSON.stringify(person)!==before){person.revision=(person.revision||1)+1;if(!duplicate)counts.enriched++;}else if(!duplicate)counts.unchanged++;
  }
  for(const issue of parsed.review){
    const old=review.find(r=>r.id===issue.id);
    if(old){old.provenance=union(old.provenance,issue.provenance);continue;}
    review.push({...issue,personIds:people.filter(p=>issue.personKey.split('|').includes(p.identity)).map(p=>p.id)});counts.reviewNeeded++;
  }
  return {state:{version:1,people,review},counts};
}
