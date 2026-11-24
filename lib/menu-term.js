/* VINORYX customer menu: display the existing deal term beside each payment. */
(function vinoryxMenuTermDisplay() {
  'use strict';

  if (globalThis.VXMenuTermDisplay) {
    globalThis.VXMenuTermDisplay.sync();
    return;
  }

  const idPrefix = 'vx-menu-term-';
  const css = `
    #v34Menu .vx-menu-payment-term {
      display:block;font-size:12px;font-weight:650;line-height:1.3;
      color:#28445b;white-space:normal;overflow-wrap:anywhere;
    }
    #v34Menu .vx-menu-payment-term.vx-menu-spp-term {
      font-size:11px;font-weight:600;color:#387064;
    }
    @media (max-height:740px) {
      #v34Menu .vx-menu-payment-term { font-size:10.5px;line-height:1.2; }
      #v34Menu .vx-menu-payment-term.vx-menu-spp-term { font-size:10px; }
    }
    @media (forced-colors:active) {
      #v34Menu .vx-menu-payment-term { color:ButtonText; }
    }
  `;

  function wholeMonths(raw, maximum) {
    if ((typeof raw !== 'number' && typeof raw !== 'string') || String(raw).trim() === '') return null;
    const value = Number(raw);
    return Number.isInteger(value) && value >= 1 && value <= maximum ? value : null;
  }

  function leaseNumber(raw) {
    // Match the established lease calculator's numeric parsing and fallback
    // order. This only reads fields; it never changes the calculation inputs.
    if (typeof v34Num === 'function') return v34Num(raw);
    return wholeMonths(raw, 96);
  }

  function vehicleTerm() {
    const form = typeof state === 'undefined' ? {} : state.form || {};
    const mode = String(form.dealtype || 'FINANCE').toUpperCase();
    const structure = typeof v38Structure === 'undefined' ? {} : v38Structure || {};
    const issues = typeof v59QC === 'undefined' ? [] : v59QC?.last?.financeIssues || [];
    if (mode === 'FINANCE') {
      let months = wholeMonths(structure.term, 120);
      if (issues.includes('term') || globalThis.VXLoanTermSafeguard?.invalidTerm?.()) months = null;
      return { label: 'Finance term', months };
    }
    if (mode === 'LEASE') {
      const baseline = typeof v38Baseline === 'undefined' ? {} : v38Baseline || {};
      const effective = leaseNumber(structure.leaseTerm) || leaseNumber(structure.term) ||
        leaseNumber(baseline.leaseTerm) || leaseNumber(baseline.term);
      const months = issues.includes('leaseTerm') || issues.includes('term') ? null : wholeMonths(effective, 96);
      return { label: 'Lease term', months };
    }
    return null;
  }

  function termText(label, months) {
    return label + ' · ' + (months === null ? 'To be confirmed' : months + (months === 1 ? ' month' : ' months'));
  }

  function putTerm(button, anchor, id, text, spp) {
    let element = button.querySelector('#' + id);
    if (!anchor || !text) {
      element?.remove();
      return null;
    }
    if (!element) {
      element = document.createElement('span');
      element.id = id;
      element.className = 'vx-menu-payment-term' + (spp ? ' vx-menu-spp-term' : '');
    }
    element.textContent = text;
    if (anchor.nextElementSibling !== element) anchor.after(element);
    return id;
  }

  function sync() {
    const menu = document.getElementById('v34Menu');
    const area = document.getElementById('v34IncludedList');
    if (!menu || !area) return;
    if (!document.getElementById('vxMenuTermStyles')) {
      const style = document.createElement('style');
      style.id = 'vxMenuTermStyles';
      style.textContent = css;
      document.head.append(style);
    }
    const term = vehicleTerm();
    const plan = typeof v38Plan === 'undefined' ? {} : v38Plan || {};
    for (const card of area.querySelectorAll('.v38-tier[data-v38-target]')) {
      const tier = String(card.dataset.v38Target || '');
      if (!['premium', 'preferred', 'value'].includes(tier)) continue;
      const button = card.querySelector('.v43-tier-payment');
      if (!button) continue;
      const value = button.querySelector('.v43-payment-value');
      const spp = button.querySelector('.v43-payment-extra');
      const vehicleId = putTerm(button, value, idPrefix + tier,
        term ? termText(term.label, term.months) : null, false);
      const sppId = putTerm(button, spp, idPrefix + 'spp-' + tier,
        spp ? termText('SPP term', wholeMonths(plan.sppTerm, 120)) : null, true);
      // The legacy payment button has an explicit accessible name. Describe
      // both distinct terms without overwriting that name or other descriptions.
      const descriptions = String(button.getAttribute('aria-describedby') || '').split(/\s+/)
        .filter(id => id && !id.startsWith(idPrefix));
      if (vehicleId) descriptions.push(vehicleId);
      if (sppId) descriptions.push(sppId);
      if (descriptions.length) button.setAttribute('aria-describedby', descriptions.join(' '));
      else button.removeAttribute('aria-describedby');
    }
  }

  if (typeof v38SetStructure === 'function') {
    const setStructure = v38SetStructure;
    v38SetStructure = function (key) {
      // A fresh blank deal can open Manager Controls before its first menu
      // render. The existing setter rejects a field absent from the structure.
      // Initialize through the same established path before that first term
      // edit, then retain the original validation, review and update handlers.
      if ((key === 'term' || key === 'leaseTerm') && typeof v38Ensure === 'function' &&
          (typeof v38Structure === 'undefined' || !v38Structure || !Object.hasOwn(v38Structure, 'term'))) {
        v38Ensure();
      }
      return setStructure.apply(this, arguments);
    };
  }

  if (typeof v38RenderBoard === 'function') {
    const renderBoard = v38RenderBoard;
    v38RenderBoard = function (...args) {
      const result = renderBoard.apply(this, args);
      sync();
      return result;
    };
  }
  if (typeof v38RenderMenu === 'function') {
    const renderMenu = v38RenderMenu;
    v38RenderMenu = function (...args) {
      const result = renderMenu.apply(this, args);
      sync();
      return result;
    };
  }

  globalThis.VXMenuTermDisplay = Object.freeze({ sync });
  sync();
})();
