/* Manager-only appearance. A theme change updates attributes and CSS in place;
 * no renderer, capture session, audio element or customer slide is restarted. */
(function vinoryxWorkspaceTheme() {
  'use strict';
  if (globalThis.VXWorkspaceTheme) return;
  const key = 'vinoryx.workspace.theme.v1';
  let current = 'dark';
  try { if (localStorage.getItem(key) === 'light') current = 'light'; } catch (_) {}
  const css = `
body[data-vx-theme]{--vx-theme-bg:#171c23;--vx-theme-panel:#222830;--vx-theme-field:#19212b;--vx-theme-text:#e4e9ef;--vx-theme-muted:#b6c1ce;--vx-theme-border:#526171;--vx-theme-accent:#8bb8d9;--vx-theme-selected:#344c62;--vx-theme-error:#f1c3b3;--vx-theme-warn:#e5c890}
body[data-vx-theme=light]{--vx-theme-bg:#edf1f5;--vx-theme-panel:#f5f7fa;--vx-theme-field:#fff;--vx-theme-text:#223447;--vx-theme-muted:#4a6178;--vx-theme-border:#a4b3c2;--vx-theme-accent:#326b9b;--vx-theme-selected:#dce8f3;--vx-theme-error:#a52427;--vx-theme-warn:#7b4a05}
#vxManagerPreferences{grid-area:setting;justify-self:end;display:flex;align-items:center;justify-content:flex-end;flex-wrap:wrap;gap:6px 12px;min-width:0}
#vxManagerMore #vxManagerPreferences{grid-area:auto;justify-self:stretch;justify-content:flex-start;align-items:stretch;flex-direction:column;gap:8px;padding:8px 4px 4px;border-top:1px solid var(--vx-theme-border)}
#vxWorkspaceThemeSwitch{display:inline-flex;align-items:center;gap:2px;flex:0 0 auto;margin:0;padding:2px;border:1px solid var(--vx-theme-border);border-radius:6px;background:var(--vx-theme-panel);color:var(--vx-theme-text)}
#vxManagerTopline>#vxWorkspaceThemeSwitch{grid-area:appearance;align-self:start;justify-self:end}
#vxWorkspaceThemeSwitch button{width:auto!important}
#vxWorkspaceThemeSwitch>span{font:500 11px/1.2 system-ui,sans-serif;padding:0 4px}
html body.vx-private #vxWorkspaceThemeSwitch button{min-height:26px!important;height:26px!important;padding:3px 7px!important;font-size:12px!important;border:1px solid transparent!important;background:transparent!important;color:var(--vx-theme-muted)!important;box-shadow:none!important}
html body.vx-private #vxWorkspaceThemeSwitch button[aria-checked=true]{background:var(--vx-theme-selected)!important;border-color:var(--vx-theme-accent)!important;color:var(--vx-theme-text)!important;box-shadow:none!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme]{color:var(--vx-theme-text)!important;--vx-organized-border:var(--vx-theme-border);--vx-organized-muted:var(--vx-theme-muted);--vx-desk-panel:var(--vx-theme-panel);--vx-desk-field:var(--vx-theme-field)}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme=light]{color-scheme:light;background:linear-gradient(135deg,#f4f7fa,#e7edf3)!important;scrollbar-color:#8093a7 #edf1f5}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme=light]>header{background:linear-gradient(120deg,#f8fafc,#dbe3eb)!important;border-color:#a1afbe!important;box-shadow:inset 0 2px #087bff,inset 0 -1px #b6c5d3,0 3px 12px #07213c12!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme=light] :is(h1,h2,h3,h4,strong,summary,label,.field,.fields>label,#vxManagerContext,#vxManagerBuild,#vxManagerLocation,#vxManagerLocation label,#vxManagerLocation .v49-dealbar,#vxDealDeskIdentity h1,.panel-head h2,.vx-polish-caption,.v45-term-cell>label){color:var(--vx-theme-text)!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme=light] :is(.sub,.foot,small,p,.v59-product-help,.vx-cpo-note,.vx-wr-meta,.vx-wr-foot,.vx-wr-status,.vx-store-region,#vxOrderToolbar,#vxManagerRecoveryNote,#vxCustomerWindowStatus,#vxDealSessionStatus,#v41ManagerMessage,#vxHeaderStatus,#vxManagerWaiting p){color:var(--vx-theme-muted)!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme=light] :is(button,summary,.vx-more-items>summary,#vxManagerMore>summary,#vxManagerWorkspaceToolbar a){background:linear-gradient(#fff,#e6edf4)!important;border-color:var(--vx-theme-border)!important;color:#122c42!important;box-shadow:inset 0 1px #fff!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme=light] :is(button,summary,a):hover:not(:disabled){border-color:#087bff!important;background:#e6f3ff!important;color:#063f82!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme=light] :is(input:not([type=checkbox]):not([type=radio]):not([type=file]),select,textarea),html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme=light] #v38ManagerProducts .p-row :is(input:not([type=checkbox]):not([type=radio]),select,textarea),html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme=light]>header #vxManagerLocation #vxManagerDealershipName #vxQuickStoreSearch{background:#fff!important;color:#07101b!important;border-color:#9fb0c2!important;box-shadow:inset 0 1px 2px #07213c0d!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme=light]>header #vxManagerTopline #vxManagerLocation :is(input,select,textarea){background:#fff!important;color:#07101b!important;border-color:#9fb0c2!important;box-shadow:inset 0 1px 2px #07213c0d!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme=light]>header #vxDealDeskIdentity #vxManagerContext,html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme=light]>header #vxHeaderStatus :is(#vxDealSessionStatus,#v41ManagerMessage,.v49-deal-status){color:var(--vx-theme-muted)!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme=light] :is(input,textarea)::placeholder{color:#5c7083!important;opacity:1}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme=light] :is(input,select,textarea,button):disabled{color:#647588!important;background:#e7edf3!important;border-color:#c2ccd7!important;opacity:.72!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme=light] :is(.panel,.v43-manager-fold,.vx-wr,#v59MondayProducts,#vxCustomerControls,#vxUnifiedVehicle,#vxCPOControls,#v59MondayFinance,#vxDealerIdentityPanel,#vxReferenceTools,dialog,#vxManagerWorkspace,#vxManagerMore>.vx-more-items,#vxQuickStoreResults,#vxManagerStoreResults,#vxManagerDealerResults,[data-vx-dealer-results]){background:#f8fafc!important;border-color:#acbac8!important;color:#07101b!important;box-shadow:inset 0 1px #fff,0 3px 12px #132d4810!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme=light] :is(#v46ManagerPayments,#vxManagerSectionNav,#vxManagerWorkspace .vx-workspace-head,#vxManagerWorkspace .vx-workspace-tabs,#vxManagerWaiting,#vxManagerDetailsColumn>details>summary,#v59MondayRestore>summary,#v59MondayAdd>summary,#v59MondayProductHelp>summary,#vxManagerRecoveryFold>summary){background:linear-gradient(120deg,#f9fbfd,#e0e8ef)!important;border-color:#a4b4c4!important;color:#10283d!important;box-shadow:inset 0 -1px #087bff44!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme=light] #v46ManagerPayments :is(span,strong){color:#10283d!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme=light] #v38ManagerProducts .p-row{background:#f4f7fa!important;color:var(--vx-theme-text)!important;border-color:#b7c5d3!important;box-shadow:inset 0 1px #fff!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme=light] :is(.vx-unlimited-choice,.p-plan,#vxManagerRecoveryFold,#vxCoverageRecovery,#vxRemovedProducts,#vxLimitedPowertrain,#vxVscRecovery .vx-vsc-check,#v59MondayRestore,#v59MondayAdd,#v59MondayProductHelp,.v47-tax-panel,#vxFollowupLists li){background:#edf3f8!important;color:#1b354b!important;border-color:#aabccd!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme=light] :is(#vxManagerSectionNav button,#vxManagerWorkspaceToolbar a,#vxManagerWorkspaceToolbar button){color:#1b354b!important;background:#edf3f8!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme=light] :is(#vxManagerSectionNav button[aria-current=location],#v46ModeButtons button.active,#vxManagerWorkspace .vx-workspace-tabs button[aria-selected=true],#v38ManagerProducts .p-row label.vx-check-hit:has(input:checked)){background:#dceeff!important;color:#053f7c!important;border-color:#087bff!important;box-shadow:inset 0 -2px #087bff!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme=light] #v38ManagerProducts .p-row label.vx-check-hit{background:#fff!important;color:#264258!important;border-color:#bac9d6!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme=light] :is(#v38ShowSlides,#vxFollowupSave,#vxManagerWaiting button:first-child){background:linear-gradient(#1686ef,#0866c8)!important;color:white!important;border-color:#087bff!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme=light] #vxCameraSpace .vx-meeting-tile{background:linear-gradient(145deg,#eaf0f5,#d3dee8)!important;color:#244156!important;border-color:#94a9ba!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme=light] :is(.warning,#v52Audit,#vxImportDecision){background:#fff8e9!important;border-color:#bd9b57!important;color:#663d09!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme=light] :is([aria-invalid=true],[data-error=true]){border-color:#b9232e!important;outline-color:#b9232e!important;color:#a11b26!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme=light] :is(button,input,select,textarea,summary,[tabindex]):focus-visible{outline:2px solid #087bff!important;outline-offset:2px!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme=light] a{color:#075fb8!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme=light] :is(.vx-wr-entry thead,.vx-wr-source blockquote){background:#edf2f7!important;color:#294b65!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme] #vxDealSessionStatus[data-error=true]{color:var(--vx-theme-error)!important}
html body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerPreferences #vxMeetingSetting{font-size:12px!important;gap:5px}
html body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerPreferences #vxCameraMode{min-height:32px!important;height:32px!important;padding:4px 6px!important;font-size:12px!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme=light]>header{background:#f4f7fa!important;box-shadow:inset 0 2px #b74859!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme=light] :is(button,summary,.vx-more-items>summary,#vxManagerMore>summary,#vxManagerWorkspaceToolbar a){background:#e8eef4!important;box-shadow:none!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme=light] :is(#v46ManagerPayments,#vxManagerSectionNav,#vxManagerWorkspace .vx-workspace-head,#vxManagerWorkspace .vx-workspace-tabs,#vxManagerDetailsColumn>details>summary,#v59MondayRestore>summary,#v59MondayAdd>summary,#v59MondayProductHelp>summary,#vxManagerRecoveryFold>summary){background:#e8eef4!important;box-shadow:none!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme=light] :is(.panel,.v43-manager-fold,.vx-wr,#v59MondayProducts,#vxCustomerControls,#vxUnifiedVehicle,#vxCPOControls,#v59MondayFinance,#vxDealerIdentityPanel,#vxReferenceTools,#vxManagerWorkspace,#v38ManagerProducts .p-row){box-shadow:none!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme=light] :is(#v38ShowSlides,#vxFollowupSave,#vxManagerWaiting button:first-child){background:#326b9b!important;border-color:#326b9b!important;color:#fff!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme=light] :is(#vxManagerSectionNav button[aria-current=location],#v46ModeButtons button.active,#vxManagerWorkspace .vx-workspace-tabs button[aria-selected=true],#v38ManagerProducts .p-row label.vx-check-hit:has(input:checked)){background:#dce8f3!important;border-color:#6e92b2!important;box-shadow:none!important}
/* Shared showroom direction. Appearance only; the compact workspace geometry,
   import controls, live queue, media and native editors keep their own layout. */
body[data-vx-theme]{--vx-theme-bg:#0d1014;--vx-theme-panel:#181d23;--vx-theme-field:#10151b;--vx-theme-text:#f2f5f8;--vx-theme-muted:#b5c0cc;--vx-theme-border:#46515e;--vx-theme-accent:#92d3e8;--vx-theme-selected:#243a45;--vx-theme-surface:#20272f;--vx-theme-hover:#2a3540;--vx-theme-primary:#edf3f6;--vx-theme-on-primary:#14212b}
body[data-vx-theme=light]{--vx-theme-bg:#edf0f3;--vx-theme-panel:#fff;--vx-theme-field:#f9fafb;--vx-theme-text:#18232e;--vx-theme-muted:#52616f;--vx-theme-border:#bcc7d1;--vx-theme-accent:#176684;--vx-theme-selected:#e2f0f6;--vx-theme-surface:#f1f4f6;--vx-theme-hover:#e5edf2;--vx-theme-primary:#17232f;--vx-theme-on-primary:#fff}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme]{background:var(--vx-theme-bg)!important;color:var(--vx-theme-text)!important;--vx-desk-base:var(--vx-theme-bg);--vx-desk-panel:var(--vx-theme-panel);--vx-desk-field:var(--vx-theme-field);--vx-organized-border:var(--vx-theme-border);--vx-organized-muted:var(--vx-theme-muted);--vx-desk-blue:var(--vx-theme-accent);font-family:system-ui,-apple-system,"Segoe UI Variable","Segoe UI",Arial,sans-serif!important;scrollbar-color:var(--vx-theme-border) var(--vx-theme-bg)}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme]>header{background:var(--vx-theme-panel)!important;border-color:var(--vx-theme-border)!important;border-radius:10px 10px 0 0!important;box-shadow:inset 0 1px 0 var(--vx-theme-accent)!important}
/* Satin finish for the Manager header in each appearance mode. */
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme=dark]>header{
  background:linear-gradient(115deg,#242d37,#181d23 52%,#1d2630)!important;
  box-shadow:inset 0 1px 0 #92d3e8,inset 0 -1px 0 #ffffff0c!important;
}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme=light]>header{
  background:linear-gradient(115deg,#fff,#eef2f5 58%,#e1e8ee)!important;
  box-shadow:inset 0 1px 0 var(--vx-theme-accent),inset 0 -1px 0 #112a4214!important;
}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme] #vxDealDeskIdentity h1{color:var(--vx-theme-text)!important;letter-spacing:-.025em;font-weight:600!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme] :is(h2,h3,h4,strong,summary,label,.field,.fields>label,#vxManagerLocation,#vxManagerLocation label,#vxManagerLocation .v49-dealbar,.panel-head h2,.vx-polish-caption,.v45-term-cell>label){color:var(--vx-theme-text)!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme] :is(.sub,.foot,small,p,.v59-product-help,.vx-cpo-note,.vx-wr-meta,.vx-wr-foot,.vx-wr-status,.vx-store-region,#vxOrderToolbar,#vxManagerBuild,#vxManagerContext,#vxManagerRecoveryNote,#vxCustomerWindowStatus,#vxDealSessionStatus,#v41ManagerMessage,#vxHeaderStatus,#vxManagerWaiting p){color:var(--vx-theme-muted)!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme]>header #vxDealDeskIdentity #vxManagerContext,html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme]>header #vxHeaderStatus :is(#vxDealSessionStatus,#v41ManagerMessage,.v49-deal-status){color:var(--vx-theme-muted)!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme] :is(button,summary,.vx-more-items>summary,#vxManagerMore>summary,#vxManagerWorkspaceToolbar a){background:var(--vx-theme-surface)!important;color:var(--vx-theme-text)!important;border-color:var(--vx-theme-border)!important;border-radius:6px!important;box-shadow:none!important;text-shadow:none!important;transition:background-color .2s ease,border-color .2s ease,color .2s ease}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme] :is(button,summary,a):hover:not(:disabled){background:var(--vx-theme-hover)!important;border-color:var(--vx-theme-accent)!important;color:var(--vx-theme-text)!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme] :is(input:not([type=checkbox]):not([type=radio]):not([type=file]),select,textarea),html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme] #v38ManagerProducts .p-row :is(input:not([type=checkbox]):not([type=radio]):not([type=file]),select,textarea),html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme]>header #vxManagerLocation #vxManagerDealershipName #vxQuickStoreSearch,html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme]>header #vxManagerTopline #vxManagerLocation :is(input,select,textarea){background:var(--vx-theme-field)!important;color:var(--vx-theme-text)!important;border-color:var(--vx-theme-border)!important;border-radius:5px!important;box-shadow:none!important;font-variant-numeric:tabular-nums}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme] :is(input,textarea)::placeholder{color:var(--vx-theme-muted)!important;opacity:1}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme] input:is([type=checkbox],[type=radio]){accent-color:var(--vx-theme-accent)!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme] :is(button,input,select,textarea,summary,[tabindex]):focus-visible{outline:2px solid var(--vx-theme-accent)!important;outline-offset:2px!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme] :is(input,select,textarea):focus{border-color:var(--vx-theme-accent)!important;box-shadow:none!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme] :is(.panel,.v43-manager-fold,.vx-wr,#v59MondayProducts,#vxCustomerControls,#vxUnifiedVehicle,#vxCPOControls,#v59MondayFinance,#vxDealerIdentityPanel,#vxReferenceTools,dialog,#vxManagerWorkspace,#vxManagerMore>.vx-more-items,#vxQuickStoreResults,#vxManagerStoreResults,#vxManagerDealerResults,[data-vx-dealer-results],#vxManagerHome){background:var(--vx-theme-panel)!important;color:var(--vx-theme-text)!important;border-color:var(--vx-theme-border)!important;border-radius:10px!important;box-shadow:none!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme] :is(#v46ManagerPayments,#vxManagerSectionNav,#vxManagerWorkspace .vx-workspace-head,#vxManagerWorkspace .vx-workspace-tabs,#vxManagerWaiting,#vxManagerDetailsColumn>details>summary,#v59MondayRestore>summary,#v59MondayAdd>summary,#v59MondayProductHelp>summary,#vxManagerRecoveryFold>summary){background:var(--vx-theme-surface)!important;color:var(--vx-theme-text)!important;border-color:var(--vx-theme-border)!important;box-shadow:none!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme] #vxManagerSectionNav{background:var(--vx-theme-panel)!important;border-color:var(--vx-theme-border)!important;border-radius:8px!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme] #vxManagerSectionNav :is(button,span){background:transparent!important;color:var(--vx-theme-muted)!important;border-color:transparent!important;box-shadow:none!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme] #v46ManagerPayments :is(span,strong){color:var(--vx-theme-text)!important;font-variant-numeric:tabular-nums;letter-spacing:-.01em}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme] #v38ManagerProducts .p-row{background:var(--vx-theme-field)!important;color:var(--vx-theme-text)!important;border-color:var(--vx-theme-border)!important;border-radius:7px!important;box-shadow:none!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme] #v38ManagerProducts .p-row:focus-within{border-color:var(--vx-theme-accent)!important;box-shadow:none!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme] #v38ManagerProducts .p-row label.vx-check-hit{background:var(--vx-theme-surface)!important;color:var(--vx-theme-muted)!important;border-color:var(--vx-theme-border)!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme] :is(#vxManagerSectionNav button[aria-current=location],#v46ModeButtons button.active,#vxManagerWorkspace .vx-workspace-tabs button[aria-selected=true],#v38ManagerProducts .p-row label.vx-check-hit:has(input:checked)){background:var(--vx-theme-selected)!important;color:var(--vx-theme-text)!important;border-color:var(--vx-theme-accent)!important;box-shadow:none!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme] :is(.vx-unlimited-choice,.p-plan,#vxManagerRecoveryFold,#vxCoverageRecovery,#vxRemovedProducts,#vxLimitedPowertrain,#vxVscRecovery .vx-vsc-check,#v59MondayRestore,#v59MondayAdd,#v59MondayProductHelp,.v47-tax-panel,#vxFollowupLists li){background:var(--vx-theme-surface)!important;color:var(--vx-theme-text)!important;border-color:var(--vx-theme-border)!important;box-shadow:none!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme] :is(.v59-vsc-fields,.v59-finance-advanced,#vxContactMore,#vxLeaseMore,#vxManagerWorkspaceToolbar,#v59MondayProducts .panel-head){border-color:var(--vx-theme-border)!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme] #vxCameraSpace .vx-meeting-tile{background:var(--vx-theme-field)!important;color:var(--vx-theme-muted)!important;border-color:var(--vx-theme-border)!important;border-radius:10px!important;box-shadow:none!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme]>header .bar #v38ShowSlides,html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme] :is(#vxFollowupSave,#vxManagerWaiting button:first-child,#vxHomeActions button:last-child){background:var(--vx-theme-primary)!important;color:var(--vx-theme-on-primary)!important;border-color:var(--vx-theme-primary)!important;box-shadow:none!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme]>header .bar #v38ShowSlides:hover:not(:disabled){background:var(--vx-theme-accent)!important;color:var(--vx-theme-on-primary)!important;border-color:var(--vx-theme-accent)!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme]>header .bar #v38ShowMenu{background:var(--vx-theme-panel)!important;color:var(--vx-theme-text)!important;border-color:var(--vx-theme-border)!important;box-shadow:none!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme]>header :is(#vxManagerAudio,#vxVehiclePhotoQuick){background:transparent!important;color:var(--vx-theme-text)!important;border-color:var(--vx-theme-border)!important;box-shadow:none!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme] #vxWorkspaceThemeSwitch{background:var(--vx-theme-field);border-color:var(--vx-theme-border);border-radius:7px}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme] #vxWorkspaceThemeSwitch button{background:transparent!important;color:var(--vx-theme-muted)!important;border-color:transparent!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme] #vxWorkspaceThemeSwitch button[aria-checked=true]{background:var(--vx-theme-selected)!important;color:var(--vx-theme-text)!important;border-color:var(--vx-theme-accent)!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme] :is(input,select,textarea,button):disabled{color:var(--vx-theme-muted)!important;background:var(--vx-theme-surface)!important;border-color:var(--vx-theme-border)!important;opacity:.55!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme] a{color:var(--vx-theme-accent)!important}
html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme] :is([aria-invalid=true],[data-error=true],#vxDealSessionStatus[data-error=true],#vxFollowupMessage[data-error=true]){border-color:var(--vx-theme-error)!important;outline-color:var(--vx-theme-error)!important;color:var(--vx-theme-error)!important}
@media(max-width:760px),(max-height:760px) and (pointer:coarse){html.vx-phone-manager.vx-phone-active body.vx-private.vx-deal-desk.vx-manager-organized #vxWorkspaceThemeSwitch button{min-height:44px!important;height:auto!important;font-size:16px!important;padding:8px 14px!important}html.vx-phone-manager.vx-phone-active body.vx-private.vx-deal-desk.vx-manager-organized #vxWorkspaceThemeSwitch>span{font-size:14px}}
@media(prefers-reduced-motion:reduce){html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme] :is(button,summary,a){transition:none!important}}
@media(forced-colors:active){html body.vx-private.vx-deal-desk.vx-manager-organized[data-vx-theme]{--vx-theme-bg:Canvas;--vx-theme-panel:Canvas;--vx-theme-field:Canvas;--vx-theme-text:CanvasText;--vx-theme-muted:CanvasText;--vx-theme-border:ButtonText;--vx-theme-accent:Highlight;--vx-theme-selected:Canvas;--vx-theme-surface:Canvas;--vx-theme-hover:Canvas;--vx-theme-primary:ButtonFace;--vx-theme-on-primary:ButtonText}}
@media(max-width:1500px){#vxWorkspaceThemeSwitch>span{display:none}}
@media(max-width:1000px){#vxManagerPreferences{gap:5px;justify-content:flex-start}}
html.vx-meeting-fixed body.vx-private.vx-deal-desk.vx-meeting-narrow #vxManagerPreferences{justify-self:start;justify-content:flex-start}
`;
  function manager() { try { return typeof v38Manager !== 'undefined' && v38Manager && !v38Manager.closed ? v38Manager.document : null; } catch (_) { return null; } }
  function apply(doc) {
    if (!doc?.body) return;
    doc.body.dataset.vxTheme = current;
    if (doc === document) return;
    if (!doc.getElementById('vxWorkspaceThemeStyles')) { const style = doc.createElement('style'); style.id = 'vxWorkspaceThemeStyles'; style.textContent = css; doc.head.append(style); }
    for (const button of doc.querySelectorAll('[data-vx-theme-choice]')) {
      const selected = button.dataset.vxThemeChoice === current;
      button.setAttribute('aria-checked', String(selected));
      button.tabIndex = selected ? 0 : -1;
    }
  }
  function emit(doc) {
    const win = doc?.defaultView || globalThis;
    try { win.dispatchEvent(new win.CustomEvent('vinoryx-theme-change', {detail:{theme:current}})); } catch (_) {}
  }
  function set(theme) {
    if (!['light','dark'].includes(theme)) return current;
    const changed = current !== theme;
    current = theme;
    try { localStorage.setItem(key, current); } catch (_) {}
    apply(document); const doc = manager(); apply(doc);
    if (changed) { emit(document); if (doc !== document) emit(doc); }
    return current;
  }
  function mount() {
    const doc = manager(); apply(document); if (!doc?.body) return;
    apply(doc);
    try { doc.defaultView.VXWorkspaceTheme = api; } catch (_) {}
    const top = doc.getElementById('vxManagerTopline') || doc.querySelector('header');
    if (!top) return;
    const target = doc.querySelector('#vxManagerMore .vx-more-items') || top;
    const focused = doc.activeElement;
    const focusInPreferences = focused?.closest?.('#vxManagerPreferences,#vxMeetingSetting,#vxWorkspaceThemeSwitch');
    let moved = false;
    let preferences = doc.getElementById('vxManagerPreferences');
    if (!preferences) { preferences = doc.createElement('div'); preferences.id = 'vxManagerPreferences'; }
    if (preferences.parentElement !== target) { target.append(preferences); moved = true; }
    const meeting = doc.getElementById('vxMeetingSetting');
    const meetingHome = doc.getElementById('vxMeetingQuick') || preferences;
    if (meeting && meeting.parentElement !== meetingHome) { meetingHome.prepend(meeting); moved = true; }
    const restoreFocus = () => {
      if (!moved || !focusInPreferences) return;
      const menu = focused.closest?.('#vxManagerMore'); if (menu) menu.open = true;
      focused?.focus?.({preventScroll:true});
    };
    const existing = doc.getElementById('vxWorkspaceThemeSwitch');
    if (existing) {
      if (existing.parentElement !== top) { top.append(existing); moved = true; }
      restoreFocus(); return;
    }
    const group = doc.createElement('div'); group.id = 'vxWorkspaceThemeSwitch'; group.setAttribute('role','radiogroup'); group.setAttribute('aria-label','Manager workspace appearance');
    const label = doc.createElement('span'); label.textContent = 'Appearance'; group.append(label);
    for (const theme of ['light','dark']) {
      const button = doc.createElement('button'); button.type = 'button'; button.dataset.vxThemeChoice = theme; button.setAttribute('role','radio'); button.tabIndex = theme === current ? 0 : -1; button.setAttribute('aria-checked',String(theme === current)); button.textContent = theme === 'light' ? 'Light' : 'Dark';
      button.addEventListener('click', () => set(theme)); group.append(button);
    }
    group.addEventListener('keydown', event => {if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;event.preventDefault();set(current === 'light' ? 'dark' : 'light');group.querySelector('[data-vx-theme-choice="'+current+'"]')?.focus();});
    top.append(group);
    restoreFocus();
  }
  const api = Object.freeze({get:() => current, set, mount, apply});
  globalThis.VXWorkspaceTheme = api;
  for (const name of ['v38OpenManager','v38RenderManager']) { const previous = globalThis[name]; if (typeof previous === 'function') globalThis[name] = function(...args) {const result=previous.apply(this,args);mount();return result;}; }
  mount();
})();
