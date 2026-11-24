// Apply only to explicit Cash dashboards. Offered row prices and the printed
// selected-protection total are different evidence and stay independent.
export function readCashDashboard(lines, table, facts, fields) {
  const header = lines.filter(line => !table || line.y < table.headerY);
  if (!header.some(line => /^\s*cash\s+(?:transaction|purchase|deal)\b/i.test(line.text))) return;
  if (facts.declaredDealType && facts.declaredDealType !== 'CASH' ||
      facts.apr != null || facts.term != null || facts.leaseMoneyFactor != null) {
    facts.vxFinanceConflicts = [...new Set([...(facts.vxFinanceConflicts || []), 'declaredDealType'])];
    return;
  }
  facts.declaredDealType = 'CASH';
  const numbers = new Set(), amounts = new Set(), dues = new Set();
  for (const line of header) {
    const id = line.text.match(/\bdeal\s+(?:number|no\.?|id)\s*[:#]\s*([\w-]+)\b/i);
    if (id && /\d/.test(id[1])) numbers.add(id[1]);
    for (const hit of line.text.matchAll(/\bcash\s+(amount|due)\s*[:|]?\s*\$\s*((?:\d{1,3}(?:,\d{3})+|\d+)\.\d{2})(?![\w.,])/gi)) {
      (hit[1].toLowerCase() === 'amount' ? amounts : dues).add(Number(hit[2].replaceAll(',', '')));
    }
  }
  if (numbers.size === 1) fields.darwinDealNumber = facts.darwinDealNumber = [...numbers][0];
  if (amounts.size === 1) facts.cashAmount = [...amounts][0];
  if (dues.size === 1) facts.cashDue = [...dues][0];
}

export function installCashDashboard(template) {
  const start = '  if(built.productTotal!==null)facts.productTotal=built.productTotal;';
  const end = "  if(kind.type==='CASH'&&!reconcile.same)state.form.dealtype='CASH';";
  const note = "if(details)details.textContent=val.info||'';";
  if (![start, end, note].some(anchor => template.includes(anchor))) return template;
  for (const anchor of [start,end,note]) if (template.split(anchor).length !== 2) throw Error('Unexpected native Cash import path');
  return template.replace(note, () => `if(details){
    const imported=v34Deal.facts||{};
    const showSource=state.form.dealtype==='CASH'&&imported.declaredDealType==='CASH'&&Number.isFinite(imported.cashDue);
    details.textContent=[showSource?'Original Darwin cash due: '+v38Money(imported.cashDue)+
      (Number.isFinite(imported.productTotal)?' · selected protection: '+v38Money(imported.productTotal):'')+'.':'',val.info||''].filter(Boolean).join(' ');
  }`).replace(start, () => start + '\n  (' + readCashDashboard.toString() + ')(lines,table,facts,fields);')
    .replace(end, () => end + `
  if(kind.type==='CASH'&&facts.declaredDealType==='CASH'&&!reconcile.same){
    const control=document.getElementById('fld_dealtype');
    if(control)control.value='CASH';
  }
  // Only an unmodified new deal with a printed zero selected balance can use
  // this matching Cash Amount and Cash Due as its vehicle-only OTD input.
  if(kind.type==='CASH'&&!reconcile.same&&facts.productTotal===0&&
     Number.isFinite(facts.cashAmount)&&facts.cashAmount===facts.cashDue&&
     v59Missing(state.form.priceOtd)&&!Object.hasOwn(state.form._vxManualFields||{},'priceOtd')){
    state.form.priceOtd=String(facts.cashAmount);
    const field=document.getElementById('fld_priceOtd');if(field)field.value=state.form.priceOtd;
  }`);
}
