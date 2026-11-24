/* Hosted private contact tab inside the existing VFI Hub. No employee data is
 * bundled here; every read/write is checked by the same-origin private API. */
(function(){
  'use strict';
  if(globalThis.VXPrivateContacts)return;
  const views=new WeakMap(),resolver=globalThis.VXContactResolver;
  const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const manager=()=>{try{return typeof v38Manager!=='undefined'&&v38Manager&&!v38Manager.closed?v38Manager:null;}catch{return null;}};
  const styles=`
  #vxPrivateContactTab{font:14px/1.5 system-ui;flex:1;min-height:0;overflow:auto;padding:16px;background:var(--vx-tool-bg,#eef2f8);color:var(--vx-tool-ink,#172337)}
  #vxPrivateContactTab[hidden],#vxVfiHub iframe[hidden]{display:none!important}#vxPrivateContactTab h2{font-size:21px;margin:0 0 6px}#vxPrivateContactTab p{margin:6px 0 12px}#vxPrivateContactTab input,#vxPrivateContactTab select,#vxPrivateContactTab textarea,#vxPrivateContactTab button{font:inherit;color:inherit;background:var(--vx-tool-panel,#fff);border:1px solid var(--vx-tool-line,#97abc5);border-radius:6px;padding:8px;min-height:36px}#vxPrivateContactTab button{cursor:pointer}#vxPrivateContactTab button:disabled{opacity:.55;cursor:default}#vxPrivateContactTab :focus-visible{outline:3px solid #2188df;outline-offset:2px}
  .vxcontact-tools,.vxcontact-views,.vxcontact-actions{display:flex;flex-wrap:wrap;gap:7px;align-items:center}.vxcontact-tools{margin-bottom:10px}.vxcontact-tools input{flex:1;min-width:180px}.vxcontact-views{margin-bottom:12px}.vxcontact-views [aria-pressed=true]{background:#1768ae!important;color:#fff!important}.vxcontact-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:9px}.vxcontact-card{padding:13px;background:var(--vx-tool-panel,#fff);border:1px solid var(--vx-tool-line,#bac7d8);border-radius:8px;overflow-wrap:anywhere}.vxcontact-card h3{margin:0;font-size:16px}.vxcontact-card p{font-size:13px;opacity:.85}.vxcontact-status{padding:10px;border-left:3px solid #267ab8;background:var(--vx-tool-panel,#fff);min-height:40px}.vxcontact-profile{margin:10px 0;padding:14px;background:var(--vx-tool-panel,#fff);border:1px solid var(--vx-tool-line,#9eafc6);border-radius:9px}.vxcontact-profile label{display:block;margin:8px 0}.vxcontact-profile input:not([type=checkbox]),.vxcontact-profile textarea,.vxcontact-profile select{width:100%}.vxcontact-profile textarea{min-height:65px}.vxcontact-meta{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 12px}.vxcontact-review{padding:10px;border:1px solid var(--vx-tool-line,#b0c2d8);margin:7px 0;border-radius:6px}.vxcontact-review p{margin:5px 0}.vxcontact-note{font-size:12px}.vxcontact-review form input{width:min(100%,480px)}
  body[data-vx-theme=dark] #vxPrivateContactTab{--vx-tool-bg:#101925;--vx-tool-ink:#edf5ff;--vx-tool-panel:#1c2b3e;--vx-tool-line:#647d99}body[data-vx-theme=light] #vxPrivateContactTab{--vx-tool-bg:#edf2f7;--vx-tool-ink:#172337;--vx-tool-panel:#fff;--vx-tool-line:#91a4bd}
  @media(max-width:620px){.vxcontact-meta{grid-template-columns:1fr}.vxcontact-list{grid-template-columns:1fr}}
  `;
  async function api(view,params){
    if(view.busy)throw Error('A directory action is still being saved.');
    view.busy=true;const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),15000);
    try{
      const response=await fetch('/app/contacts',{method:params?'POST':'GET',credentials:'same-origin',signal:controller.signal,headers:{Accept:'application/json',...(params?{'Content-Type':'application/x-www-form-urlencoded'}:{})},body:params?new URLSearchParams(params):undefined});
      const data=await response.json();if(!response.ok||!data.ok)throw Error(data.message||'Private contact book unavailable.');return data;
    }catch(error){if(error.name==='AbortError')throw Error('The request timed out. Refresh to check whether it saved.');throw error;}
    finally{clearTimeout(timeout);view.busy=false;}
  }
  function status(view,message){view.root.querySelector('[data-contact-status]').textContent=message;}
  async function reload(view){try{status(view,'Loading your private contact book…');view.data=await api(view);render(view);status(view,'Private contact book ready. Browsing never places a call.');}catch(error){status(view,error.message);}}
  function searchText(person){return [person.name,...(person.aliases||[]).filter(a=>a.verified).map(a=>a.value),...(person.roles||[]),...(person.teams||[]),...(person.associations||[]).flatMap(a=>[a.storeId,a.storeName,a.region]),...(person.destinations||[]).map(d=>d.value),...Object.values(person.manual||{}).filter(v=>typeof v==='string')].join(' ').toLowerCase();}
  function render(view){
    const {data}=view;if(!data)return;
    const q=view.query.trim().toLowerCase(),digits=q.replace(/\D/g,'');
    let people=data.people.filter(p=>!p.archived||view.filter==='Archived');
    if(view.filter==='VFI Managers')people=people.filter(p=>p.roles?.some(r=>r.startsWith('VFI')));
    if(view.filter==='Doc Pros')people=people.filter(p=>p.roles?.includes('Doc Pro'));
    if(view.filter==='Favorites')people=people.filter(p=>data.preferences[p.id]?.favorite);
    if(view.filter==='Recent')people=people.filter(p=>data.preferences[p.id]?.recentAt).sort((a,b)=>data.preferences[b.id].recentAt-data.preferences[a.id].recentAt);
    if(view.filter==='Archived')people=people.filter(p=>p.archived);
    if(q)people=people.filter(p=>searchText(p).includes(q)||(digits.length>=7&&resolver.destinations(p,'phone').some(v=>v.includes(digits))));
    view.root.querySelector('[data-contact-owner]').hidden=!data.owner;
    view.root.querySelector('[data-contact-count]').textContent=people.length+' people shown · '+data.people.filter(p=>!p.archived).length+' current contacts';
    const list=view.root.querySelector('[data-contact-list]');
    list.innerHTML=people.map(p=>{
      const result=resolver.resolve(data.people,p.id,data.preferences,{zoomPhone:'unknown'}),label=result.status==='ready'&&result.method==='room'?'Join Zoom Room':result.status==='ready'?'Call '+p.name:'Call '+p.name;
      return `<article class="vxcontact-card"><h3>${escape(p.name)}${data.preferences[p.id]?.favorite?' ★':''}</h3><p>${escape([...(p.roles||[]),...(p.teams||[])].join(' · '))}</p><p>${escape((p.associations||[]).map(a=>'Store '+a.storeId+' · '+a.region).join(' / ')||'Store association not confirmed')}</p><div class="vxcontact-actions"><button type="button" data-contact-call="${escape(p.id)}"${p.archived?' disabled':''}>${escape(label)}</button><button type="button" data-contact-open="${escape(p.id)}">Profile</button></div></article>`;
    }).join('')||'<p>No people match this view.</p>';
    if(data.owner){const last=data.imports?.at(-1);view.root.querySelector('[data-contact-import-summary]').textContent=last?`Last import: ${last.counts.added} added, ${last.counts.enriched} enriched, ${last.counts.unchanged} unchanged, ${last.counts.duplicateSkipped} duplicate rows skipped, ${last.counts.excluded} excluded, ${last.counts.reviewNeeded} new review cases.`:'No import recorded.';view.root.querySelector('[data-contact-review]').innerHTML=data.review.map(r=>`<div class="vxcontact-review"><strong>${escape(r.type)} · ${escape(r.status)}</strong><p>${escape(r.detail)}</p><p class="vxcontact-note">${escape((r.personIds||[]).map(id=>data.people.find(p=>p.id===id)?.name).filter(Boolean).join(' / '))}</p><details><summary>Provenance and review</summary><pre>${escape(JSON.stringify(r.provenance,null,2))}</pre>${r.resolution?`<p>${escape(r.resolution.note)}</p>`:''}<form data-contact-review-form="${escape(r.id)}"><input name="note" maxlength="1000" required placeholder="Evidence for this decision"><button name="status" value="resolved">Mark resolved</button><button name="status" value="pending">Keep in review</button></form></details></div>`).join('');}
  }
  function profile(view,id,adding=false){
    const p=adding?{id:'',name:'',manual:{},aliases:[],roles:[],provenance:[],destinations:[]}:view.data.people.find(p=>p.id===id);if(!p)return;
    const prefs=view.data.preferences[id]||{},dest=kind=>resolver.destinations(p,kind).join(', '),root=view.root.querySelector('[data-contact-profile]');
    root.hidden=false;root.innerHTML=`<div class="vxcontact-actions"><h3>${adding?'Add contact':escape(p.name)}</h3><button type="button" data-contact-close-profile>Close profile</button></div><p>${escape((p.roles||[]).join(' · '))}</p><div class="vxcontact-meta"><p>Phone: ${escape(dest('phone')||'Not supplied')}</p><p>Email: ${escape(dest('email')||'Not supplied')}</p><p>Zoom identifier: ${escape(dest('zoom-id')||'Not supplied')}</p><p>CDK server: ${escape((p.cdkServers||[]).join(' / ')||'Not supplied')}</p></div><p class="vxcontact-note">Zoom identifiers are kept separate from phone and room links. A numeric Zoom ID does not establish a supported direct contact call. Zoom Phone entitlement: unknown. Phone launches may require a supported phone application.</p>${!adding?`<div class="vxcontact-actions"><button type="button" data-contact-call="${escape(id)}">Call ${escape(p.name)}</button><button type="button" data-contact-copy="${escape(dest('email')||dest('phone')||dest('zoom-id'))}">Copy contact destination</button>${dest('room')?`<button type="button" data-contact-room="${escape(id)}">Join Zoom Room</button>`:''}</div><form data-contact-pref="${escape(id)}"><label><input type="checkbox" name="favorite"${prefs.favorite?' checked':''}> Favorite</label><label>Preferred call method<select name="preferred_method"><option value="phone"${!prefs.preferredMethod||prefs.preferredMethod==='phone'?' selected':''}>Call Phone (system phone handler)</option><option value="zoom-phone"${prefs.preferredMethod==='zoom-phone'?' selected':''}>Zoom Phone (requires verified entitlement)</option><option value="zoom-contact"${prefs.preferredMethod==='zoom-contact'?' selected':''}>Open Zoom Contact (copy fallback)</option><option value="room"${prefs.preferredMethod==='room'?' selected':''}>Join saved Zoom Room</option></select></label><label>My private notes<textarea name="notes" maxlength="2000">${escape(prefs.notes||'')}</textarea></label><button>Save my preferences</button></form>`:''}${view.data.owner?`<details${adding?' open':''}><summary>${adding?'Contact details':'Edit confirmed details'}</summary><form data-contact-edit="${escape(id)}"><div class="vxcontact-meta">${[['name','Name',p.name],['phone','Preferred phone',p.manual?.phone??dest('phone')],['email','Email',p.manual?.email??dest('email')],['room','Verified HTTPS Zoom room URL',p.manual?.room??dest('room')],['aliases','Verified aliases (comma separated)',p.aliases?.filter(a=>a.verified).map(a=>a.value).join(', ')],['roles','Roles: VFI Manager, Doc Pro, VFI Director, VFI Training',(p.roles||[]).join(', ')],['teams','Teams (comma separated)',(p.teams||[]).join(', ')],['stores','Verified store numbers (comma separated)',(p.associations||[]).map(a=>a.storeId).join(', ')],['cdk_servers','CDK servers (separate from Region)',(p.cdkServers||[]).join(', ')]].map(([name,label,value])=>`<label>${label}<input name="${name}" value="${escape(value)}"${name==='name'?' required':''} maxlength="${name==='room'?512:300}"></label>`).join('')}</div><p class="vxcontact-note">Saving a confirmed field preserves that correction on later imports. Clearing a destination removes it from calling choices.</p><button>${adding?'Add contact':'Save confirmed details'}</button></form>${!adding?`<button type="button" data-contact-archive="${escape(id)}" data-action="${p.archived?'restore':'archive'}">${p.archived?'Restore contact':'Archive contact'}</button>`:''}</details>`:''}<details><summary>Source provenance</summary><pre>${escape(JSON.stringify(p.provenance,null,2))}</pre></details>`;
  }
  async function call(view,query,method){
    const prefs=method?{...view.data.preferences,[query]:{...view.data.preferences[query],preferredMethod:method}}:view.data.preferences;
    const resolution=resolver.resolve(view.data.people,query,prefs,{zoomPhone:'unknown'}),result=view.launch(resolution,{explicit:true});status(view,result.message||resolution.message);
    const choice=view.root.querySelector('[data-contact-choice]');choice.innerHTML='';
    if(result.status==='ambiguous')choice.innerHTML=result.choices.map(p=>`<button type="button" data-contact-call="${escape(p.id)}">Call ${escape(p.name)}</button>`).join('');
    if(result.copy)choice.innerHTML+=`<button type="button" data-contact-copy="${escape(result.copy)}">Copy destination</button>`;
    if(result.status==='requested'){
      const id=result.person.id,p=view.data.preferences[id]||{};
      try{const saved=await api(view,{action:'preference',person_id:id,preference_revision:view.data.preferenceRevision,favorite:p.favorite?'yes':'',notes:p.notes||'',preferred_method:p.preferredMethod||'',recent:'yes'});view.data.preferences=saved.preferences;view.data.preferenceRevision=saved.preferenceRevision;}catch{}
    }
  }
  function mount(){
    const w=manager(),d=w?.document;if(!d?.body||!resolver)return null;
    try{globalThis.VinoryxVFIHub?.mount?.();}catch{}
    const dialog=d.getElementById('vxVfiHub');if(!dialog)return null;
    let view=views.get(d);if(view)return view;
    const style=d.createElement('style');style.textContent=styles;d.head.append(style);
    d.getElementById('vxContactsButton')?.remove();d.getElementById('vxContactsDialog')?.remove();
    const tabs=d.createElement('div');tabs.className='vxcontact-actions';tabs.innerHTML='<button type="button" data-vfi-reference>Stores &amp; references</button><button type="button" data-vfi-contacts>Contacts</button>';
    dialog.querySelector('.vx-vfi-top')?.append(tabs);
    const root=d.createElement('section');root.id='vxPrivateContactTab';root.hidden=true;root.innerHTML=`<h2>Private contact book</h2><p class="vxcontact-note">Your VFI Managers and Doc Pros. Personal preferences are saved to your signed-in account.</p><div class="vxcontact-tools"><input type="search" data-contact-search aria-label="Search contacts" placeholder="Name, alias, team, store, region, email or phone"><button type="button" data-contact-refresh>Refresh</button><a href="/app/contacts?export=1" download>Export contacts</a></div><div class="vxcontact-views">${['All','VFI Managers','Doc Pros','Favorites','Recent','Archived'].map(name=>`<button type="button" data-contact-filter="${name}" aria-pressed="${name==='All'}">${name}</button>`).join('')}</div><form data-contact-command class="vxcontact-tools"><input name="command" placeholder="Call a person by name" aria-label="Explicit call command"><button>Call person</button></form><p class="vxcontact-status" data-contact-status role="status" aria-live="polite">Loading private contacts…</p><div class="vxcontact-actions" data-contact-choice></div><p class="vxcontact-note" data-contact-count></p><div class="vxcontact-profile" data-contact-profile hidden></div><div class="vxcontact-list" data-contact-list></div><details data-contact-owner hidden><summary>Owner import and review</summary><p data-contact-import-summary></p><div class="vxcontact-actions"><button type="button" data-contact-add>Add contact</button><button type="button" data-contact-reimport>Reconcile supplied sources</button></div><form data-contact-import><label>Source layout <select name="kind"><option value="docpro">Doc Pro table</option><option value="vfi">VFI side-by-side roster</option></select></label><label>Source name <input name="source_name" maxlength="100" required></label><label>Markdown source <textarea name="source" required maxlength="500000"></textarea></label><button>Import and reconcile</button></form><p>Imports preserve confirmed fields and archived records. Shared numbers and blank store continuations remain review cases.</p><div data-contact-review></div></details>`;
    dialog.append(root);view={w,d,dialog,root,data:null,query:'',filter:'All',busy:false,launch:resolver.createHandler({launch(url){const a=d.createElement('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.hidden=true;d.body.append(a);a.click();a.remove();}})};views.set(d,view);
    const show=()=>{dialog.querySelector('iframe').hidden=true;root.hidden=false;if(!view.data)void reload(view);};
    tabs.querySelector('[data-vfi-contacts]').addEventListener('click',show);
    tabs.querySelector('[data-vfi-reference]').addEventListener('click',()=>{root.hidden=true;dialog.querySelector('iframe').hidden=false;});
    root.addEventListener('input',event=>{if(event.target.matches('[data-contact-search]')){view.query=event.target.value;render(view);}});
    root.addEventListener('click',event=>{
      const button=event.target.closest('button');if(!button)return;
      if(button.dataset.contactFilter){view.filter=button.dataset.contactFilter;for(const b of root.querySelectorAll('[data-contact-filter]'))b.setAttribute('aria-pressed',String(b===button));render(view);}
      if(button.hasAttribute('data-contact-refresh'))void reload(view);
      if(button.dataset.contactOpen)profile(view,button.dataset.contactOpen);
      if(button.hasAttribute('data-contact-add'))profile(view,'',true);
      if(button.hasAttribute('data-contact-close-profile'))root.querySelector('[data-contact-profile]').hidden=true;
      if(button.dataset.contactCall)void call(view,button.dataset.contactCall);
      if(button.dataset.contactRoom)void call(view,button.dataset.contactRoom,'room');
      if(button.hasAttribute('data-contact-copy')){const value=button.dataset.contactCopy;if(navigator.clipboard?.writeText)navigator.clipboard.writeText(value).then(()=>status(view,'Destination copied. No call placed.'),()=>status(view,'Copy this destination: '+value));else status(view,'Copy this destination: '+value);}
      if(button.hasAttribute('data-contact-reimport')||button.hasAttribute('data-contact-archive')){const params=button.hasAttribute('data-contact-reimport')?{action:'import-seed'}:{action:button.dataset.action,person_id:button.dataset.contactArchive};void mutation(view,params);}
    });
    root.addEventListener('submit',event=>{
      const f=event.target;event.preventDefault();if(!view.data)return;const values=Object.fromEntries(new FormData(f));
      if(f.hasAttribute('data-contact-command')){void call(view,String(values.command||'').replace(/^call\s+/i,''));return;}
      if(f.hasAttribute('data-contact-pref')){const id=f.dataset.contactPref;void mutation(view,{...values,action:'preference',person_id:id,favorite:f.querySelector('[name=favorite]').checked?'yes':'',preference_revision:view.data.preferenceRevision});return;}
      if(f.hasAttribute('data-contact-edit')){void mutation(view,{...values,action:f.dataset.contactEdit?'edit':'add',person_id:f.dataset.contactEdit});return;}
      if(f.hasAttribute('data-contact-import')){void mutation(view,{...values,action:'import'});return;}
      if(f.hasAttribute('data-contact-review-form'))void mutation(view,{...values,action:'review',review_id:f.dataset.contactReviewForm,status:event.submitter?.value||'pending'});
    });
    return view;
  }
  async function mutation(view,params){try{const result=await api(view,{...params,revision:view.data.revision});const message=result.message;await reload(view);status(view,message);view.root.querySelector('[data-contact-profile]').hidden=true;}catch(error){status(view,error.message);}}
  const previous=typeof v38RenderManager==='function'?v38RenderManager:null;
  if(previous)v38RenderManager=function(){const result=previous.apply(this,arguments);try{mount();}catch{}return result;};
  globalThis.VXPrivateContacts=Object.freeze({mount,open(){const view=mount();if(!view)return false;globalThis.VinoryxVFIHub?.open?.();view.dialog.querySelector('[data-vfi-contacts]').click();return true;}});
  mount();
})();
