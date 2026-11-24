import oemVehicleImages from './oem-vehicle-images.json' with {type: 'json'};
import { installCashDashboard } from './cash-dashboard.mjs';
import { installScreenshotLifecycle } from './screenshot-lifecycle.mjs';
import { installLocalOcrEngine } from './ocr-delivery.mjs';
import { installDarwinScreenshotReader } from './darwin-screenshot-reader.mjs';
import { withIphoneAppHead } from './iphone-app.mjs';
import { personalizedProgram, unlockProgram, accountNamespace } from './program.mjs';

export const hostedRelease = 'R5.10.30-rc.10';
export const siteBuild = 'Site v73';
const protectedBaseRelease = 'R5.10.9';
const ownerScripts = [
  'vxQueueAlertIntegration',
  'vxQueueEmbeddedIntegration',
  'vxOwnerWorkspaceReady',
];
const rejectedScripts = ['vxWorkspacePolishIntegration', 'vxDealRecallIntegration'];

// The shared presentation stays unchanged. Only the owner's private Manager
// gets the shorter entry point to the membership hub.
const ownerWorkspaceReady = `
(function () {
  function labelAdminEntry() {
    try {
      const manager = typeof v38Manager !== 'undefined' ? v38Manager : null;
      const link = manager && !manager.closed && manager.document.getElementById('vxWorkspaceInvitations');
      if (link) {
        link.textContent = 'Admin hub';
        link.setAttribute('aria-label', 'Open VINORYX admin hub');
        link.title = 'Members, invitations and your VINORYX tools';
      }
    } catch (_) {}
  }
  if (typeof v38OpenManager === 'function') {
    const open = v38OpenManager;
    v38OpenManager = function () { const result = open.apply(this, arguments); labelAdminEntry(); return result; };
  }
  if (typeof v38RenderManager === 'function') {
    const render = v38RenderManager;
    v38RenderManager = function () { const result = render.apply(this, arguments); labelAdminEntry(); return result; };
  }
  globalThis.VXManagerWorkspace?.mount?.();
  globalThis.VXQueueAlertIntegration?.mount?.();
  labelAdminEntry();
})();`;

function inlineScript(id, script) {
  if (typeof script !== 'string' || !script.trim() || /<\/script/i.test(script)) {
    throw new Error('Invalid hosted program integration');
  }
  return '\n<script id="' + id + '">\n' + script + '\n</script>\n';
}

// Legacy templates contain closing-body literals inside Manager-window scripts.
// Only real outer document tags are relocated. All shared scripts, including
// additions following an old closing tag, execute before the owner additions.
function removeOuterClosingTags(template) {
  const pattern = /<script\b[^>]*>[\s\S]*?<\/script\s*>/gi;
  let result = '', position = 0;
  const remove = value => value.replace(/<\/(?:body|html)\s*>/gi, '');
  for (const match of template.matchAll(pattern)) {
    result += remove(template.slice(position, match.index)) + match[0];
    position = match.index + match[0].length;
  }
  return result + remove(template.slice(position));
}

// Dealer identity snapshots its directory during native startup. Make the
// staff-free lookup available at that point, independently of the optional hub.
export function installDealerDirectorySource(template) {
  const expression = /<script\b[^>]*\bid=["']vxDealerIdentityIntegration["'][^>]*>([\s\S]*?)<\/script\s*>/gi;
  const matches = [...template.matchAll(expression)];
  if (matches.length !== 1) throw new Error('Expected one protected dealership identity module');
  const original = matches[0][0], anchor = 'function bundledDirectory() {';
  if (original.split(anchor).length !== 2 || original.includes('vxHostedDirectoryReady')) throw new Error('Expected one protected dealership directory reader');
  const commitAnchor = 'const captured = captures.get(token);';
  if (original.split(commitAnchor).length !== 2 || original.includes('vxHostedManualStoreCommit')) throw new Error('Expected one protected dealership capture commit');
  const hook = `
  // vxHostedDirectoryReady: populated before any native identity resolution.
  if (Array.isArray(globalThis.VXStoreDirectory?.rows)) {
    const stores = [], regions = {};
    for (const row of globalThis.VXStoreDirectory.rows) {
      if (!row?.id || !row?.name) continue;
      const id = String(row.id);
      stores.push({id, name: String(row.displayName || row.name)});
      regions[id] = {conflict: !!row.regionConflict, value: row.regionConflict ? '' : String(row.region || '')};
    }
    return {stores, regions};
  }
`;
  const commitHook = `// vxHostedManualStoreCommit: preserve the native session's same-deal manual choice.
    const captured = (token?.choice === 'same' && idOf(token?.snapshot?.manual?.darwinStoreId)) || captures.get(token);`;
  return template.replace(original, () => original.replace(anchor, () => anchor + hook).replace(commitAnchor, () => commitHook));
}

// The native sale module also mounts from closure-captured render callbacks and
// its queued editor callback. Reconcile the unified Vehicle after every one of
// those paths, without polling or replacing the native controls and handlers.
export function installUsedCoverageMountHook(template) {
  const expression = /<script\b[^>]*\bid=["']vxSaleDesignationIntegration["'][^>]*>([\s\S]*?)<\/script\s*>/gi;
  const matches = [...template.matchAll(expression)];
  if (matches.length !== 1) throw new Error('Expected one protected sale designation module');
  const original = matches[0][0], start = 'function mount(){', end = '\n}\nconst render=v38RenderManager;';
  if (original.includes('vxHostedUsedCoverageMount') || original.split(start).length !== 2 || original.split(end).length !== 2) throw new Error('Expected one protected sale designation mount');
  const opening = 'let vxHostedUsedCoverageMountActive=false;\nfunction mount(){\ntry{';
  const completion = `
} finally {
  // vxHostedUsedCoverageMount: complete even a captured or queued native mount.
  if (!vxHostedUsedCoverageMountActive && typeof globalThis.VXUsedCoverage?.mount === 'function') {
    vxHostedUsedCoverageMountActive=true;
    try { globalThis.VXUsedCoverage.mount(); }
    finally { vxHostedUsedCoverageMountActive=false; }
  }
}
}
const render=v38RenderManager;`;
  return template.replace(original, () => original.replace(start, () => opening).replace(end, () => completion));
}

// Darwin's footer can show a sell total beside its monthly total. Use the
// same column bounds as each product row. Keep the native evidence parser
// responsible for numeric validation, OCR reconciliation and conflicts.
function installDarwinTotalColumns(template) {
  const paymentLabel = String.raw`['payment',/current\s+payment|payment/i]`;
  const footerCells = 'table.total.words.filter(w=>w.x>table.nameRight)';
  if (template.split(paymentLabel).length !== 2 || template.split(footerCells).length !== 2)
    throw new Error('Expected one protected Darwin payment label and one product footer');
  return template
    .replace(paymentLabel, () => String.raw`['payment',/(?:current|total)\s+payment|payment/i]`)
    .replace(footerCells, () => 'table.total.words.filter(w=>table.priceLeft!=null&&w.x>=table.priceLeft&&w.x<table.priceRight)');
}

export function composeHostedProgram(template, { owner, queueManager, queueEmbedded, accountStorage, storeDirectory, managerTabs, protectionDefaults, productKnowledge, maintenancePresentation, protectionTaxRules, protectionTax, vehicleWorkflow, vinCapture, customerPersonalization, group1Logo, dealershipBranding, dealershipWorkflow, usedCoverage, vehiclePhoto, vehiclePhotoLibrary, vehiclePhotoResolver, vehiclePhotoBlend, openingCover, presentationHeader, customerTheme, customerWindow, controllerMain, managerLayout, managerWorkspace, workspaceTheme, queueCompactBridge, productAvailability, capturedPayment, privateContactResolver, privateContactsUI, managerReleases, managerCommand, darwinReference }) {
  if (typeof template !== 'string' || !/<html\b/i.test(template) || !/<body\b/i.test(template)) {
    throw new Error('Invalid protected program');
  }
  const build = template.match(/<meta\s+name=["']vinoryx-build["']\s+content=["']([^"']+)/i)?.[1];
  if (!build?.startsWith(protectedBaseRelease + ' /')) throw new Error('Unexpected protected program release');
  for (const id of [...ownerScripts, ...rejectedScripts, 'vxHostedAccountStorage', 'vxHostedStoreDirectory', 'vxManagerTabsIntegration', 'vxProtectionDefaultsIntegration', 'vxProductKnowledgeIntegration', 'vxMaintenancePresentationIntegration', 'vxProtectionTaxRules', 'vxProtectionTaxIntegration', 'vxVehicleWorkflowIntegration', 'vxVinCaptureIntegration', 'vxCustomerPersonalizationIntegration', 'vxGroup1LogoIntegration', 'vxDealershipBrandingIntegration', 'vxDealershipWorkflowIntegration', 'vxUsedCoverageIntegration', 'vxVehiclePhotoIntegration', 'vxVehiclePhotoLibraryIntegration', 'vxBundledVehicleMedia', 'vxVehiclePhotoResolverIntegration', 'vxVehiclePhotoBlendIntegration', 'vxOpeningCoverIntegration', 'vxPresentationHeaderIntegration', 'vxCustomerThemeIntegration', 'vxCustomerLanesIntegration', 'vxCustomerWindowIntegration', 'vxControllerMainIntegration', 'vxManagerLayoutIntegration', 'vxManagerCommandIntegration', 'vxDarwinReferenceIntegration', 'vxWorkspaceThemeIntegration', 'vxManagerAudioIntegration', 'vxQueueCompactBridgeIntegration', 'vxWorkspaceRole', 'vxProductAvailabilityIntegration', 'vxPrivateContactResolverIntegration', 'vxPrivateContactsIntegration', 'vxManagerReleaseIntegration', 'vxManagerWorkflow']) {
    if (new RegExp('<script\\b[^>]*\\bid=["\\\']' + id + '["\\\']', 'i').test(template)) {
      throw new Error('Protected member program contains an unexpected integration');
    }
  }
  if (!template.includes('__VINORYX_ACCOUNT_NAMESPACE__')) throw new Error('Missing account namespace marker');
  // The archived controller and later window mounts read the same build stamp.
  template = template.replace(/<head\b[^>]*>/i, head => head +
    '<meta name="vinoryx-site-build" content="' + siteBuild + '">' +
    `<script>globalThis.VXSiteBuild=document.querySelector('meta[name="vinoryx-site-build"]').content;</script>`)
    .replace("badge.textContent='R5.10.9'", "badge.textContent=globalThis.VXSiteBuild")
    .replace("'VINORYX | Manager Controls | R5.10.9 · 2026-11-18'", "'VINORYX | Manager Controls | ' + globalThis.VXSiteBuild")
    .replace("const f=state.form;if(f.vehiclecondition!=='NEW')return;\n let manual;", "const f=state.form;\n let manual;")
    .replace("profile=warrantyProfile(f),basic=Number(f.basicyears)", "profile=warrantyProfile(f),basic=Number(v59CleanupOEMEdits(f)?.values?.basicyears ?? profile?.basic?.[0])")
    .replace(" if(vsc&&(vsc.v59CleanupTermManual", ` const verified=Number(vsc?.v59CapturedCoverage?.v45TermMonths);
 if(vsc&&!vsc.v59CleanupTermManual&&Number.isInteger(verified)&&verified>0&&verified<=240){vsc.v45TermMonths=verified;delete vsc.v59CleanupAutoTerm;f.planyears=String(verified);return;}
 if(vsc&&(vsc.v59CleanupTermManual`)
    .replace("||basic<=0)return;", `||basic<=0){
   let prior;try{prior=JSON.parse(f._v59CleanupVSCAuto||'null');}catch{}
   if(prior&&String(f.planyears)===String(prior.months))f.planyears='';
   if(vsc&&vsc.v59CleanupAutoTerm!=null&&vsc.v45TermMonths===vsc.v59CleanupAutoTerm){vsc.v45TermMonths=null;delete vsc.v59CleanupAutoTerm;}
   delete f._v59CleanupVSCAuto;return;
 }`);
  // The archived native program may carry a legacy full contact roster. The
  // private contact API now checks a separate employee-directory entitlement.
  template = template.replace(/(<script\b[^>]*\bid=["']vxContactPages["'][^>]*>)[\s\S]*?(<\/script\s*>)/gi,
    (_, opening, closing) => opening + 'globalThis.VX_CONTACT_PAGES=[];' + closing);
  // Keep the native Manager initializers and parser. Each small hook requires
  // exactly one matching protected-source anchor before it can be installed.
  const opener = "v38Manager=window.open('','Group1VFIManagerV38','width=1080,height=850,resizable=yes,scrollbars=yes');";
  if (template.split(opener).length !== 2) throw new Error('Expected one protected Manager opener');
  const emptyOffer = 'const realProduct=(v34Deal.products||[]).some(p=>!(p.vxOneCarePlaceholder===true&&';
  if (template.split(emptyOffer).length !== 2) throw new Error('Expected one protected empty-deal check');
  const emptyConfiguredOffer = 'const realProduct=(v34Deal.products||[]).some(p=>!globalThis.VXProtectionDefaults?.isUntouchedOffer?.(p)&&!(p.vxCatalogPlaceholder===true&&!p.vxCatalogTouched)&&!(p.vxOneCarePlaceholder===true&&';
  const initialRead = 'let table=v59FindTable(lines,canvas.width,canvas.height),read=v58ExtractDeal(ocr,words,lines,table);';
  if (template.split(initialRead).length !== 2) throw new Error('Expected one protected full-screen reader');
  const earlyVINRecovery = 'if(globalThis.VXVINCapture?.recoverRead)read=await VXVINCapture.recoverRead(worker,canvas,lines,read);';
  if (template.includes(earlyVINRecovery)) throw new Error('Protected member program contains an unexpected VIN recovery hook');
  // A small VIN retry runs before the native missing-field count can request
  // another full-image OCR pass. All native retry conditions remain intact.
  // Replace only the private workspace UI; the native deal and customer modules stay intact.
  if (managerWorkspace) {
    const existing = /<script\b[^>]*\bid=["']vxManagerWorkspaceIntegration["'][^>]*>[\s\S]*?<\/script\s*>/gi;
    if ([...template.matchAll(existing)].length !== 1) throw new Error('Expected one protected Manager workspace');
    template = template.replace(existing, () => inlineScript('vxManagerWorkspaceIntegration', managerWorkspace));
  }
  template = installCashDashboard(installDarwinScreenshotReader(installLocalOcrEngine(template)));
  // Preserve a deliberate 1Care selection while suppressing the automatic offer
  // when Darwin already supplied a readable maintenance quote.
  const createOneCare = '  let selected=choose(candidates);\n  if(!selected){';
  if (template.includes(createOneCare)) template = template.replace(createOneCare, () => `  const hasMaintenance=v34Deal.products.some(p=>!oneCare(p)&&p.category==='maintenance'&&
   /darwin|screenshot/i.test(p.source||'')&&knownPrice(p)&&!p.deleted&&p.v38OriginalDecision!=='excluded');
  if(hasMaintenance&&all.every(p=>p.vxOneCarePlaceholder&&!p.vxOneCareOffer?.touched&&!p.v52ManualPrice&&!p.vxCatalogTouched)){
   const ids=new Set(all.map(p=>String(p.id)));
   v34Deal.products=v34Deal.products.filter(p=>!ids.has(String(p.id)));
   for(const tier of V38_TIERS)v38Packages[tier]=(v38Packages[tier]||[]).filter(id=>!ids.has(String(id)));
   return null;
  }
  let selected=choose(candidates);
  if(!selected){`);
  let program = removeOuterClosingTags(installUsedCoverageMountHook(installDealerDirectorySource(installDarwinTotalColumns(template))).replace(opener, 'v38Manager=globalThis.VXManagerTabs.openManagerSurface();').replace(emptyOffer, emptyConfiguredOffer).replace(initialRead, initialRead + '\n  ' + earlyVINRecovery));
  const firstScript = program.search(/<script\b/i);
  if (firstScript < 0) throw new Error('Protected program has no application scripts');
  const bootStyle = '<style id="vxControllerBootStyles" data-vx-controller-only>body{visibility:hidden}body.vx-controller-root{visibility:visible}</style>';
  program = program.slice(0, firstScript) + bootStyle + inlineScript('vxWorkspaceRole', 'globalThis.VXWorkspaceRole=' + JSON.stringify(owner === true ? 'owner' : 'member') + ';') + inlineScript('vxHostedAccountStorage', accountStorage) + inlineScript('vxHostedStoreDirectory', storeDirectory) + program.slice(firstScript);
  program += inlineScript('vxManagerTabsIntegration', managerTabs);
  program += inlineScript('vxProtectionDefaultsIntegration', protectionDefaults);
  program += inlineScript('vxProductKnowledgeIntegration', productKnowledge);
  program += inlineScript('vxMaintenancePresentationIntegration', maintenancePresentation);
  program += inlineScript('vxProtectionTaxRules', protectionTaxRules);
  program += inlineScript('vxProtectionTaxIntegration', protectionTax);
  if (darwinReference) program += inlineScript('vxDarwinReferenceIntegration', darwinReference);
  program += inlineScript('vxVehicleWorkflowIntegration', vehicleWorkflow);
  program += inlineScript('vxVinCaptureIntegration', vinCapture);
  program += inlineScript('vxCustomerPersonalizationIntegration', customerPersonalization);
  program += inlineScript('vxGroup1LogoIntegration', group1Logo);
  program += inlineScript('vxDealershipBrandingIntegration', dealershipBranding);
  program += inlineScript('vxDealershipWorkflowIntegration', dealershipWorkflow);
  program += inlineScript('vxUsedCoverageIntegration', usedCoverage);
  program += inlineScript('vxVehiclePhotoIntegration', vehiclePhoto);
  program += inlineScript('vxVehiclePhotoLibraryIntegration', vehiclePhotoLibrary);
  program += inlineScript('vxBundledVehicleMedia',
    'globalThis.VXVehicleMediaCatalog=' + JSON.stringify(oemVehicleImages.filter(item => item.sampleTrim)).replace(/</g, '\\u003c') + ';');
  program += inlineScript('vxVehiclePhotoResolverIntegration', vehiclePhotoResolver);
  program += inlineScript('vxVehiclePhotoBlendIntegration', vehiclePhotoBlend);
  program += inlineScript('vxOpeningCoverIntegration', openingCover);
  program += inlineScript('vxPresentationHeaderIntegration', presentationHeader);
  program += inlineScript('vxCustomerThemeIntegration', customerTheme);
  if (productAvailability) program += inlineScript('vxProductAvailabilityIntegration', productAvailability);
  if (capturedPayment) program += inlineScript('vxCapturedPaymentIntegration', capturedPayment);
  if (queueCompactBridge) program += inlineScript('vxQueueCompactBridgeIntegration', queueCompactBridge);
  program += inlineScript('vxQueueEmbeddedIntegration', queueEmbedded);
  program += inlineScript('vxQueueAlertIntegration', queueManager);
  if (owner === true) {
    program += inlineScript('vxOwnerWorkspaceReady', ownerWorkspaceReady);
  }
  program += inlineScript('vxCustomerWindowIntegration', customerWindow);
  program += inlineScript('vxControllerMainIntegration', controllerMain);
  program += inlineScript('vxManagerLayoutIntegration', managerLayout);
  if (managerCommand) program += inlineScript('vxManagerCommandIntegration', managerCommand);
  if (workspaceTheme) program += inlineScript('vxWorkspaceThemeIntegration', workspaceTheme);
  if (privateContactResolver) program += inlineScript('vxPrivateContactResolverIntegration', privateContactResolver);
  if (privateContactsUI) program += inlineScript('vxPrivateContactsIntegration', privateContactsUI);
  if (managerReleases) program += inlineScript('vxManagerReleaseIntegration', managerReleases);
  program = program.replace(/(<meta\s+name=["']vinoryx-build["']\s+content=["'])[^"']+/i, (_, prefix) => prefix + hostedRelease + ' / 2026-11-21');
  program += '\n<script id="vxManagerWorkflow" type="module" src="/manager-workflow.js"></script>';
  return withIphoneAppHead(installScreenshotLifecycle(program) + '\n</body>\n</html>\n');
}

export function createHostedProgramLoader({ sealed, secret, queueManager, queueEmbedded, accountStorage, storeDirectory, managerTabs, protectionDefaults, productKnowledge, maintenancePresentation, protectionTaxRules, protectionTax, vehicleWorkflow, vinCapture, customerPersonalization, group1Logo, dealershipBranding, dealershipWorkflow, usedCoverage, vehiclePhoto, vehiclePhotoLibrary, vehiclePhotoResolver, vehiclePhotoBlend, openingCover, presentationHeader, customerTheme, customerWindow, controllerMain, managerLayout, managerWorkspace, workspaceTheme, queueCompactBridge, productAvailability, capturedPayment, privateContactResolver, privateContactsUI, managerReleases, managerCommand, darwinReference }) {
  const load = async ({ request, owner }) => {
    const plaintext = await unlockProgram(sealed, secret);
    const program = composeHostedProgram(plaintext, { owner, queueManager, queueEmbedded, accountStorage, storeDirectory, managerTabs, protectionDefaults, productKnowledge, maintenancePresentation, protectionTaxRules, protectionTax, vehicleWorkflow, vinCapture, customerPersonalization, group1Logo, dealershipBranding, dealershipWorkflow, usedCoverage, vehiclePhoto, vehiclePhotoLibrary, vehiclePhotoResolver, vehiclePhotoBlend, openingCover, presentationHeader, customerTheme, customerWindow, controllerMain, managerLayout, managerWorkspace, workspaceTheme, queueCompactBridge, productAvailability, capturedPayment, privateContactResolver, privateContactsUI, managerReleases, managerCommand, darwinReference });
    return personalizedProgram(program, request.headers.get('oai-authenticated-user-id'));
  };
  // The portal checks availability after determining membership. A missing new
  // release key fails closed; it never falls back to the older protected asset.
  load.available = () => {
    if (typeof secret !== 'string' || typeof sealed !== 'string' || !sealed.trim()) return false;
    try { return atob(secret).length === 32; } catch { return false; }
  };
  load.queue = async ({ request }) => {
    const namespace = await accountNamespace(request.headers.get('oai-authenticated-user-id'));
    const encoded = queueEmbedded?.match(/const encoded='([^']+)'/)?.[1];
    if (!encoded) throw new Error('Queue Alert unavailable');
    const document = new TextDecoder().decode(Uint8Array.from(atob(encoded), character => character.charCodeAt(0)));
    return new Response(document.replaceAll('__QUEUE_ACCOUNT_NAMESPACE__', namespace), {
      headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'private, no-store' }
    });
  };
  load.download = load;
  load.release = hostedRelease;
  return load;
}
