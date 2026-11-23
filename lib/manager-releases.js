(function vinoryxManagerReleases() {
  'use strict';
  if (globalThis.VXManagerReleases) return;
  const endpoint = '/app/releases';
  const styles = `
    #vxReleaseBadge{display:inline-flex;align-items:center;vertical-align:middle;margin-inline-start:6px;font:600 12px/1.25 system-ui,sans-serif;color:var(--vx-theme-muted,#aebdcc);white-space:nowrap}
    #vxReleaseBadge button{border:1px solid var(--vx-theme-border,#64798d);border-radius:5px;background:var(--vx-theme-field,#283847);color:var(--vx-theme-text,#ecf4fc);padding:3px 7px;font:inherit;cursor:pointer}
    #vxReleaseDialog{box-sizing:border-box;width:min(460px,93vw);max-height:86vh;padding:22px;color:var(--vx-theme-text,#eaf2fa);background:var(--vx-theme-panel,#172535);border:1px solid var(--vx-theme-border,#708295);border-radius:12px;font:14px/1.45 system-ui,sans-serif}
    #vxReleaseDialog::backdrop{background:rgba(7,16,26,.58)}
    #vxReleaseDialog h2{font:650 20px/1.2 system-ui,sans-serif;margin:0 0 13px}
    #vxReleaseDialog select{box-sizing:border-box;width:100%;margin-top:4px;padding:8px;background:var(--vx-theme-field,#283847);color:inherit;border:1px solid var(--vx-theme-border,#64798d);border-radius:4px}
    #vxReleaseDialog p{overflow-wrap:anywhere;white-space:normal;font:inherit}
    #vxReleaseDialog footer{display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap}
    #vxReleaseDialog button{font:inherit;padding:6px 10px;cursor:pointer}
    #vxReleaseDialog :focus-visible,#vxReleaseBadge :focus-visible{outline:2px solid #3cafff;outline-offset:2px}
  `;
  async function response(url, options) {
    const res = await fetch(url,{credentials:'same-origin',cache:'no-store',...options});
    const body = await res.json();
    if (!res.ok) throw new Error(body.error || 'Release information is unavailable.');
    return body;
  }
  function node(doc,tag,text) {
    const el = doc.createElement(tag);
    if (text) el.textContent = text;
    return el;
  }
  // Keep native Manager rendering and focus ownership. The existing build
  // badge identifies the code on screen; its companion identifies production.
  async function openReview(doc, trigger) {
    if (doc.getElementById('vxReleaseDialog')) return;
    const dialog = node(doc,'dialog');
    dialog.id = 'vxReleaseDialog';
    dialog.setAttribute('aria-labelledby','vxReleaseTitle');
    const heading = node(doc,'h2','Site releases');
    heading.id = 'vxReleaseTitle';
    const status = node(doc,'p','Loading verified releases…');
    status.setAttribute('role','status');
    const select = node(doc,'select');
    const label = node(doc,'label','Review a saved release');
    label.append(select);
    label.hidden = true;
    const detail = node(doc,'p');
    const close = node(doc,'button','Close');
    const review = node(doc,'button','Record review request');
    close.type = review.type = 'button';
    review.disabled = true;
    const actions = node(doc,'footer');
    actions.append(close,review);
    dialog.append(heading,label,detail,status,actions);
    doc.body.append(dialog);
    close.addEventListener('click',()=>dialog.close());
    dialog.addEventListener('close',()=>{ dialog.remove(); trigger.focus(); },{once:true});
    dialog.showModal();
    let catalog;
    try {
      catalog = await response(endpoint);
      if (!catalog.canReview) throw new Error('Owner access required.');
    } catch (error) {
      status.textContent = error.message;
      return;
    }
    if (!dialog.isConnected) return;
    for (const release of catalog.releases) {
      const suffix = release.versionId === catalog.activeVersionId ? ' · last verified production' : '';
      const option = node(doc,'option','Site v' + release.number + suffix);
      option.value = release.versionId;
      select.append(option);
    }
    label.hidden = false;
    let key;
    const selection = () => catalog.releases.find(row => row.versionId === select.value);
    function preview() {
      const row = selection();
      if (!row) return;
      key = globalThis.crypto.randomUUID();
      detail.textContent = [row.notes, row.deploymentDate ? 'Deployed ' + row.deploymentDate :
        row.sourceDate && 'Source date ' + row.sourceDate, 'Commit ' + row.commit].filter(Boolean).join(' · ');
      status.textContent = 'Last verified production: Site v' + catalog.activeNumber + ' on ' +
        catalog.verifiedAt + '. Publishing takes a separate confirmation in Work > Sites > VINORYX.';
      review.disabled = row.versionId === catalog.activeVersionId || !row.reviewable;
    }
    select.value = catalog.activeVersionId;
    select.addEventListener('change',preview);
    review.addEventListener('click',async ()=>{
      if (review.disabled) return;
      const row = selection();
      review.disabled = true;
      select.disabled = true;
      try {
        const body = new URLSearchParams({
          target:row.versionId,commit:row.commit,base:catalog.activeVersionId,
          revision:String(catalog.revision),requestId:key,confirm:'review',
        });
        const result = await response(endpoint + '/review',{method:'POST',body});
        catalog.revision = result.revision;
        status.textContent = result.message;
      } catch (error) {
        status.textContent = error.message;
        review.disabled = false;
      } finally { select.disabled = false; }
    });
    preview();
  }

  let metadata;
  let retryAfter = 0;
  const visibilityHandlers = new WeakMap();
  function drawBadge(doc,slot,data) {
    const prior = slot.dataset.production;
    slot.replaceChildren();
    slot.dataset.production = String(data.activeNumber);
    const label = 'Production v' + data.activeNumber;
    const control = node(doc,data.canReview ? 'button' : 'span',label);
    control.title = 'Last verified Site production release on ' + data.verifiedAt;
    if (data.canReview) {
      control.type = 'button';
      control.textContent += ' ▾';
      control.setAttribute('aria-label','Review Site releases. ' + control.title);
      control.setAttribute('aria-haspopup','dialog');
      control.addEventListener('click',()=>{ void openReview(doc,control); });
    }
    slot.append(control);
    if (prior && prior !== slot.dataset.production) {
      const notice = node(doc,'span','Update available. Save and finish your deal before refreshing.');
      notice.setAttribute('role','status');
      notice.style.marginInlineStart = '6px';
      slot.append(notice);
    }
  }
  function mount() {
    let doc;
    try { doc = typeof v38Manager !== 'undefined' && v38Manager && !v38Manager.closed ? v38Manager.document : null; }
    catch (_) { return; }
    const badge = doc?.getElementById('vxManagerBuild');
    if (!badge || !doc.body.classList.contains('vx-private')) return;
    const previous = doc.getElementById('vxReleaseBadge');
    if (previous && (previous.dataset.state !== 'failed' || Date.now() < retryAfter)) return;
    previous?.remove();
    if (!doc.getElementById('vxReleaseStyles')) {
      const style = node(doc,'style',styles); style.id = 'vxReleaseStyles'; doc.head.append(style);
    }
    const slot = node(doc,'span');
    slot.id = 'vxReleaseBadge';
    badge.after(slot);
    (metadata ||= response(endpoint)).then(data=>{
      if (!slot.isConnected) return;
      drawBadge(doc,slot,data);
      // A returning user can discover an updated production record without
      // interrupting an active queue capture, deal or customer window.
      let checkedAt = Date.now();
      const onVisibility = async () => {
        if (!slot.isConnected) { doc.removeEventListener('visibilitychange',onVisibility); return; }
        if (doc.visibilityState !== 'visible' || Date.now() - checkedAt < 60000) return;
        checkedAt = Date.now();
        try {
          const latest = await response(endpoint);
          if (!slot.isConnected) return;
          metadata = Promise.resolve(latest);
          if (latest.activeNumber !== Number(slot.dataset.production) || latest.canReview !== data.canReview) {
            drawBadge(doc,slot,latest);
            data = latest;
          }
        } catch { slot.title = 'Last successful release verification on ' + data.verifiedAt; }
      };
      const old = visibilityHandlers.get(doc);
      if (old) doc.removeEventListener('visibilitychange',old);
      doc.addEventListener('visibilitychange',onVisibility);
      visibilityHandlers.set(doc,onVisibility);
    }).catch(()=>{
      metadata = null; retryAfter = Date.now() + 15000;
      slot.dataset.state = 'failed'; slot.textContent = 'Production unverified';
    });
  }
  for (const name of ['v38OpenManager','v38RenderManager']) {
    const original = globalThis[name];
    if (typeof original === 'function') globalThis[name] = function (...args) {
      const result = original.apply(this,args); mount(); return result;
    };
  }
  globalThis.VXManagerReleases = Object.freeze({mount});
  mount();
})();
