/* Use an actual Darwin monthly payment only while the captured financial deal
 * still matches. Alternative packages keep the existing finance, tax and SPP engines. */
(function vinoryxCapturedPayment() {
  'use strict';
  if (globalThis.VXCapturedPayment) return;
  function amount(value) {
    if (typeof value === 'number') return Number.isFinite(value) && value >= 0 ? value : null;
    if (typeof value !== 'string') return null;
    const raw = value.trim().replace(/^\$\s*/, '');
    if (!/^(?:(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?|\.\d+)$/.test(raw)) return null;
    const number = Number(raw.replace(/,/g, ''));
    return Number.isFinite(number) ? number : null;
  }
  const cents = value => Math.round(value * 100);
  const money = value => value.toLocaleString('en-US', {style:'currency',currency:'USD'});
  function source() {
    if (typeof v34Deal === 'undefined' || typeof v38Structure === 'undefined') return null;
    const facts = v34Deal.facts || {};
    if (String(state.form?.dealtype || '').toUpperCase() !== 'FINANCE' ||
        !/darwin|screenshot|ocr/i.test(v34Deal.source || '') ||
        String(facts.dealtype || 'FINANCE').toUpperCase() !== 'FINANCE' ||
        (v38Structure.displayFrequency || 'monthly') !== 'monthly') return null;
    const payment = amount(facts.payment), base = amount(facts.basePayment);
    const total = amount(facts.productTotal), term = amount(facts.term), apr = amount(facts.apr);
    return payment !== null && base !== null && total !== null && term > 0 && apr !== null
      ? {facts, payment, base, total} : null;
  }
  function matches(tier, quote, captured) {
    const selectedTotal = amount(quote?.sum);
    if (!Number.isFinite(quote?.bankPay) || selectedTotal === null || cents(selectedTotal) !== cents(captured.total) || quote.sppSelected || quote.lease ||
        quote.period !== 'monthly' || typeof v38TierRows !== 'function') return false;
    for (const key of ['term','apr','basePayment','amountFinanced','sellingPrice','totalTaxes','totalFees','cashDown','tradeAllowance','tradePayoff','rebates','deposit']) {
      const actual = amount(v38Structure[key]), original = amount(captured.facts[key]);
      if (actual !== original && !((actual ?? 0) === 0 && (original ?? 0) === 0)) return false;
    }
    const selected = v38TierRows(tier), selectedIds = new Set(selected.map(p => String(p.id)));
    let total = 0, installments = 0, knownInstallments = 0, hasUnmarkedCharge = false;
    const paidIds = new Set();
    for (const row of v34Deal.products || []) {
      if (!/darwin|screenshot/i.test(row.source || '') || row.v38OriginalDecision === 'excluded' ||
          row.vxOriginalScreenshotExcluded || ['declined','available'].includes(row.v59DarwinStatus)) continue;
      const accepted = row.v38OriginalDecision === 'included' && (!row.v59DarwinStatus || ['included','accepted'].includes(row.v59DarwinStatus));
      // Some screenshots have no decision column. Compare their entire accounting table,
      // including the printed installments, without assigning a customer decision.
      const unmarked = row.v59DarwinStatus === 'unverified' && row.v59PriceUncertain === false &&
        (row.v59StatusSource === 'not-detected' || row.v59StatusSource === 'label' && /^(?:included|selected|added)$/i.test(row.v59PrintedStatus || ''));
      if (!accepted && !unmarked) return false;
      const price = amount(row.vxCapturedSellPrice) ?? amount(row.v52ImportedPrice);
      if (price === null) return false;
      if (price === 0) continue;
      if (!selectedIds.has(String(row.id)) || amount(row.price) !== price) return false;
      total += cents(price);
      paidIds.add(String(row.id));
      hasUnmarkedCharge ||= unmarked;
      const installment = amount(row.vxCapturedMonthly ?? row.monthly);
      if (installment !== null) { installments += cents(installment); knownInstallments++; }
    }
    if (total !== cents(captured.total)) return false;
    if (hasUnmarkedCharge) {
      const printedDifference = cents(captured.payment) - cents(captured.base);
      const maxRounding = Math.floor((paidIds.size + 1) / 2);
      if (knownInstallments !== paidIds.size || Math.abs(installments - printedDifference) > maxRounding) return false;
    }
    if (typeof v47Tax !== 'undefined' && (amount(v47Tax?.rate) > 0 || amount(v47Tax?.included) > 0)) return false;
    const onlyCapturedCharges = selected.every(p => amount(p.price) !== null &&
      (amount(p.price) === 0 || paidIds.has(String(p.id))) && !p.v38SPP &&
      !p.v59PriceUncertain && p.vxTaxDecision?.status !== 'manual');
    return onlyCapturedCharges && (hasUnmarkedCharge ? 'accounting' : 'included');
  }
  for (const name of ['v42Price','v38Pricing','v39PaymentCalc']) {
    const previous = globalThis[name];
    if (typeof previous !== 'function') continue;
    globalThis[name] = function(tier) {
      const quote = previous.apply(this, arguments), captured = source();
      if (!captured || !quote || quote.vxCapturedQuote) return quote;
      const match = matches(tier, quote, captured);
      if (!match) {
        return {...quote, info:(quote.info || '') + ' The original Darwin monthly payment was ' + money(captured.payment) + '.'};
      }
      const accounting = match === 'accounting';
      return {...quote, value:money(captured.payment), bankPay:captured.payment, label:'Captured Darwin monthly total vehicle payment',
        info:accounting ? 'Monthly payment read from the Darwin screenshot. The selected product prices and installments reconcile to its printed totals.' :
          'Original Darwin monthly payment. Selected product prices and financing match the captured deal.',
        vxCapturedQuote:true, vxCapturedAccounting:accounting, vxEstimateNote:'', v59Estimated:false, estimated:false};
    };
  }
  function labelMenu() {
    if (!source()) return;
    const menu = document.getElementById('v34IncludedList');
    if (!menu) return;
    for (const card of menu.querySelectorAll('.v38-tier[data-v38-target]')) {
      const tier = card.dataset.v38Target, q = globalThis.v38Pricing(tier);
      if (!q?.vxCapturedQuote) continue;
      const panel = card.querySelector('.v43-tier-payment');
      const label = panel?.querySelector('.v43-payment-label'), note = panel?.querySelector('.v43-payment-qualifier');
      if (label) label.textContent = 'Monthly total vehicle payment';
      if (note) note.textContent = (card.classList.contains('active') ? 'Selected package' : 'Click to compare') + (q.vxCapturedAccounting ? ' · Darwin screenshot' : ' · Darwin quote');
    }
  }
  for (const name of ['v38RenderBoard','v38RenderMenu']) {
    const previous = globalThis[name];
    if (typeof previous === 'function') globalThis[name] = function(...args) {
      const result = previous.apply(this,args); labelMenu(); return result;
    };
  }
  globalThis.VXCapturedPayment = Object.freeze({labelMenu});
})();
