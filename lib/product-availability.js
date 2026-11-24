/* Product selection is independent of OCR confidence and deal completeness.
 * Native import, pricing, tax, coverage and saved-deal data remain authoritative.
 * A selectable offer is not a claim of agreement eligibility or a verified quote. */
(function vinoryxProductAvailability() {
  'use strict';
  if (globalThis.VXProductAvailability || typeof v34Deal === 'undefined') return;
  const tiers = ['premium','preferred','value'];
  const catalog = [
    ['vsc','Vehicle Service Contract / ESC','vsc'],
    ['combo','ResistAll Combo','combo'],['resistall','ResistAll Interior & Exterior','combo'],
    ['dent','Dent & Ding','dent'],['key','Key & Remote','key'],['tire','Tire & Wheel','tire'],
    ['gap','GAP','gap'],['maintenance','Maintenance','maintenance'],['limited','Limited Warranty','other'],
  ];
  let normalizing = false;
  const rows = () => v34Deal.products || (v34Deal.products=[]);
  const priceKnown = p => p && ['number','string'].includes(typeof p.price) && String(p.price).trim() !== '' && Number.isFinite(Number(p.price)) && Number(p.price)>=0;
  const nameKey = value => String(value||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  const nativeVariant = globalThis.v59AppearanceVariant;
  function appearanceVariant(name) {
    const value = nativeVariant?.(name);
    if (value) return value;
    const label = nameKey(name);
    if (/\bcombo\b|\bwindshield\b|\bglass\b/.test(label)) return 'COMBO';
    return /\bresist\s*all\b/.test(label) ? 'INTERIOR_EXTERIOR' : null;
  }
  if (nativeVariant) globalThis.v59AppearanceVariant = appearanceVariant;

  function identity(p) {
    if (!p) return '';
    const name = nameKey(p.name);
    if (globalThis.VXProtectionDefaults?.isOneCare?.(p)) return 'onecare';
    if (p.vxProductIdentity && !['other','combo','resistall'].includes(p.vxProductIdentity)) return p.vxProductIdentity;
    if (appearanceVariant(p.name) === 'INTERIOR_EXTERIOR') return 'resistall';
    if (globalThis.VXCoverageTerms?.isLimited?.(p) || /\blimited\s+(?:powertrain\s+)?warranty\b/.test(name)) return 'limited';
    if (/\b(?:vsc|esc|service contract|service agreement|extended service|extended warranty|mechanical breakdown|premium wrap)\b/.test(name)) return 'vsc';
    if (/resist\s*all|\bcombo\b|appearance protection|paint and fabric/.test(name)) return 'combo';
    if (/tire.*wheel|tyre.*wheel|road hazard/.test(name)) return 'tire';
    if (/dent\s*(?:and)?\s*ding|dentzone|dent zone|paintless dent/.test(name)) return 'dent';
    if (/keyfetch|key fetch|key.*remote|key protection|key replacement/.test(name)) return 'key';
    if (/\b(?:maintenance|prepaid maintenance|ppm|1care|accelecare)\b/.test(name)) return 'maintenance';
    if (/\bgap\b|guaranteed asset protection/.test(name)) return 'gap';
    const group = p.v38GroupOverride;
    if (group && group !== 'auto' && group !== 'unique') return group === 'appearance' ? 'combo' : group;
    return ['vsc','combo','tire','dent','key','maintenance','gap'].includes(p.category) ? p.category : 'other';
  }
  function replaceId(oldId, nextId) {
    for (const tier of tiers) v38Packages[tier] = [...new Set((v38Packages[tier]||[]).map(id => String(id)===String(oldId)?nextId:id))];
    const order = v34Deal.facts?.vxProductOrder;
    if (Array.isArray(order)) v34Deal.facts.vxProductOrder = [...new Set(order.map(id=>String(id)===String(oldId)?nextId:id))];
  }
  function mergeAlias(target, incoming) {
    const stableId = target.id, choices = target.vxSelectionChoices, touched=target.vxCatalogTouched;
    const explicitSlides = target.v40ShowSlides;
    const oldAliases = target.vxProductAliases || [];
    const untouched = target.vxCatalogPlaceholder === true && !touched;
    // OCR cannot replace a manager-confirmed selling price.
    const manualPrice = (target.v52ManualPrice || target.v39ManualPrice) && priceKnown(target);
    const savedPrice = target.price;
    Object.assign(target, incoming);
    target.id=stableId;
    target.vxProductAliases=[...new Set([...oldAliases,incoming.id,incoming.name].filter(Boolean).map(String))];
    if (choices) target.vxSelectionChoices=choices;
    if (!untouched && typeof explicitSlides==='boolean') target.v40ShowSlides=explicitSlides;
    if (manualPrice) { target.price=savedPrice; target.v52ManualPrice=true; }
    target.vxCatalogPlaceholder=false; target.vxCatalogTouched=!!touched;
    replaceId(incoming.id,stableId);
  }
  function preserveCareChoices(p) {
    const offer=p.vxOneCareOffer;
    if(offer?.version!==1 || !tiers.some(tier=>typeof p.vxSelectionChoices?.[tier]==='boolean'))return;
    const saved=Array.isArray(offer.tiers)?offer.tiers:[];
    offer.tiers=tiers.filter(tier=>typeof p.vxSelectionChoices[tier]==='boolean'?p.vxSelectionChoices[tier]:saved.includes(tier));
    offer.touched=true;
    p.vxOptionalPackages=[...offer.tiers];
  }
  function ensure() {
    if (normalizing) return;
    normalizing=true;
    try {
      const list=rows();
      for(const p of list) { const kind=identity(p);preserveCareChoices(p);p.vxProductIdentity=kind;if(kind!=='other'&&kind!=='limited'&&kind!=='onecare')p.category=kind==='resistall'?'combo':kind; }
      for(const [kind,name,category] of catalog) {
        const matches=list.filter(p=>identity(p)===kind);
        // A default 1Care offer already supplies the Maintenance option. An
        // actual OEM maintenance row has its own price and must stay distinct.
        if (kind === 'maintenance' && matches.length === 0 && list.some(p => identity(p) === 'onecare')) continue;
        let canonical=matches.find(p=>p.vxCatalogPlaceholder || String(p.id).startsWith('vx-catalog-')) || matches[0];
        if(!canonical) {
          canonical={id:'vx-catalog-'+kind,name,category,price:kind==='vsc'?0:null,monthly:null,decision:'review',v38OriginalDecision:'review',source:'Available product catalog',vxProductIdentity:kind,vxCatalogPlaceholder:true,vxCatalogTouched:false,v40ShowSlides:kind==='vsc'};
          if(kind==='limited')canonical.v49Description='Coverage and limits follow the selected limited warranty agreement.';
          list.push(canonical);
        }
        // Only aliases of the canonical VSC and untouched catalog placeholders
        // are merged. Distinct actual products retain their own identities.
        for(const other of matches) {
          if(other===canonical || !(kind==='vsc'||canonical.vxCatalogPlaceholder))continue;
          mergeAlias(canonical,other);list.splice(list.indexOf(other),1);
        }
        if(kind==='vsc') {
          if(!v34Deal.facts)v34Deal.facts={};
          if(!v34Deal.facts.vxUniversalVscInitialized && !globalThis.VXVSCPackages?.initialized?.()) {
            for(const tier of tiers) if(!(v38Packages[tier]||[]).some(id=>String(id)===String(canonical.id)))(v38Packages[tier]||(v38Packages[tier]=[])).unshift(canonical.id);
            globalThis.VXVSCPackages?.preserveChoices?.();
          }
          v34Deal.facts.vxUniversalVscInitialized=true;
          const index=list.indexOf(canonical);if(index>0){list.splice(index,1);list.unshift(canonical);}
        }
      }
    } finally { normalizing=false; }
  }
  const previousIneligible=globalThis.v38Ineligible;
  globalThis.v38Ineligible=function(p) { return !p || !!p.deleted; };
  // The owner requires GAP to stay out of cash proposals. Other agreement
  // applicability follows the native eligibility and explicit review choices.
  const nativeEligible = globalThis.v38EligibleForDeal;
  globalThis.v38EligibleForDeal = function (p) {
    if (!p || identity(p)==='gap' && String(state.form?.dealtype||'').toUpperCase()==='CASH') return false;
    if (!nativeEligible || nativeEligible.call(this, p)) return true;
    return Object.values(p.vxSelectionChoices || {}).includes(true);
  };
  const previousGroup=globalThis.v38Group;
  if(typeof previousGroup==='function')globalThis.v38Group=function(p){const kind=identity(p);if(kind==='limited'&&!globalThis.VXCoverageTerms?.isLimited?.(p))return 'unique:limited:'+String(p?.id);if(kind==='other'&&!p?.v38GroupOverride)return 'unique:'+String(p?.id);return previousGroup.apply(this,arguments);};
  const overlap = p => {
    const kind=identity(p);
    if(kind==='limited')return 'limited:'+String(p?.id);
    return kind==='onecare'?'maintenance':globalThis.v38Group(p);
  };
  function applySelection(p,tier,include) {
    if(!p||!tiers.includes(tier)||include&&identity(p)==='gap'&&String(state.form?.dealtype||'').toUpperCase()==='CASH')return false;
    p.vxSelectionChoices={...(p.vxSelectionChoices||{}),[tier]:!!include};
    p.vxCatalogTouched=true;
    if(include) {
      if(p.redShaded||p.v38Blocked||p.v38OriginalDecision==='excluded')p.vxSourceExcluded=true;
      p.deleted=false;p.redShaded=false;p.v38Blocked=false;
      const group=overlap(p);
      for (const id of v38Packages[tier] || []) {
        const displaced = v38Find(id);
        if (displaced && displaced !== p && overlap(displaced) === group) {
          displaced.vxSelectionChoices = {...displaced.vxSelectionChoices, [tier]:false};
        }
      }
      v38Packages[tier]=(v38Packages[tier]||[]).filter(id=>String(id)===String(p.id)||overlap(v38Find(id)||{})!==group);
      if(!(v38Packages[tier]||[]).some(id=>String(id)===String(p.id)))v38Packages[tier].push(p.id);
      if(p.v40ShowSlides===undefined || p.vxCatalogPlaceholder && p.v40ShowSlides===false && !p.vxSlideChoice)p.v40ShowSlides=true;
    } else v38Packages[tier]=(v38Packages[tier]||[]).filter(id=>String(id)!==String(p.id));
    if(globalThis.VXCustomerOmissions?.omitted?.(p))p.vxOptionalPackages=tiers.filter(t=>(v38Packages[t]||[]).some(id=>String(id)===String(p.id)));
    preserveCareChoices(p);
    if(identity(p)==='vsc')globalThis.VXVSCPackages?.preserveChoices?.();
    if(typeof v38Fingerprint!=='undefined')v38Fingerprint=v38ProductFingerprint();
    return true;
  }
  function commit(p) {
    v38Notice=!priceKnown(p)?'Product selected. Enter its selling price to complete payment estimates.':identity(p)==='gap'&&String(state.form?.dealtype||'FINANCE').toUpperCase()!=='FINANCE'?'GAP selected for review. Confirm this agreement applies to the deal type.':'';
    v38ApplyActive();v38Update();
    globalThis.v40SyncDeck?.();globalThis.v46ScheduleVisibleSlides?.();globalThis.v49ScheduleSave?.();
  }
  globalThis.v38AddToTier=function(id,tier){const p=v38Find(id);if(applySelection(p,tier,true))commit(p);};
  globalThis.v38RemoveFromTier=function(id,tier){const p=v38Find(id);if(applySelection(p,tier,false))commit(p);};
  const previousDedup=globalThis.v38Dedup;
  if(typeof previousDedup==='function')globalThis.v38Dedup=function(...args){
    const result=previousDedup.apply(this,args);
    for(const tier of tiers) {
      const chosen=rows().filter(p=>p.vxSelectionChoices?.[tier]===true&&!p.deleted&&globalThis.v38EligibleForDeal(p));
      for(const p of chosen) {
        const group=overlap(p);
        v38Packages[tier]=(v38Packages[tier]||[]).filter(id=>String(id)===String(p.id)||overlap(v38Find(id)||{})!==group);
        if(!v38Packages[tier].some(id=>String(id)===String(p.id)))v38Packages[tier].push(p.id);
      }
      const proposed=(v38Packages[tier]||[]).filter(id=>{
        const product=v38Find(id);
        return product&&product.vxSelectionChoices?.[tier]!==false&&globalThis.v38EligibleForDeal(product);
      });
      const nativeMaintenance=proposed.find(id=>identity(v38Find(id))==='maintenance');
      const care=proposed.find(id=>identity(v38Find(id))==='onecare');
      const duplicate=care&&nativeMaintenance
        ? v38Find(care)?.vxSelectionChoices?.[tier]===true?nativeMaintenance:care
        : null;
      v38Packages[tier]=duplicate==null?proposed:proposed.filter(id=>String(id)!==String(duplicate));
    }
    return result;
  };
  const previousTierRows=globalThis.v38TierRows;
  if(typeof previousTierRows==='function')globalThis.v38TierRows=function(tier){
    const result=previousTierRows.apply(this,arguments),ids=new Set(result.map(p=>String(p.id)));
    for(const id of v38Packages[tier]||[]) {const p=v38Find(id);if(p&&!p.deleted&&globalThis.v38EligibleForDeal(p)&&!ids.has(String(p.id))){result.push(globalThis.VXCustomerOmissions?.omitted?.(p)?{...p,v38SPP:false}:p);ids.add(String(p.id));}}
    return result;
  };
  const candidates=globalThis.v38TierCandidates;
  if(typeof candidates==='function')globalThis.v38TierCandidates=function(...args){return candidates.apply(this,args).filter(p=>(!nativeEligible || nativeEligible.call(this,p))&&!p.deleted&&!p.redShaded&&!p.v38Blocked&&p.v38OriginalDecision!=='excluded'&&priceKnown(p)&&(Number(p.price)>0||identity(p)==='vsc'));};
  const slides=globalThis.v40OrderedSlideRows;
  if(typeof slides==='function')globalThis.v40OrderedSlideRows=function(...args){
    const result=slides.apply(this,args).filter(p=>(!p.vxCatalogPlaceholder||p.v40ShowSlides===true)&&globalThis.v38EligibleForDeal(p)),ids=new Set(result.map(p=>String(p.id)));
    for(const p of rows())if(p.v40ShowSlides===true&&!p.deleted&&globalThis.v38EligibleForDeal(p)&&!ids.has(String(p.id))){result.push(p);ids.add(String(p.id));}
    return globalThis.VXProductOrder?.sorted?globalThis.VXProductOrder.sorted(result):typeof v56Sorted==='function'?v56Sorted(result):result;
  };
  const setSlides=globalThis.vxControlsSetSlides;
  if(typeof setSlides==='function')globalThis.vxControlsSetSlides=function(p,checked){
    if(checked&&!globalThis.v38EligibleForDeal(p))return false;
    p.vxSlideChoice=true;p.vxCatalogTouched=true;
    const result=setSlides.apply(this,arguments);
    // Some legacy optional-offer wrappers return before reaching the native
    // setter. A deliberate choice still uses the native category exclusivity.
    if(p.v40ShowSlides!==!!checked){
      if(globalThis.VXControllerChecks?.setSlides)globalThis.VXControllerChecks.setSlides(p,checked);
      else p.v40ShowSlides=!!checked;
    }
    return result;
  };
  for(const name of ['v42Price','v38Pricing','v39PaymentCalc']) {
    const previous=globalThis[name];if(typeof previous!=='function')continue;
    globalThis[name]=function(tier,...args){const out=previous.call(this,tier,...args);const pending=(v38Packages[tier||v38TierActive]||[]).map(v38Find).filter(p=>p&&!priceKnown(p));return pending.length&&out?{...out,value:'To be confirmed',v59Unverified:true,vxPricePending:true,vxEstimateNote:'Selling price pending',info:(out.info||'')+' Selling price is missing for '+pending.map(p=>p.name).join(', ')+'.'}:out;};
  }
  for(const name of ['v49Benefit','v49DefaultBenefit']){const previous=globalThis[name];if(typeof previous==='function')globalThis[name]=function(p,...args){if(identity(p)==='other')return String(p?.v49Description||p?.description||p?.sourceDescription||'Coverage follows the selected agreement.');return previous.call(this,p,...args);};}
  function mount() {
    let doc;try{doc=typeof v38Manager!=='undefined'&&v38Manager&&!v38Manager.closed?v38Manager.document:null;}catch(_){return;}
    if(!doc)return;
    if(!doc.getElementById('vxCatalogAdd')) {
      const host=doc.querySelector('#v59MondayProducts .panel-head')||doc.getElementById('v59MondayProducts');
      if(host){
        const select=doc.createElement('select');select.id='vxCatalogAdd';select.setAttribute('aria-label','Add an available product');select.style.cssText='max-width:240px;min-height:29px;padding:3px 7px;font-size:12px';
        const first=doc.createElement('option');first.value='';first.textContent='Add product…';select.append(first);
        for(const [kind,name] of catalog){const option=doc.createElement('option');option.value=kind;option.textContent=name;select.append(option);}
        const custom=doc.createElement('option');custom.value='custom';custom.textContent='Custom product…';select.append(custom);
        select.addEventListener('change',()=>{
          const kind=select.value;select.value='';
          if(kind==='custom'){const fold=doc.getElementById('v59MondayAdd');if(fold)fold.open=true;doc.getElementById('v38AddName')?.focus();return;}
          const p=rows().find(row=>identity(row)===kind) ||
            (kind==='maintenance' && rows().find(row=>identity(row)==='onecare'));
          if(p&&applySelection(p,v38TierActive||'premium',true))commit(p);
        });host.append(select);
      }
    }
    for(const row of doc.querySelectorAll('#v38ManagerProducts .p-row')) {
      const id=row.querySelector('[data-v38-edit=name]')?.dataset.v38Id,p=id&&v38Find(id);if(!p)continue;
      for(const input of row.querySelectorAll('[data-v38-edit=premium],[data-v38-edit=preferred],[data-v38-edit=value],[data-v40-slide]')) {
        const unavailable=identity(p)==='gap'&&String(state.form?.dealtype||'').toUpperCase()==='CASH';
        input.disabled=unavailable;
        if (!unavailable) input.removeAttribute('disabled');
        input.title=unavailable?'GAP is unavailable on a cash deal.':input.hasAttribute('data-v40-slide')?'Show this product independently in the presentation':'Include this product. Price and agreement details can be completed separately.';
        if(input.hasAttribute('data-v40-slide'))input.checked=typeof v40IsOnSlides==='function'?v40IsOnSlides(p):p.v40ShowSlides===true;
        else input.checked=(v38Packages[input.dataset.v38Edit]||[]).some(value=>String(value)===String(p.id));
      }
      const price=row.querySelector('[data-v38-edit=price]');if(price&&!priceKnown(p))price.placeholder='Not entered';
      if(identity(p)==='limited'&&!globalThis.VXCoverageTerms?.isLimited?.(p)&&!row.querySelector('[data-vx-generic-limited]')) {
        const fields=doc.createElement('div');fields.className='v59-vsc-fields';fields.dataset.vxGenericLimited='1';
        const label=doc.createElement('label');label.textContent='Mileage limit';const miles=doc.createElement('input');miles.type='number';miles.min='1';miles.max='1000000';miles.value=p.v45TermMiles??'';miles.dataset.v45Term='miles';miles.dataset.v45Id=String(p.id);miles.setAttribute('aria-label',p.name+' mileage limit');label.append(miles);fields.append(label);
        const detail=doc.createElement('label');detail.textContent='Deductible';const deductible=doc.createElement('input');deductible.type='text';deductible.value=p.vxCoverageDeductible??'';deductible.setAttribute('aria-label',p.name+' deductible');deductible.addEventListener('change',()=>{p.vxCoverageDeductible=deductible.value.trim();p.vxCatalogTouched=true;commit(p);});detail.append(deductible);fields.append(detail);row.append(fields);
      }
    }
    for(const id of ['vxCoverageRecovery','vxManagerRecoveryFold','vxVscRecovery']){const node=doc.getElementById(id);if(node)node.hidden=true;}
  }
  for(const name of ['v38Ensure','v38RenderManager','v38RenderMenu','v49Snapshot']){const previous=globalThis[name];if(typeof previous==='function')globalThis[name]=function(...args){ensure();const out=previous.apply(this,args);if(name==='v38RenderManager')mount();return out;};}
  const setProduct=globalThis.v38SetProduct;
  if(typeof setProduct==='function')globalThis.v38SetProduct=function(id,key,value){const p=v38Find(id);if(p){p.vxCatalogTouched=true;if(tiers.includes(key)){if(applySelection(p,key,!!value))commit(p);return;}if(key==='name')delete p.vxProductIdentity;}return setProduct.apply(this,arguments);};
  const reconcile=globalThis.v59Reconcile;
  if(typeof reconcile==='function')globalThis.v59Reconcile=function(prior,...args){const result=reconcile.call(this,prior,...args);if(result?.same){const products=args[2]||[];for(const old of prior?.products||[]){const id=result.remap?.get(String(old.id));const next=products.find(p=>String(p.id)===String(id));if(next){if(old.vxSelectionChoices)next.vxSelectionChoices={...old.vxSelectionChoices};if(old.vxSlideChoice)next.vxSlideChoice=true;}}}return result;};
  globalThis.VXProductAvailability=Object.freeze({catalog,identity,priceKnown,ensure,applySelection,mount,previousIneligible});
  ensure();mount();
})();
