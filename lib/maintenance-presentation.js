/* VINORYX: maintenance can use the existing presentation and Slides control.
 * Menu choices and original Darwin charges retain their native pricing policy.
 */
(function vinoryxMaintenancePresentation() {
  'use strict';
  if (globalThis.VXMaintenancePresentation) return;

  function maintenance(p) {
    // 1Care already has its own independent default-offer and slide behavior.
    return !!p && !globalThis.VXOneCareOffer?.isOneCare?.(p) &&
      typeof vxConfirmedMaintenance === 'function' && vxConfirmedMaintenance(p);
  }
  function issue(p) {
    if (!maintenance(p)) return 'Not a maintenance offer';
    const policy = globalThis.VXCustomerOmissions;
    if (typeof policy?.hold !== 'function') return 'Review maintenance offer';
    const hold = policy.hold(p);
    if (hold) return hold;
    if (p.deleted || p.v38Blocked || p.redShaded || v38Ineligible(p) || !v38EligibleForDeal(p)) return 'Review product eligibility';
    return '';
  }
  function selectedMaintenance() {
    const rows = (v34Deal.products || []).filter(p => maintenance(p) && !issue(p) && p.v40ShowSlides !== false);
    const selected = p => V38_TIERS.some(tier => globalThis.VXCustomerOmissions?.selected?.(p, tier));
    const rank = p => (p.v40ShowSlides === true ? 100 : 0) + (selected(p) ? 20 : 0) + (p.v38OriginalDecision === 'included' ? 10 : 0);
    // Match the native one-primary-offer-per-coverage selection. The existing
    // Slides handler lets a manager choose another maintenance agreement.
    rows.sort((a, b) => rank(b) - rank(a) || (typeof v56StableCompare === 'function' ? v56StableCompare(a, b) : String(a.id).localeCompare(String(b.id))));
    return rows[0] || null;
  }
  if (typeof v40EligibleSlideProduct === 'function') {
    const previous = v40EligibleSlideProduct;
    v40EligibleSlideProduct = function (p) {return maintenance(p) ? !issue(p) : previous.apply(this, arguments);};
  }
  if (typeof vxControlsSlideCategory === 'function') {
    const previous = vxControlsSlideCategory;
    // The legacy built-in maintenance card assumes three visits and unlimited
    // miles. Other agreements use the existing custom-card path on the same
    // canvas, which reads this offer's actual saved benefit and term instead.
    vxControlsSlideCategory = function (p) {return maintenance(p) ? 'other' : previous.apply(this, arguments);};
  }
  if (typeof v40OrderedSlideRows === 'function') {
    const previous = v40OrderedSlideRows;
    v40OrderedSlideRows = function (...args) {
      const rows = previous.apply(this, args).filter(p => !maintenance(p));
      const selected = selectedMaintenance();
      if (selected) rows.push(selected);
      return globalThis.VXProductOrder?.sorted ? VXProductOrder.sorted(rows) : rows;
    };
  }
  if (typeof vxControlsSetSlides === 'function') {
    const previous = vxControlsSetSlides;
    vxControlsSetSlides = function (p, checked) {
      if (maintenance(p) && checked && issue(p)) return;
      return previous.apply(this, arguments);
    };
  }

  function decorate(doc) {
    if (!doc) return;
    const selected = selectedMaintenance();
    for (const row of doc.querySelectorAll('#v38ManagerProducts .p-row')) {
      const input = row.querySelector('[data-v38-edit="name"]');
      const p = input && v38Find(input.dataset.v38Id);
      if (!maintenance(p)) continue;
      const reason = issue(p), shown = !reason && selected === p;
      const checkbox = row.querySelector('[data-v40-slide]');
      if (checkbox) {
        checkbox.disabled = !!reason;
        checkbox.checked = shown;
        checkbox.title = reason || 'Show ' + v39DisplayName(p) + ' in the presentation, independently of menu packages';
        checkbox.setAttribute('aria-label', 'Show ' + v39DisplayName(p) + ' in the presentation');
      }
      const status = row.querySelector('.vx-customer-omitted');
      if (status) {
        const tiers = V38_TIERS.filter(tier => globalThis.VXCustomerOmissions?.selected?.(p, tier));
        status.textContent = reason || [tiers.length ? 'On menu · ' + tiers.map(t => V38_TITLES[t]).join(', ') : 'Choose packages for the menu',
          shown ? 'On presentation' : 'Presentation off'].join(' · ');
      }
    }
  }
  function managerDoc() {try {return v38Manager && !v38Manager.closed ? v38Manager.document : null;} catch (_) {return null;}}
  for (const name of ['v38RenderManager', 'v38OpenManager']) {
    const previous = globalThis[name];
    if (typeof previous !== 'function') continue;
    globalThis[name] = function (...args) {const result = previous.apply(this, args); decorate(managerDoc()); return result;};
  }
  globalThis.VXMaintenancePresentation = Object.freeze({version: '1.0', maintenance, issue, selectedMaintenance, decorate});
  decorate(managerDoc());
})();
