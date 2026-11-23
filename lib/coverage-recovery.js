/* VINORYX: verified product recovery and separately confirmed limited powertrain.
 * Dealer-program defaults are 1 month / 1,000 additional miles from delivery.
 * They are presented only after a manager confirms this vehicle and agreement.
 */
(function vinoryxCoverageRecovery() {
  'use strict';
  if (globalThis.VXCoverageRecovery) return;
  const own = (object,key) => Object.prototype.hasOwnProperty.call(object,key);
  const copy = value => value == null ? value : JSON.parse(JSON.stringify(value));
  const esc = value => String(value ?? '').replace(/[&<>"']/g,c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money = value => Number(value).toLocaleString('en-US',{style:'currency',currency:'USD'});
  const num = value => Number(value).toLocaleString('en-US',{maximumFractionDigits:0});
  const limitedBenefit = 'Limited powertrain protection under your confirmed warranty agreement';
  const records = new WeakMap();
  let lastRestore = null;
  let busy = false;
  function form() { return state.form || {}; }
  function products() { return v34Deal.products || []; }
  function managerDoc() { try { return v38Manager && !v38Manager.closed ? v38Manager.document : null; } catch (_) { return null; } }
  function identity() {
    const f = form(), facts = v34Deal.facts || {};
    return {vin:String(f.vin || facts.vin || '').trim().toUpperCase(), stock:String(f.stock || facts.stock || '').trim().toUpperCase(),
      customer:String(f.customer || facts.customer || '').trim().toLowerCase(), deal:String(f.darwinDealNumber || facts.darwinDealNumber || ''),
      store:String(f.darwinStoreId || facts.darwinStoreId || ''), year:String(f.year || ''), make:String(f.make || '').toLowerCase(), model:String(f.model || '').toLowerCase()};
  }
  function scopeMatches(saved,now = identity()) {
    if (!saved) return false;
    for (const key of ['vin','stock','customer','deal','store']) if (saved[key] && saved[key] !== now[key]) return false;
    if (!saved.vin) for (const key of ['year','make','model']) if (saved[key] && now[key] && saved[key] !== now[key]) return false;
    return true;
  }
  function identified() { const i = identity(); return !!(i.vin || i.stock || i.year && i.make && i.model); }
  function isLimited(p) { return !!p && (globalThis.VXCoverageTerms?.isLimited?.(p) || /^jmalimitedwarranty$/.test(String(p.name || '').toLowerCase().replace(/[^a-z0-9]/g,''))); }
  function isProgramLimited(p) { return isLimited(p) && p.vxLimitedPowertrain?.version === 1; }
  function noFactoryMode(f = form()) {
    return f.vehiclecondition === 'USED' && f.ownershipstatus !== 'CPO' && f.factoryremaining !== 'YES' && (f.soldasis === 'YES' || f.factoryremaining === 'NO');
  }
  function limitedProduct() { return products().find(p => isLimited(p) && p.vxLimitedPowertrain?.confirmed === true && scopeMatches(p.vxLimitedPowertrain.scope)) || null; }
  function presentedLimited(f = form()) {
    const p = limitedProduct();
    return noFactoryMode(f) && p && !p.deleted && !p.v38Blocked && !p.redShaded && p.v40ShowSlides !== false ? p : null;
  }
  function validPrice(p) {
    return p && ['number','string'].includes(typeof p.price) && String(p.price).trim() !== '' && Number.isFinite(Number(p.price)) && Number(p.price) >= 0 && Number(p.price) <= 250000;
  }
  function verifiedPrice(p) {
    return validPrice(p) && (p.v39ManualPrice === true || p.v52ManualPrice === true) && !p.pricePendingRate && !p.v59PriceUncertain;
  }
  function restoredCandidate(p) {
    return p && !isLimited(p) && (p.deleted || p.redShaded || p.v38Blocked || p.v38OriginalDecision === 'excluded' || p.vxOriginalScreenshotExcluded || p.vxRecoveredPresentation);
  }
  function recoveryIssue(p) {
    if (!p || !restoredCandidate(p)) return 'This product does not need recovery.';
    if (!validPrice(p)) return 'Enter a valid selling price in this product row.';
    if (!verifiedPrice(p)) return 'Confirm the selling price first.';
    if (!String(p.name || '').trim() || p.v58NameNeedsReview || p.v52NameUncertain) return 'Correct and confirm the product name first.';
    if (!v38EligibleForDeal(p)) return 'Confirm this product is eligible for the current deal type.';
    return '';
  }
  function commit(message = '') {
    if (message) v38Notice = message;
    v34Dirty = true;
    if (typeof v40SyncDeck === 'function') v40SyncDeck();
    if (typeof v38RenderMenu === 'function') v38RenderMenu();
    if (typeof v38RenderManager === 'function') v38RenderManager();
    if (typeof v49ScheduleSave === 'function') v49ScheduleSave();
    if (typeof v46ScheduleVisibleSlides === 'function') v46ScheduleVisibleSlides();
  }
  const restoreKeys = ['deleted','redShaded','v38Blocked','decision','v38OriginalDecision','vxOriginalScreenshotExcluded','v59NeedsReview','v59StatusUncertain','v59ManagerConfirmed','v40ShowSlides','vxRecoveredPresentation'];
  function takeRestore(p) {
    return {product:p, form:form(), scope:identity(), flags:Object.fromEntries(restoreKeys.map(key => [key,{present:own(p,key),value:copy(p[key])}])),
      packages:copy(v38Packages), slides:products().map(row => [row,own(row,'v40ShowSlides'),row.v40ShowSlides]),
      optional:products().map(row => [row,own(row,'vxOptionalPackages'),copy(row.vxOptionalPackages)])};
  }
  function restorationSignature() { return JSON.stringify([v38Packages,products().map(p => [p.id,p.deleted,p.v38Blocked,p.redShaded,p.v40ShowSlides,p.vxOptionalPackages])]); }
  function verifyPrice(id) {
    const p = v38Find(id); if (!validPrice(p) || !restoredCandidate(p)) return false;
    v38SetProduct(p.id,'price',String(p.price));
    // Reusing the native setter records a deliberate check even when the
    // verified amount is identical to the screenshot value.
    return verifiedPrice(p);
  }
  function restore(id,target = 'premium') {
    const p = v38Find(id), issue = recoveryIssue(p);
    if (issue) return {ok:false,error:issue};
    if (!['premium','all'].includes(target)) return {ok:false,error:'Choose Premium or All packages.'};
    const before = takeRestore(p), isVsc = globalThis.VXVSCPackages?.isVSC?.(p) || v38Group(p) === 'vsc';
    busy = true;
    try {
      if (p.deleted || p.redShaded || p.v38Blocked) {
        if (!globalThis.VXRestoreExcludedProduct?.restore?.(p.id,'')) return {ok:false,error:'The product changed. Review it before restoring.'};
      }
      if (p.v38OriginalDecision === 'excluded') p.vxOriginalScreenshotExcluded = true;
      p.deleted = false; p.redShaded = false; p.v38Blocked = false; p.v38OriginalDecision = 'review'; p.decision = 'review';
      // This explicit recovery resolves the former exclusion status only after
      // the existing name and selling-price checks have passed.
      p.v59StatusUncertain = false; p.v59NeedsReview = false; p.v59ManagerConfirmed = true;
      p.vxRecoveredPresentation = true;
      const tiers = isVsc || target === 'all' ? V38_TIERS : ['premium'];
      for (const tier of tiers) v38AddToTier(p.id,tier);
      if (typeof vxControlsSetSlides === 'function') vxControlsSetSlides(p,true); else p.v40ShowSlides = true;
      v38Fingerprint = v38ProductFingerprint();
      before.after = restorationSignature(); lastRestore = before;
    } finally { busy = false; }
    commit(String(p.name) + ' restored to ' + (isVsc || target === 'all' ? 'all packages' : 'Premium') + ' and the presentation.');
    return {ok:true};
  }
  function canUndo() {
    return !!lastRestore && lastRestore.form === form() && v38Find(lastRestore.product.id) === lastRestore.product &&
      scopeMatches(lastRestore.scope) && lastRestore.after === restorationSignature();
  }
  function undoRestore() {
    if (!canUndo()) return false;
    const saved = lastRestore; lastRestore = null;
    for (const [key,entry] of Object.entries(saved.flags)) { if (entry.present) saved.product[key] = copy(entry.value); else delete saved.product[key]; }
    v38Packages = copy(saved.packages);
    for (const [p,present,value] of saved.slides) if (v38Find(p.id) === p) { if (present) p.v40ShowSlides = value; else delete p.v40ShowSlides; }
    for (const [p,present,value] of saved.optional) if (v38Find(p.id) === p) { if (present) p.vxOptionalPackages = copy(value); else delete p.vxOptionalPackages; }
    v38ApplyActive(); v38Fingerprint = v38ProductFingerprint(); commit('Product recovery undone. The verified selling price is retained.'); return true;
  }
  function confirmLimited(confirmed) {
    if (typeof confirmed !== 'boolean') return {ok:false,error:'Choose whether the agreement is confirmed.'};
    let p = limitedProduct();
    if (!confirmed) {
      if (p) { p.vxLimitedPowertrain.confirmed = false; p.v40ShowSlides = false; }
      commit('Limited powertrain presentation turned off.'); return {ok:true};
    }
    if (!noFactoryMode()) return {ok:false,error:form().ownershipstatus === 'CPO' ? 'Keep the confirmed CPO coverage in its existing presentation.' : 'Confirm the used vehicle has no remaining factory coverage first.'};
    if (!identified()) return {ok:false,error:'Identify the vehicle before confirming its program eligibility.'};
    const matches = products().filter(isLimited);
    if (!p && matches.length > 1) return {ok:false,error:'More than one JM&A limited warranty is present. Keep the correct agreement and remove the duplicate first.'};
    p = p || matches[0];
    if (p && (p.v58NameNeedsReview || p.v52NameUncertain)) return {ok:false,error:'Confirm the JM&A product name before presenting it.'};
    if (!p) {
      let serial = 1, id = 'vx-jma-limited-1'; while (v38Find(id)) id = 'vx-jma-limited-' + (++serial);
      p = {id,name:'JMA Limited Warranty',category:'vsc',source:'Manager added',price:0,monthly:null,decision:'review',v38OriginalDecision:'review',
        v45TermMonths:1,v45TermMiles:1000,vxLimitedDefaultsApplied:true,vxUnlimitedMiles:false,vxCoverageDeductible:'',v39ManualPrice:true,v52ManualPrice:true,
        v49Description:limitedBenefit,vxRecoveryCreatedLimited:true};
      products().push(p);
    }
    globalThis.VXCoverageTerms?.initialize?.(p);
    if (!validPrice(p)) return {ok:false,error:'Verify the existing limited-warranty selling price before confirming the agreement.'};
    // Keep source pricing and explicitly entered contract terms. The requested
    // dealer-program defaults fill only terms that were never entered.
    if (p.v45TermMonths === undefined) p.v45TermMonths = 1;
    if (p.v45TermMiles === undefined) p.v45TermMiles = 1000;
    if (!(Number(p.v45TermMonths) > 0) || !(Number(p.v45TermMiles) > 0) || p.vxUnlimitedMiles)
      return {ok:false,error:'Enter the confirmed limited-warranty months and finite mileage in its product row.'};
    p.vxLimitedPowertrain = {version:1,confirmed:true,scope:identity(),kind:'POWERTRAIN',timeBasis:'DELIVERY',mileBasis:'ADDITIONAL'};
    if (p.v38OriginalDecision === 'excluded') { p.vxOriginalScreenshotExcluded = true; p.v38OriginalDecision = 'review'; }
    p.v38Blocked = false; p.deleted = false; p.redShaded = false; p.v40ShowSlides = true;
    p.v59NeedsReview = false; p.v59StatusUncertain = false; p.v59ManagerConfirmed = true;
    // A confirmed included limited warranty remains separate from the optional
    // service-contract choices. Existing source charges are never overwritten.
    p.vxOptionalPackages = [];
    for (const tier of V38_TIERS) v38Packages[tier] = (v38Packages[tier] || []).filter(id => String(id) !== String(p.id));
    globalThis.VXVSCPackages?.preserveChoices?.();
    v38Fingerprint = v38ProductFingerprint();
    commit('Confirmed JM&A limited powertrain added to the presentation; optional VSC packages are unchanged.');
    return {ok:true,product:p};
  }
  function nativeFactory(value) {
    if (!['AUTO','YES','NO'].includes(value)) return;
    form().factoryremaining = value;
    const input = document.getElementById('fld_factoryremaining'); if (input) input.value = value;
    globalThis.VXDealSession?.mark?.('factoryremaining',value);
    if (typeof updateOEMPreview === 'function') updateOEMPreview();
    commit();
  }
  const css = `
    #vxCoverageRecovery{margin:5px 0 10px;padding:9px 10px;background:#202e40;border:1px solid #50677f;border-radius:7px;color:#eef5fc;font:12px/1.4 inherit}
    #vxCoverageRecovery h3{margin:0 0 6px;font-size:12px;color:inherit}
    .vx-recovery-item{display:flex;align-items:center;flex-wrap:wrap;gap:5px 8px;padding:5px 0}
    .vx-recovery-item+.vx-recovery-item{border-top:1px solid #40556b}
    .vx-recovery-item>span{flex:1 1 175px;font-size:11px}.vx-recovery-item button{min-height:30px;padding:4px 8px;font-size:11px}
    .vx-recovery-item select{max-width:130px;font-size:11px}.vx-recovery-note{display:block;flex:1 1 100%;color:#c6d5e4;font-size:10px}
    #vxLimitedPowertrain{margin:5px 0 10px;padding:9px 10px;background:#202e40;border:1px solid #50677f;border-radius:7px;color:#eef5fc}
    #vxLimitedPowertrain h3{margin:0 0 6px;color:inherit;font-size:12px}.vx-limited-settings{display:flex;align-items:center;flex-wrap:wrap;gap:7px 12px}
    #vxLimitedPowertrain label{display:flex;align-items:center;gap:7px;color:inherit;font-size:11px}
    #vxLimitedPowertrain input[type=checkbox]{width:17px;height:17px;margin:0;accent-color:#54c6aa}
    #vxLimitedPowertrain select{max-width:245px;font-size:11px;min-height:30px}
    #vxLimitedPowertrain p{margin:6px 0 0;font-size:10px;line-height:1.4;color:#c6d5e4}
    body.vx-private #v38ManagerProducts .vx-confirmed-limited-row .vx-vsc-type{display:none!important}
    body.vx-private #v38ManagerProducts .vx-limited-kind{display:flex;flex-direction:column;gap:4px;min-width:150px;font-size:10px;color:#c7d8e8}
    body.vx-private #v38ManagerProducts .vx-limited-kind strong{font-size:12px;color:#a9e1d2}
  `;
  function decorateLimitedRows(doc,grid) {
    for(const row of grid.querySelectorAll('.p-row')){
      const p=v38Find(row.querySelector('[data-v38-edit="name"]')?.dataset.v38Id);
      const limited=isProgramLimited(p);row.classList.toggle('vx-confirmed-limited-row',limited);
      if(!limited){row.querySelector('.vx-limited-kind')?.remove();continue;}
      const fields=row.querySelector('.v59-vsc-fields')||row;
      let kind=fields.querySelector('.vx-limited-kind');
      if(!kind){kind=doc.createElement('div');kind.className='vx-limited-kind';const caption=doc.createElement('span'),value=doc.createElement('strong');caption.textContent='Coverage type';value.textContent='Limited powertrain';kind.append(caption,value);fields.append(kind);}
      // The old generic VSC selector controls the separate paid contract. Never
      // expose it as the limited warranty's coverage type or change that field.
      const generic=row.querySelector('.vx-vsc-type');if(generic)generic.hidden=true;
      for(const tier of [...V38_TIERS,'spp']){const input=row.querySelector('[data-v38-edit="'+tier+'"]');if(input){input.checked=false;input.disabled=true;input.title='Included limited warranty · separate from optional VSC packages';}}
      const shown=presentedLimited()===p,slide=row.querySelector('[data-v40-slide]');
      if(slide){slide.checked=shown;slide.disabled=!(p.vxLimitedPowertrain.confirmed&&scopeMatches(p.vxLimitedPowertrain.scope)&&noFactoryMode()&&!p.deleted&&!p.v38Blocked&&!p.redShaded);slide.title='Show confirmed limited powertrain in its dedicated presentation';}
      const status=row.querySelector('.vx-customer-omitted');if(status)status.textContent=shown?'Included limited powertrain · on presentation':'Included limited powertrain · presentation off';
    }
  }
  function mount() {
    if (busy) return;
    const doc = managerDoc(), grid = doc?.getElementById('v38ManagerProducts'); if (!grid) return;
    if (!doc.getElementById('vxCoverageRecoveryStyle')) { const style = doc.createElement('style'); style.id='vxCoverageRecoveryStyle';style.textContent=css;doc.head.append(style); }
    decorateLimitedRows(doc,grid);
    const old = records.get(doc), scope = JSON.stringify(identity());
    const record = old?.form === form() && old.scope === scope ? old : {form:form(),scope,message:''}; records.set(doc,record);
    const candidates = products().filter(p => restoredCandidate(p) && (p.deleted || p.v38Blocked || p.redShaded || !V38_TIERS.some(t => v38Packages[t]?.includes(p.id)) || p.v40ShowSlides !== true));
    let recovery = doc.getElementById('vxCoverageRecovery');
    if (!candidates.length && !canUndo()) recovery?.remove();
    else {
      if (!recovery) { recovery=doc.createElement('section');recovery.id='vxCoverageRecovery';grid.before(recovery); }
      const signature = JSON.stringify([scope,candidates.map(p => [p.id,p.name,p.price,p.deleted,p.v38Blocked,p.redShaded,verifiedPrice(p),recoveryIssue(p)]),canUndo()]);
      if (recovery._vxSignature !== signature || recovery._vxForm !== form() || recovery._vxProducts?.some((p,i) => p !== candidates[i])) {
        recovery._vxSignature=signature;recovery._vxForm=form();recovery._vxProducts=candidates;recovery.replaceChildren();
        const heading=doc.createElement('h3');heading.textContent='Restore a verified product';recovery.append(heading);
        for (const p of candidates) {
          const row=doc.createElement('div');row.className='vx-recovery-item';row.dataset.vxRecoveryId=String(p.id);
          const label=doc.createElement('span');label.textContent=p.name+' · '+(validPrice(p)?money(p.price):'Enter selling price');row.append(label);
          if (validPrice(p) && !verifiedPrice(p)) { const check=doc.createElement('button');check.type='button';check.dataset.vxVerifyRecoveryPrice=String(p.id);check.textContent='Confirm '+money(p.price)+' price';check.onclick=()=>{if(v38Find(p.id)===p&&record.form===form()&&record.scope===JSON.stringify(identity())){verifyPrice(p.id);mount();}};row.append(check); }
          const target=doc.createElement('select');target.dataset.vxRecoveryTarget=String(p.id);target.setAttribute('aria-label','Packages for '+p.name);
          for (const [value,text] of [['premium','Premium'],['all','All packages']]) { const option=doc.createElement('option');option.value=value;option.textContent=text;target.append(option); }
          if (v38Group(p)==='vsc') {target.value='all';target.disabled=true;} row.append(target);
          const action=doc.createElement('button');action.type='button';action.dataset.vxRecoverProduct=String(p.id);action.textContent='Restore to menu + presentation';action.disabled=!!recoveryIssue(p);action.title=recoveryIssue(p)||'Use this verified price and show the product';
          action.onclick=()=>{if(v38Find(p.id)!==p||record.form!==form()||record.scope!==JSON.stringify(identity()))return;const result=restore(p.id,target.value||'premium');if(!result.ok){record.message=result.error;mount();}};row.append(action);
          if (recoveryIssue(p)) {const note=doc.createElement('small');note.className='vx-recovery-note';note.textContent=recoveryIssue(p);row.append(note);}recovery.append(row);
        }
        if(canUndo()){const undo=doc.createElement('button');undo.type='button';undo.dataset.vxUndoRecovery='1';undo.textContent='Undo last restore';undo.onclick=undoRestore;recovery.append(undo);}
      }
    }
    let panel=doc.getElementById('vxLimitedPowertrain');
    if(form().vehiclecondition!=='USED'){panel?.remove();return;}
    if(!panel){
      panel=doc.createElement('section');panel.id='vxLimitedPowertrain';
      panel.innerHTML='<h3>Used-vehicle coverage</h3><div class="vx-limited-settings"><label>Manufacturer coverage<select data-vx-limited-factory><option value="AUTO">Use verified OEM calculation</option><option value="YES">Confirmed coverage remains</option><option value="NO">Confirmed no factory coverage</option></select></label><label><input type="checkbox" data-vx-confirm-limited>JM&A limited powertrain · eligibility and agreement confirmed</label></div><p data-vx-limited-status role="status" aria-live="polite"></p>';
      grid.before(panel);
      const currentPanel=()=>panel.isConnected&&panel._vxForm===form()&&panel._vxScope===JSON.stringify(identity());
      panel.querySelector('[data-vx-limited-factory]').addEventListener('change',e=>{if(currentPanel())nativeFactory(e.target.value)});
      panel.querySelector('[data-vx-confirm-limited]').addEventListener('change',e=>{if(!currentPanel())return;const result=confirmLimited(e.target.checked);const current=records.get(doc);if(current)current.message=result.error||'';mount();});
    }
    panel._vxForm=form();panel._vxScope=scope;
    const factory=panel.querySelector('[data-vx-limited-factory]');if(doc.activeElement!==factory)factory.value=['AUTO','YES','NO'].includes(form().factoryremaining)?form().factoryremaining:'AUTO';
    const check=panel.querySelector('[data-vx-confirm-limited]'),p=presentedLimited();check.checked=!!p;check.disabled=!noFactoryMode()||!identified();
    const coverage=p&&globalThis.VXCoverageTerms?.offer?.(p);
    panel.querySelector('[data-vx-limited-status]').textContent=record.message||(form().ownershipstatus==='CPO'?'CPO coverage stays in its existing presentation.':p?'Confirmed: JM&A Limited Powertrain · '+num(coverage.months)+' month'+(coverage.months===1?'':'s')+' / '+num(coverage.miles)+' miles from delivery. Basic and High-tech are labeled AS-IS; warranty disclosures must match the agreement.':noFactoryMode()?'Dealer-program default: 1 month / 1,000 miles from delivery, whichever comes first. Confirm this vehicle’s eligibility and actual agreement to present it.':'Select confirmed no factory coverage when supported by the vehicle record.');
  }
  function coverageMarkup(f,c,meta,now = new Date()) {
    const p=presentedLimited(f);if(!p||meta?.view==='cpo')return '';
    const coverage=globalThis.VXCoverageTerms.offer(p),months=Number(coverage.months),miles=Number(coverage.miles);
    if(!(months>0&&miles>0))return '';
    const offer=globalThis.VXCoverageTerms?.getPresentedOffer?.(),vsc=offer&&globalThis.VXCoverageTerms.offer(offer);
    const revealed=!!c?.vsc&&meta?.view==='package'&&Number(meta.slot??-1)>=0&&(Number(meta.slot)>0||Number(meta.stage)>=2);
    const number=value=>value!==null&&value!==undefined&&String(value).trim()!==''&&Number.isFinite(Number(value))?Number(value):null;
    let vscMonths=null,vscMiles=null;
    if(revealed&&vsc){
      if(f.planbasis==='TODAY')vscMonths=number(vsc.months);
      else if(f.planbasis==='ORIGINAL'&&/^\d{4}-\d\d-\d\d$/.test(String(f.inservice||''))){const date=new Date(f.inservice+'T00:00:00Z');if(Number.isFinite(+date)&&+date<=+now)vscMonths=Math.max(0,Number(vsc.months)-Math.max(0,(+now-+date)/86400000)*12/365.2425);}
      if(vsc.unlimited)vscMiles=Infinity;
      else if(f.milebasis==='ADDITIONAL')vscMiles=number(vsc.miles);
      else if(f.milebasis==='TOTAL'&&number(f.odometer)!==null)vscMiles=Math.max(0,Number(vsc.miles)-Number(f.odometer));
    }
    const full=typeof vxContractLabels==='function'?vxContractLabels(vsc||{},f):{};
    const timeMax=Math.max(months,vscMonths||0),mileMax=Math.max(miles,Number.isFinite(vscMiles)?vscMiles||0:miles)* (vscMiles===Infinity?1.25:1);
    const rect=(x,y,w,h,fill,stroke='none')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="12" fill="'+fill+'" stroke="'+stroke+'"/>';
    const text=(value,x,y,size,fill='#112943',weight=600,extra='')=>'<text x="'+x+'" y="'+y+'" font-family="Arial,Helvetica,sans-serif" font-size="'+size+'" font-weight="'+weight+'" fill="'+fill+'" '+extra+'>'+esc(value)+'</text>';
    const lane=(y,value,max,color)=>'<line x1="970" y1="'+y+'" x2="1530" y2="'+y+'" stroke="#e4eaf0" stroke-width="7" stroke-linecap="round"/><line x1="970" y1="'+y+'" x2="'+(970+560*Math.min(1,value===Infinity?1:value/max))+'" y2="'+y+'" stroke="'+color+'" stroke-width="7" stroke-linecap="round"/>';
    let out='<g data-vx-limited-powertrain="confirmed">'+rect(58,135,836,112,'#fff')+rect(960,135,580,310,'#fff');
    for(const [x,label]of [[64,'BASIC / BUMPER-TO-BUMPER'],[632,'HIGH-TECH / AUDIO']])out+=rect(x,140,268,103,'#15191e')+text(label,x+16,164,12,'#fff',700)+text('AS-IS',x+16,209,39,'#f4545f',850)+text('Outside limited powertrain coverage',x+16,232,11,'#d7dee7',500);
    out+=rect(348,140,268,103,'#eaf6f0','#b2d8c7')+text('JM&A LIMITED POWERTRAIN',364,165,14,'#10694f',800)+text(num(months)+(months===1?' month':' months'),364,204,29,'#112943',800)+text(num(miles)+' miles',364,230,18,'#10694f',700);
    out+=text('POWERTRAIN COVERAGE',970,153,16)+text('JM&A limited warranty',970,176,12,'#987114',700)+(revealed?text('Optional VSC',1350,176,12,'#08796d',700):'');
    out+=text('TIME · FROM DELIVERY',970,204,12,'#64748b',700)+text(num(months)+(months===1?' month':' months'),1530,204,15,'#987114',700,'text-anchor="end"')+lane(218,months,timeMax,'#bd931e');
    if(revealed)out+=text(full.term?'VSC '+full.term+' · '+full.timeBasis:'Confirm VSC term',1530,242,12,'#08796d',700,'text-anchor="end"')+(vscMonths>0?lane(255,vscMonths,timeMax,'#08796d'):'');
    out+=text('MILES · FROM DELIVERY',970,288,12,'#64748b',700)+text(num(miles)+' miles',1530,288,15,'#987114',700,'text-anchor="end"')+lane(302,miles,mileMax,'#bd931e');
    if(revealed)out+=text(full.mileage?'VSC '+full.mileage+' · '+full.mileBasis:'Confirm VSC mileage',1530,326,12,'#08796d',700,'text-anchor="end"')+(vscMiles>0?lane(339,vscMiles,mileMax,'#08796d'):'');
    out+=text('Whichever limit comes first. Terms follow each agreement.',970,375,12,'#64748b',500)+text('JM&A coverage is separate from factory warranty and VSC.',970,395,12,'#64748b',500)+text('Optional packages depend on verified product eligibility.',970,415,12,'#64748b',500)+'</g>';
    if(!['package','defects','cpo'].includes(meta?.view)){
      out+='<g data-vx-limited-introduction="confirmed">'+text('Your JM&A limited powertrain warranty',64,307,29,'#112943',750)+
        rect(64,335,824,162,'#eef7f2','#bddbcf')+text(num(months)+(months===1?' month':' months')+' / '+num(miles)+' additional miles from delivery',84,376,25,'#10694f',750)+
        text('Whichever comes first. Covered powertrain repairs follow your agreement.',84,415,18,'#294e42',500)+
        text('See your agreement for covered components, limits and exclusions.',84,454,17,'#526a61',500)+
        text('Compare available Premium / Preferred / Value options.',64,553,23,'#112943',700)+
        text('Only products confirmed eligible for this vehicle are offered.',64,591,18,'#64748b',500)+'</g>';
    }
    return out;
  }

  if(typeof v49DefaultBenefit==='function'){
    const previous=v49DefaultBenefit;v49DefaultBenefit=function(p){return isProgramLimited(p)?limitedBenefit:previous.apply(this,arguments);};
  }
  if(typeof v38AddToTier==='function'){
    const previous=v38AddToTier;v38AddToTier=function(id,...args){if(isProgramLimited(v38Find(id))){v38Notice='The included limited warranty is separate from optional VSC packages.';return;}return previous.call(this,id,...args);};
  }

  if(typeof v40OrderedSlideRows==='function'){
    const previous=v40OrderedSlideRows;
    v40OrderedSlideRows=function(...args){const rows=previous.apply(this,args),seen=new Set(rows.map(p=>String(p.id)));for(const p of products()){
      const eligibleLimited=p===presentedLimited();
      const recovered=p.vxRecoveredPresentation&&p.v40ShowSlides===true&&!p.deleted&&!p.v38Blocked&&!p.redShaded&&verifiedPrice(p)&&!v38Ineligible(p)&&v38EligibleForDeal(p);
      if((eligibleLimited||recovered)&&!seen.has(String(p.id))){rows.push(p);seen.add(String(p.id));}
    }return rows;};
  }
  if(typeof v54CustomRow==='function'){
    const previous=v54CustomRow;v54CustomRow=function(p){const row=previous.apply(this,arguments);if(p===presentedLimited()){const coverage=globalThis.VXCoverageTerms.offer(p);return {...row,title:'JM&A Limited Powertrain',description:typeof v49Benefit==='function'?v49Benefit(p):p.v49Description??limitedBenefit,term:num(coverage.months)+(coverage.months===1?' month':' months')+' · '+num(coverage.miles)+' miles from delivery'};}return row;};
  }
  if(typeof v32OverviewMarkup==='function'){
    const previous=v32OverviewMarkup;v32OverviewMarkup=function(meta,f,c,...args){let markup=previous.call(this,meta,f,c,...args);const overlay=coverageMarkup(f,c,meta,args[0]||new Date());
      if(!overlay||typeof markup!=='string')return markup;
      if(!['package','defects','cpo'].includes(meta?.view)){
        // Remove the original factory-status introduction, including its text
        // from the accessible DOM. The confirmed limited-warranty copy replaces
        // it in the same left-column space; the camera area is unchanged.
        markup=markup.replace(/<text\b([^>]*)>[\s\S]*?<\/text>/g,(node,attributes)=>{
          const x=Number(/\bx="([\d.]+)"/.exec(attributes)?.[1]),y=Number(/\by="([\d.]+)"/.exec(attributes)?.[1]);
          return x===64&&y>=280&&y<760?'':node;
        });
      }
      return markup.replace('</svg>',overlay+'</svg>');};
  }
  if(typeof v38RenderManager==='function'){
    const previous=v38RenderManager;v38RenderManager=function(...args){const result=previous.apply(this,args);mount();return result;};
  }
  if(typeof v38SetProduct==='function'){
    const previous=v38SetProduct;v38SetProduct=function(...args){if(isProgramLimited(v38Find(args[0]))&&(V38_TIERS.includes(args[1])||args[1]==='spp')&&args[2]){v38Notice='The included limited warranty is separate from optional VSC packages.';return;}const result=previous.apply(this,args);if(args[1]==='price'||args[1]==='name')mount();return result;};
  }
  if(typeof v59Reconcile==='function'){
    const previous=v59Reconcile;v59Reconcile=function(prior,facts,fields,incoming,...args){const result=previous.call(this,prior,facts,fields,incoming,...args);if(result?.same)for(const[oldId,newId]of result.remap||[]){const old=prior.products.find(p=>String(p.id)===String(oldId)),p=incoming.find(p=>String(p.id)===String(newId));if(!old||!p)continue;if(old.vxLimitedPowertrain&&isLimited(p))p.vxLimitedPowertrain=copy(old.vxLimitedPowertrain);if(old.vxRecoveredPresentation&&!p.redShaded&&!p.v38Blocked&&p.v38OriginalDecision!=='excluded')p.vxRecoveredPresentation=true;}return result;};
  }
  globalThis.VXCoverageRecovery=Object.freeze({version:'1.1',identity,scopeMatches,noFactoryMode,limitedProduct,presentedLimited,validPrice,verifiedPrice,recoveryIssue,verifyPrice,restore,canUndo,undoRestore,confirmLimited,coverageMarkup,decorateLimitedRows,mount});
  mount();
})();
