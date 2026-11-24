/* Draft on R5.10.25: restore the reviewed compact Manager with live details at right. */
(function vinoryxManagerLayout() {
  'use strict';
  if (globalThis.VXManagerLayout) { globalThis.VXManagerLayout.mount(); return; }
  const views = new WeakMap();
  let expandedProduct = null;
  const sections = [
    ['Products', 'v59MondayProducts'], ['Finance', 'v59MondayFinance'],
    ['Customer', 'vxCustomerControls'], ['Vehicle', 'vxUnifiedVehicle'],
    ['Home', 'vxManagerHome'], ['CPO', 'vxCPOControls'],
    ['Dealership', 'vxDealerIdentityPanel'], ['Reference', 'vxReferenceTools'],
  ];
  const css = `
    body.vx-private.vx-deal-desk.vx-manager-organized{--vx-organized-border:#405267;--vx-organized-muted:#b9cadd}
    html.vx-meeting-fixed:has(body.vx-private.vx-manager-organized){height:100%;overflow:clip!important;overscroll-behavior:none}
    html.vx-meeting-fixed body.vx-private.vx-deal-desk.vx-manager-organized{height:100dvh!important;max-height:100dvh!important;box-sizing:border-box!important;overflow:clip!important;overscroll-behavior:none}
    html.vx-meeting-fixed body.vx-private.vx-deal-desk.vx-manager-organized>main.vx-commercial-layout{height:auto!important;max-height:none!important;min-height:0!important;align-self:stretch!important;box-sizing:border-box!important;overflow:auto!important;overscroll-behavior:contain;overflow-anchor:none}
    html body.vx-private.vx-deal-desk.vx-manager-organized>header{padding:9px 12px 8px!important;justify-content:flex-start!important}
    html body.vx-private.vx-deal-desk.vx-manager-organized>header #vxManagerTopline{gap:7px 10px!important;margin-bottom:7px!important}
    html.vx-meeting-fixed body.vx-private.vx-deal-desk.vx-manager-organized>header #vxManagerTopline{grid-template-columns:minmax(0,1fr) auto!important;grid-template-areas:"identity appearance" "location location"!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxDealDeskIdentity h1{font-size:17px!important;line-height:1.25!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerContext{font-size:12px!important;line-height:1.3!important}
    html body.vx-private.vx-deal-desk.vx-manager-organized>header #vxManagerLocation{gap:6px!important}
    html body.vx-private.vx-deal-desk.vx-manager-organized>header #vxManagerLocation .v49-dealbar{gap:5px!important}
    html body.vx-private.vx-deal-desk.vx-manager-organized>header #vxManagerLocation .v49-dealbar>*{margin-left:0!important}
    html body.vx-private.vx-deal-desk.vx-manager-organized>header .bar{
      display:grid!important;grid-template-columns:minmax(0,1fr) auto auto auto!important;
      grid-template-areas:"capture launch menu more";align-items:center!important;gap:6px!important;padding-top:7px!important
    }
    html body.vx-private.vx-deal-desk.vx-manager-organized>header .bar #vxManagerCapture{grid-area:capture!important;display:flex!important;gap:5px!important;width:auto!important;margin:0!important;min-width:0;flex-wrap:wrap!important}
    html body.vx-private.vx-deal-desk.vx-manager-organized>header .bar #v38ShowSlides{grid-area:launch!important}
    html body.vx-private.vx-deal-desk.vx-manager-organized>header .bar #v38ShowMenu{grid-area:menu!important}
    html body.vx-private.vx-deal-desk.vx-manager-organized>header .bar #vxManagerMore{grid-area:more!important;justify-self:end!important;width:auto!important;min-width:0!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerCapture>button+button{margin-left:0!important}
    html body.vx-private.vx-deal-desk.vx-manager-organized>header .bar :is(button,summary){padding:5px 8px!important;white-space:nowrap!important;font-size:12px!important;line-height:18px!important;height:32px!important;min-height:32px!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerMore>.vx-more-items{width:248px!important;max-width:calc(100vw - 32px)!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerMore>.vx-more-items>*{min-width:0!important;max-width:100%!important;box-sizing:border-box!important}
    html body.vx-private.vx-deal-desk.vx-manager-organized>header #vxManagerMore .vx-more-items summary{height:auto!important;white-space:normal!important}
    html body.vx-private.vx-deal-desk.vx-manager-organized>header #vxManagerMore .vx-more-items button{height:auto!important;min-height:32px!important;white-space:normal!important}
    html body.vx-private.vx-deal-desk.vx-manager-organized>header #vxManagerMore #vxMeetingSetting{grid-area:auto!important;justify-self:stretch!important;justify-content:space-between!important;width:100%!important}
    html.vx-phone-manager.vx-phone-active body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerMore #vxMeetingSetting{display:none!important}
    html body.vx-private.vx-deal-desk.vx-manager-organized>header>#vxVehiclePhotoQuick{gap:5px 7px!important;margin-top:5px!important;padding:0!important;min-width:0!important;max-width:100%!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxHeaderStatus{margin-top:4px!important;display:flex;flex-wrap:wrap;gap:2px 10px}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxHeaderNavigation{gap:6px!important;margin-top:5px!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxHeaderNavigation .v39-pad{padding:3px!important;gap:4px!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxHeaderNavigation :is(button,select){height:30px!important;min-height:30px!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxCustomerWindowStatus{margin-top:4px!important;line-height:1.3!important;font-size:12px!important}
    html body.vx-private.vx-deal-desk.vx-manager-organized #v46ManagerPayments{padding:6px 12px!important;row-gap:5px!important;align-content:flex-start!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerWorkspaceToolbar{padding-top:5px!important;gap:6px!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerWorkspaceToolbar :is(button,a){min-height:30px!important;padding:5px 9px!important}
    body.vx-private.vx-deal-desk.vx-manager-organized main.vx-commercial-layout{gap:9px 12px!important;padding:9px 12px 12px!important;scroll-padding-top:calc(var(--vx-manager-nav-height,41px) + 8px)}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerSectionNav{
      grid-area:sections!important;grid-column:1/-1!important;order:-2!important;position:sticky;top:var(--vx-manager-jump-top,0px);z-index:25;
      display:flex;align-items:center;flex-wrap:wrap;gap:4px;padding:5px 7px;margin:0;min-width:0;
      border:1px solid var(--vx-organized-border);border-radius:7px;background:#172534;box-shadow:0 2px 8px #0002
    }
    body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerSectionNav>span{font:600 11px/1.3 Arial,sans-serif;color:var(--vx-organized-muted);padding:0 7px 0 2px}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerSectionNav button{font:600 12px/1.3 Arial,sans-serif;min-height:29px;padding:5px 12px;margin:0;border:1px solid transparent;border-radius:5px;background:transparent;color:#dce9f6;white-space:nowrap}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerSectionNav button:hover{background:#263e54;border-color:#587691}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerSectionNav button[aria-current=location]{background:#294d6a;border-color:#668da9;color:#fff}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerSectionNav button:disabled{opacity:.5}
    body.vx-private.vx-deal-desk.vx-manager-organized :is(#v59MondayProducts,#vxCustomerControls,#vxUnifiedVehicle,#vxCPOControls,#v59MondayFinance,#vxDealerIdentityPanel,#vxReferenceTools){scroll-margin-top:calc(var(--vx-manager-jump-top,0px) + var(--vx-manager-nav-height,41px) + 8px)}
    html.vx-meeting-fixed body.vx-private.vx-deal-desk.vx-manager-organized :is(#v59MondayProducts,#vxCustomerControls,#vxUnifiedVehicle,#vxCPOControls,#v59MondayFinance,#vxDealerIdentityPanel,#vxReferenceTools){scroll-margin-top:0}
    body.vx-private.vx-deal-desk.vx-manager-organized :is(button,input,select,summary,[tabindex]):focus-visible{outline:2px solid #92ccf6;outline-offset:2px}
    body.vx-private.vx-deal-desk.vx-manager-organized #v59MondayProducts{padding:9px!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #v59MondayProducts .panel-head{margin-bottom:6px!important;padding-bottom:6px!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxOrderToolbar{margin:5px 0 7px!important;gap:7px!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxOrderToolbar button{min-height:29px!important;padding:4px 8px!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #v38ManagerProducts{gap:7px!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #v38ManagerProducts .p-row{padding:8px!important;gap:6px!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #v38ManagerProducts .p-name>input{font-size:13px!important;font-weight:600!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #v38ManagerProducts .p-row .v59-vsc-fields.vx-vsc-compact:has(>.vx-vsc-quick)>.v45-term-cell,
    body.vx-private.vx-deal-desk.vx-manager-organized #v38ManagerProducts .p-row .v59-vsc-fields.vx-vsc-compact:has(>.vx-vsc-quick)>label:not(:has([data-v59-vsc-key="plandeductible"],[data-v38-edit="deductible"])),
    body.vx-private.vx-deal-desk.vx-manager-organized #v38ManagerProducts .p-row .v59-vsc-fields.vx-vsc-compact:has(>.vx-vsc-quick)>.vx-vsc-type{display:none!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #v38ManagerProducts .v59-vsc-fields.vx-vsc-compact{padding-top:5px!important;margin-top:0!important;gap:5px!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #v38ManagerProducts .vx-vsc-quick{gap:7px!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerRecoveryFold{margin:4px 0 8px;border:1px solid #52647a;border-radius:7px;background:#1b2a3b}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerRecoveryFold>summary{display:flex;align-items:center;flex-wrap:wrap;gap:5px 10px;cursor:pointer;padding:8px 10px;min-height:34px;font:600 12px/1.4 Arial,sans-serif;color:#e9f1fa}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerRecoveryFold>summary::before{content:'+';font-size:16px;font-weight:500;width:12px;text-align:center}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerRecoveryFold[open]>summary::before{content:'−'}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerRecoveryNote{font-size:11px;font-weight:400;color:var(--vx-organized-muted)}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerRecoveryFold>#vxCoverageRecovery{margin:0!important;padding:0 10px 7px!important;border:0!important;background:transparent!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerRecoveryFold>#vxCoverageRecovery>h3{display:none}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerRecoveryFold .vx-recovery-item{padding:7px 0!important;gap:5px 8px!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerRecoveryFold[hidden]{display:none!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerDetailsColumn{gap:8px!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerDetailsColumn>details>summary{padding:9px 10px!important}
    /* R5.10.28: matte controls for an all-day workspace. Brand detail stays
       restrained; the customer presentation keeps its independent theme. */
    body.vx-private.vx-deal-desk.vx-manager-organized{
      --vx-organized-border:#465361;--vx-organized-muted:#b6c1ce;
      --vx-desk-base:#171c23;--vx-desk-panel:#222830;--vx-desk-field:#19212b;
      --vx-desk-font:system-ui,-apple-system,"Segoe UI Variable","Segoe UI",Arial,sans-serif;
      --vx-desk-blue:#8bb8d9;--vx-desk-red:#b74859;--vx-desk-carbon:#20262e;
      background:var(--vx-desk-base)!important;color:#e4e9ef!important;color-scheme:dark;
      font-family:var(--vx-desk-font)!important;scrollbar-color:#5e6b7a #171c23;scrollbar-width:thin
    }
    body.vx-private.vx-deal-desk.vx-manager-organized :is(button,input,select,textarea,summary,#vxManagerSectionNav>span,#vxDealDeskIdentity h1){font-family:var(--vx-desk-font)!important}
    html body.vx-private.vx-deal-desk.vx-manager-organized>header{
      background:#20262e!important;border-color:#465361!important;border-radius:8px 8px 0 0!important;
      box-shadow:inset 0 2px 0 var(--vx-desk-red)!important
    }
    body.vx-private.vx-deal-desk.vx-manager-organized #vxDealDeskIdentity h1{color:#eef2f6!important;letter-spacing:-.015em}
    body.vx-private.vx-deal-desk.vx-manager-organized :is(#vxManagerBuild,#vxManagerContext){color:#b6c1ce!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerLocation{color:#c7d1dc!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerLocation .v49-dealbar,
    body.vx-private.vx-deal-desk.vx-manager-organized>header .bar{border-color:#3d4956!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxCameraSpace{background:transparent!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxCameraSpace .vx-meeting-tile{
      background:#1b222b!important;border:1px solid #3e4b59!important;border-radius:8px!important;color:#adbac8!important;box-shadow:none!important
    }
    html body.vx-private.vx-deal-desk.vx-manager-organized #v46ManagerPayments{
      background:#242e39!important;border-color:#465361!important;box-shadow:none!important;color:#dce5ee!important
    }
    body.vx-private.vx-deal-desk.vx-manager-organized #v46ManagerPayments>span{color:#bcc9d7!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #v46CurrentAmount{color:#dce5ee!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #v46CurrentAmount strong{color:#edf2f7!important;font-variant-numeric:tabular-nums}
    body.vx-private.vx-deal-desk.vx-manager-organized :is(button,.vx-more-items>summary,#vxManagerMore>summary,#vxManagerWorkspaceToolbar a){
      background:#2b3541!important;border-color:#526171!important;color:#e0e7ef!important;
      border-radius:5px!important;box-shadow:none!important;text-shadow:none!important;font-weight:600!important
    }
    body.vx-private.vx-deal-desk.vx-manager-organized :is(button,#vxManagerMore>summary,#vxManagerWorkspaceToolbar a):hover:not(:disabled){
      background:#354453!important;border-color:#8098af!important;color:#f0f4f8!important
    }
    body.vx-private.vx-deal-desk.vx-manager-organized button:disabled{opacity:.5!important;box-shadow:none!important}
    body.vx-private.vx-deal-desk.vx-manager-organized :is(input:not([type=checkbox]):not([type=radio]):not([type=file]),select,textarea),
    body.vx-private.vx-deal-desk.vx-manager-organized #v38ManagerProducts .p-row :is(input:not([type=checkbox]):not([type=radio]):not([type=file]),select,textarea),
    html body.vx-private.vx-deal-desk.vx-manager-organized>header #vxManagerLocation #vxManagerDealershipName #vxQuickStoreSearch{
      background:var(--vx-desk-field)!important;border-color:#536273!important;color:#e6edf4!important;box-shadow:none!important
    }
    body.vx-private.vx-deal-desk.vx-manager-organized :is(input,textarea)::placeholder{color:#a5b3c2!important;opacity:1}
    body.vx-private.vx-deal-desk.vx-manager-organized :is(input,select,textarea):focus{border-color:#91b9d8!important;box-shadow:none!important}
    body.vx-private.vx-deal-desk.vx-manager-organized input:is([type=checkbox],[type=radio]){accent-color:#7aa8cd!important}
    body.vx-private.vx-deal-desk.vx-manager-organized :is(button,input,select,textarea,summary,[tabindex]):focus-visible{outline:2px solid #9fc6e7!important;outline-offset:2px!important}
    body.vx-private.vx-deal-desk.vx-manager-organized :is(#v59MondayProducts,#vxCustomerControls,#vxUnifiedVehicle,#vxCPOControls,#v59MondayFinance,#vxDealerIdentityPanel,#vxReferenceTools,.panel,.v43-manager-fold,.vx-wr){
      background:var(--vx-desk-panel)!important;border-color:#435160!important;box-shadow:none!important
    }
    body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerSectionNav{background:#232c36!important;border-color:#475665!important;border-radius:7px!important;box-shadow:none!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerSectionNav>span{color:#aebdcd!important;text-transform:none;letter-spacing:0}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerSectionNav button{background:transparent!important;border-color:transparent!important;box-shadow:none!important;color:#c4d0dd!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerSectionNav button:hover:not(:disabled){background:#304052!important;border-color:#61788d!important;color:#eef4fa!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerSectionNav button[aria-current=location]{background:#344c62!important;border-color:#7595b0!important;color:#eef4fa!important;box-shadow:none!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #v59MondayProducts .panel-head{border-color:#465361!important}
    body.vx-private.vx-deal-desk.vx-manager-organized :is(.panel-head h2,#vxUnifiedVehicle h2){color:#e3eaf2!important;letter-spacing:0}
    body.vx-private.vx-deal-desk.vx-manager-organized #v38ManagerProducts .p-row{background:#28313b!important;border-color:#4b5968!important;box-shadow:none!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #v38ManagerProducts .p-row:focus-within{border-color:#88adcc!important;box-shadow:none!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #v38ManagerProducts .p-name>input:first-child{color:#e6edf4!important;background:var(--vx-desk-field)!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #v38ManagerProducts .p-row label.vx-check-hit{background:#25303d!important;border-color:#536477!important;color:#cbd7e4!important;box-shadow:none}
    body.vx-private.vx-deal-desk.vx-manager-organized #v38ManagerProducts .p-row label.vx-check-hit:has(input:checked){background:#344b61!important;border-color:#7494b0!important;color:#eaf2f9!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #v38ManagerProducts .p-row label.vx-check-hit:has(input:disabled){background:#2a313b!important;border-color:#4a5767!important;color:#99a9bb!important}
    body.vx-private.vx-deal-desk.vx-manager-organized :is(.v59-vsc-fields,.v59-finance-advanced,#vxContactMore,#vxLeaseMore){border-color:#47586b!important}
    body.vx-private.vx-deal-desk.vx-manager-organized :is(.vx-unlimited-choice,.p-plan){background:#263443!important;color:#cbd7e4!important;border-color:#536477!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerDetailsColumn>details>summary,
    body.vx-private.vx-deal-desk.vx-manager-organized :is(#v59MondayRestore,#v59MondayAdd,#v59MondayProductHelp,#vxManagerRecoveryFold)>summary{background:#2a3542!important;color:#dde7f1!important;border-color:#4c5d70!important;box-shadow:none}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerDetailsColumn>details[open]>summary{box-shadow:none}
    body.vx-private.vx-deal-desk.vx-manager-organized :is(#vxManagerRecoveryFold,#v59MondayRestore,#v59MondayAdd,#v59MondayProductHelp){background:#232d39!important;border-color:#4c5d70!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #v52Audit{background:#272e38!important;border-color:#565e68!important;border-left-color:#c3a46c!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #v52Audit .vx-checks-toggle{background:#303b49!important;border-color:#516071!important;color:#e0e8f1!important;box-shadow:none!important}
    body.vx-private.vx-deal-desk.vx-manager-organized :is(.field,.fields>label,.vx-polish-caption,.v45-term-cell>label){color:#c2cfdd!important}
    body.vx-private.vx-deal-desk.vx-manager-organized :is(.sub,.foot,.v59-product-help,#vxOrderToolbar,#vxManagerRecoveryNote){color:#b5c3d3!important}
    body.vx-private.vx-deal-desk.vx-manager-organized :is(#vxManagerMore>.vx-more-items,#vxQuickStoreResults,#vxManagerStoreResults,#vxManagerDealerResults,[data-vx-dealer-results]){background:#202a36!important;border-color:#657a91!important;box-shadow:0 8px 24px #0004!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxDealerIdentityPanel .vx-store-number{background:#344c62!important;color:#e5f0f9!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxDealerIdentityPanel .vx-store-region{color:#b6c5d7!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerWaiting{background:#232e3b!important;border-color:#536a82!important;box-shadow:none}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerWaiting h3{color:#eaf0f7!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerWaiting p{color:#b9c8d9!important}
    html body.vx-private.vx-deal-desk.vx-manager-organized>header .bar #v38ShowSlides,
    body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerWaiting button:first-child{background:#2d648c!important;color:#fff!important;border-color:#769bb9!important;box-shadow:none!important}
    html body.vx-private.vx-deal-desk.vx-manager-organized>header .bar #v38ShowSlides:hover:not(:disabled){background:#39759e!important;border-color:#a2bfd5!important}
    html body.vx-private.vx-deal-desk.vx-manager-organized>header .bar #v38ShowMenu{background:#2d3c4c!important;color:#e6eef7!important;border-color:#6a849d!important;box-shadow:none!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #v46ModeButtons button.active{background:#365b7b!important;color:#f0f6fb!important;border-color:#8babc5!important;box-shadow:none!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerWorkspaceToolbar{border-color:#4c5d70!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerWorkspaceToolbar :is(button,a){background:#2a3746!important;border-color:#637b92!important;color:#d7e4f1!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerWorkspace{background:#222c38!important;border-color:#5c7187!important;box-shadow:0 10px 30px #0004!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerWorkspace .vx-workspace-head{background:#27323f!important;border-color:#526477!important;box-shadow:none}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerWorkspace .vx-workspace-tabs{background:#243140!important;border-color:#4e6177!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerWorkspace .vx-workspace-tabs button[aria-selected=true]{background:#36536e!important;border-color:#8aabc5!important;color:#eef5fb!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerWorkspace :is(p,small,time,.vx-workspace-private,.vx-followup-notes,.vx-followup-empty){color:#b9c9da!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxFollowupLists li{background:#273443!important;border-color:#566c83!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxFollowupLists li[data-overdue=true]{background:#39352d!important;border-color:#b39b71!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxFollowupSave{background:#2d648c!important;border-color:#769bb9!important;color:#fff!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerWorkspace [aria-invalid=true]{border-color:#efb49f!important;outline-color:#efb49f!important}
    body.vx-private.vx-deal-desk.vx-manager-organized #vxFollowupMessage[data-error=true]{color:#f1c3b3!important}
    @media(min-width:1500px){
      html.vx-meeting-fixed body.vx-private.vx-deal-desk.vx-manager-organized:not(.vx-meeting-tight) #vxManagerWorkspaceToolbar{flex:0 1 auto!important;width:auto!important;padding:0 0 0 10px!important;margin-left:4px!important;border-top:0!important;border-left:1px solid var(--vx-organized-border)}
      html.vx-meeting-fixed body.vx-private.vx-deal-desk.vx-manager-organized:not(.vx-meeting-tight) #v46CurrentAmount{order:4;margin-left:auto;text-align:right}
    }
    @media(min-width:1101px){
      body.vx-private.vx-deal-desk.vx-manager-organized main.vx-commercial-layout{grid-template-columns:minmax(0,1fr) 340px!important;grid-template-areas:"sections sections" "home home" "audit audit" "products details"!important}
    }
    @media(max-width:1450px){
      html.vx-meeting-fixed body.vx-private.vx-deal-desk.vx-manager-organized>header .bar{grid-template-columns:1fr auto auto!important;grid-template-areas:"capture capture capture" "launch menu more";row-gap:5px!important}
    }
    @media(max-width:1100px){
      body.vx-private.vx-deal-desk.vx-manager-organized main.vx-commercial-layout{display:flex!important;flex-direction:column!important}
      body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerSectionNav{width:100%}
    }
    @media(max-width:760px){
      html body.vx-private.vx-deal-desk.vx-manager-organized>header .bar{grid-template-columns:1fr auto auto!important;grid-template-areas:"capture capture capture" "launch menu more"}
      html body.vx-private.vx-deal-desk.vx-manager-organized>header .bar :is(button,summary){padding:5px 6px!important;font-size:11px!important}
      body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerSectionNav>span{display:none}
      body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerSectionNav button{padding:5px 8px}
    }
    @media(max-width:500px){
      html body.vx-private.vx-deal-desk.vx-manager-organized>header .bar{grid-template-columns:1fr 1fr!important;grid-template-areas:"capture capture" "launch menu" "more more"}
      body.vx-private.vx-deal-desk.vx-manager-organized main.vx-commercial-layout{padding:7px!important}
    }
  `;
  function managerDocument() {
    try { return typeof v38Manager !== 'undefined' && v38Manager && !v38Manager.closed ? v38Manager.document : null; }
    catch (_) { return null; }
  }
  function pinned(doc) { return doc.documentElement.classList.contains('vx-meeting-fixed'); }
  function height(node) { return Math.max(0, node?.getBoundingClientRect?.().height || 0); }
  function resetOuterScroll(doc) {
    if (!pinned(doc)) return;
    // overflow:hidden creates a second programmatically scrollable viewport.
    // Old native field jumps could move it, clipping the header and leaving a
    // blank band below main. Only main scrolls while the meeting space is on.
    for (const node of new Set([doc.scrollingElement, doc.documentElement, doc.body])) {
      if (!node) continue;
      if (node.scrollTop) node.scrollTop = 0;
      if (node.scrollLeft) node.scrollLeft = 0;
    }
  }
  function scrollSection(doc, target) {
    const main = doc.querySelector('body>main'), view = views.get(doc);
    const fixed = pinned(doc), owner = fixed ? main : doc.scrollingElement || doc.documentElement;
    if (!owner) return;
    resetOuterScroll(doc);
    const nav = doc.getElementById('vxManagerSectionNav');
    const top = (owner.scrollTop || 0) + (target.getBoundingClientRect?.().top || 0) -
      (fixed ? main.getBoundingClientRect?.().top || 0 : view?.offsetTop || 0) - height(nav) - 8;
    const max = Math.max(0, (owner.scrollHeight || 0) - (owner.clientHeight || 0));
    const desired = Math.max(0, Math.min(top, max));
    // Do not use scrollIntoView here: it can scroll ancestors across the
    // controller iframe and displace otherwise fixed Manager chrome.
    owner.scrollTop = desired;
  }
  function jump(doc, id) {
    const target = doc.getElementById(id);
    if (!target) return false;
    target.dispatchEvent?.(new doc.defaultView.Event('vx-context-reveal', {bubbles:true}));
    if (id === 'vxCPOControls') {
      const reference = doc.getElementById('vxCPOQuickReference');
      if (reference) reference.open = true;
    }
    for (let node = target; node && node !== doc.body; node = node.parentElement) {
      if (node.tagName === 'DETAILS') node.open = true;
    }
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus?.({preventScroll: true});
    if (doc.body.classList.contains('vx-precision-cockpit')) target.scrollIntoView({block:'nearest'});
    else scrollSection(doc, target);
    for (const button of doc.querySelectorAll('#vxManagerSectionNav [data-vx-manager-section]')) {
      if (button.dataset.vxManagerSection === id) button.setAttribute('aria-current', 'location');
      else button.removeAttribute('aria-current');
    }
    return true;
  }
  function navigation(doc, main, view) {
    let nav = doc.getElementById('vxManagerSectionNav');
    if (!nav) {
      nav = doc.createElement('nav'); nav.id = 'vxManagerSectionNav'; nav.setAttribute('aria-label', 'Jump to deal section');
      const label = doc.createElement('span'); label.textContent = 'Go to'; nav.append(label);
      for (const [name, id] of sections) {
        const button = doc.createElement('button'); button.type = 'button'; button.textContent = name;
        button.dataset.vxManagerSection = id; button.setAttribute('aria-controls', id);
        button.addEventListener('click', () => jump(doc, id)); nav.append(button);
      }
      main.prepend(nav);
    }
    const dealTools = doc.getElementById('vxGoToDeal');
    if (dealTools && dealTools.parentElement !== nav) nav.append(dealTools);
    view.nav = nav;
    for (const button of nav.querySelectorAll('[data-vx-manager-section]')) {
      button.disabled = !doc.getElementById(button.dataset.vxManagerSection);
    }
  }
  function recovery(doc) {
    const panel = doc.getElementById('vxCoverageRecovery');
    let fold = doc.getElementById('vxManagerRecoveryFold');
    if (!panel) { if (fold) fold.hidden = true; return; }
    if (!fold) {
      fold = doc.createElement('details'); fold.id = 'vxManagerRecoveryFold';
      const summary = doc.createElement('summary'), title = doc.createElement('span'), note = doc.createElement('small');
      title.id = 'vxManagerRecoveryTitle'; note.id = 'vxManagerRecoveryNote'; summary.append(title, note); fold.append(summary);
      panel.before(fold);
    }
    if (panel.parentElement !== fold) fold.append(panel);
    const count = panel.querySelectorAll('.vx-recovery-item').length;
    const pending = panel.querySelectorAll('[data-vx-verify-recovery-price]').length;
    const undo = !!panel.querySelector('[data-vx-undo-recovery]');
    fold.hidden = panel.hidden || (!count && !undo);
    doc.getElementById('vxManagerRecoveryTitle').textContent = count ? 'Restore excluded products · ' + count : 'Product recovery';
    doc.getElementById('vxManagerRecoveryNote').textContent = pending ? 'Confirm selling prices before restoring' : undo ? 'Undo last restore available' : 'Menu and presentation options';
  }
  function compactHeader(doc) {
    const menu = doc.getElementById('vxManagerMore'), items = menu?.querySelector('.vx-more-items');
    if (!items) return;
    const focused = doc.activeElement;
    let movedFocus = false;
    // Retain native nodes so import undo, window sizing, camera preferences and
    // their handlers keep working. The main row is for the everyday deal flow.
    for (const node of [doc.getElementById('vxUndoImport'), doc.getElementById('vxFitCustomerWindow'),
      doc.getElementById('vxManagerPreferences') || doc.getElementById('vxMeetingSetting')]) {
      if (!node || items.contains(node) || node.closest('#vxMeetingQuick')) continue;
      if (node === focused || node.contains(focused)) movedFocus = true;
      items.append(node);
    }
    if (movedFocus) { menu.open = true; focused?.focus?.({preventScroll: true}); }
  }
  function offsets(doc, view) {
    const win = doc.defaultView;
    if (!view.updateOffsets) {
      view.updateOffsets = () => {
        const fixed = pinned(doc);
        const offset = fixed ? 0 : height(doc.getElementById('v46ManagerPayments')) +
          ((win?.innerWidth || 0) >= 1100 ? height(doc.querySelector('body>header')) : 0);
        const navBottom = view.nav?.getBoundingClientRect?.().bottom || 0;
        doc.body.style.setProperty('--vx-editor-height', Math.max(190, win.innerHeight - navBottom - 14) + 'px');
        view.offsetTop = offset;
        doc.body.style.setProperty('--vx-manager-jump-top', Math.ceil(offset) + 'px');
        doc.body.style.setProperty('--vx-manager-nav-height', Math.ceil(height(view.nav)) + 'px');
        resetOuterScroll(doc);
      };
      if (typeof win?.ResizeObserver === 'function') {
        view.bounds = new win.ResizeObserver(view.updateOffsets);
        for (const node of [doc.querySelector('body>header'), doc.getElementById('v46ManagerPayments'), view.nav]) if (node) view.bounds.observe(node);
      }
      win?.addEventListener?.('resize', view.updateOffsets);
      win?.addEventListener?.('scroll', () => resetOuterScroll(doc), {passive: true});
      doc.getElementById('vxCameraMode')?.addEventListener('change', view.updateOffsets);
    }
    view.updateOffsets();
  }
  function mount() {
    const doc = managerDocument();
    if (!doc?.body?.classList.contains('vx-private')) return;
    const main = doc.querySelector('body>main'); if (!main) return;
    doc.body.classList.add('vx-manager-organized');
    if (!doc.getElementById('vxManagerLayoutStyles')) {
      const style = doc.createElement('style'); style.id = 'vxManagerLayoutStyles'; style.textContent = css; doc.head.append(style);
    }
    let view = views.get(doc); if (!view) { view = {}; views.set(doc, view); }
    compactHeader(doc); navigation(doc, main, view); recovery(doc); placeFinance(doc); compactProducts(doc); offsets(doc, view);
    const photos = doc.getElementById('vxVehiclePhotoQuick');
    const caption = photos?.firstElementChild;
    if (caption?.tagName === 'SPAN' && caption.textContent === 'Picture color') caption.textContent = 'Photo selection';
    globalThis.VXManagerCommand?.mount(doc);
  }

  function placeFinance(doc) {
    const rail = doc.getElementById('vxManagerDetailsColumn');
    const finance = doc.getElementById('v59MondayFinance');
    if (!rail || finance?.parentElement !== rail) return;
    const vehicle = [doc.getElementById('vxUnifiedVehicle'),doc.getElementById('vxVehicleVerify')].find(node => node?.parentElement === rail);
    if (!vehicle || finance.nextElementSibling === vehicle) return;
    const focus = doc.activeElement;
    rail.insertBefore(finance, vehicle);
    if (focus && focus !== doc.activeElement && finance.contains(focus)) focus.focus({preventScroll: true});
  }

  function exposeToggle(row, selector, kind, caption, name) {
    const input = row.querySelector(selector);
    if (!input) return;
    const doc = row.ownerDocument;
    let cell = input;
    while (cell.parentElement !== row) cell = cell.parentElement;
    const className = 'vx-product-' + kind;
    cell.classList.add(className);
    let label = input.closest('label');
    if (!label || !row.contains(label)) {
      label = doc.createElement('label');
      input.before(label);
      label.append(input);
      if (cell === input) {cell = label;cell.classList.add(className);}
    }
    label.classList.add('vx-product-toggle-label');
    // Native controls may be unlabelled or use visually hidden copy.
    // Attach a short visible caption only when the native label lacks it.
    if (!label.textContent.trim()) label.append(caption);
    if (!input.hasAttribute('aria-label')) input.setAttribute('aria-label', caption + ' for ' + name);
  }

  function productContractFields(row, product) {
    if (!product || product.deleted) {row.querySelector('.vx-product-contract-fields')?.remove();return;}
    const doc = row.ownerDocument, id = product.id;
    const fixed = globalThis.VXProtectionDefaults?.policyFor?.(product);
    const coverage = globalThis.VXCoverageTerms?.offer?.(product);
    const controls = [
      {key:'months', label:'Term (months)', value:product.v45TermMonths ?? coverage?.months, selector:'[data-v45-term="months"],[data-vx-vsc-quick="years"]',
        locked:fixed === 'gap' || fixed === 'onecare', hint:fixed === 'gap' ? 'Follows the finance term' : 'Fixed 1Care agreement term'},
      {key:'miles', label:'Mileage limit', value:product.v45TermMiles ?? coverage?.miles, selector:'[data-v45-term="miles"],[data-vx-vsc-quick="miles"]',
        locked:!!(product.vxUnlimitedMiles || coverage?.unlimited), hint:'Unlimited miles'},
      {key:'deductible', label:'Deductible ($)', value:product.vxCoverageDeductible ?? coverage?.deductible, selector:'[data-v59-vsc-key="plandeductible"],[data-v38-edit="deductible"],input[aria-label$=" deductible" i]'},
    ];
    let fields = row.querySelector('.vx-product-contract-fields');
    const owner=typeof state === 'undefined' ? null : state.form;
    const epoch=globalThis.VXDealSession?.epoch;
    if (fields && (fields._vxContractProduct !== product || fields._vxContractForm !== owner || fields._vxContractEpoch !== epoch)) {
      fields.remove(); fields=null;
    }
    for (const field of controls) {
      const old = fields?.querySelector('[data-vx-contract-field="' + field.key + '"]');
      if (row.querySelector(field.selector) || field.key !== 'deductible' && typeof v45SetTerm !== 'function') {
        old?.parentElement.remove();
        continue;
      }
      if (!fields) {
        fields=doc.createElement('div');fields.className='vx-product-contract-fields';
        fields.setAttribute('role','group');fields.setAttribute('aria-label', 'Contract terms for ' + product.name);
        fields._vxContractProduct=product;fields._vxContractForm=owner;fields._vxContractEpoch=epoch;
        row.append(fields);
      }
      const input = old || doc.createElement('input');
      if (!old) {
        const label=doc.createElement('label');label.textContent=field.label;
        input.type='number';input.min=field.key === 'deductible' ? '0' : '1';
        input.step=field.key === 'deductible' ? '0.01' : '1';
        if (field.key === 'months') input.max='240';
        if (field.key === 'miles') input.max='1000000';
        input.dataset.vxContractField=field.key;label.append(input);fields.append(label);
        input.addEventListener('change', () => {
          if (!row.isConnected || v38Find(id) !== product || epoch !== globalThis.VXDealSession?.epoch ||
            (typeof state !== 'undefined' && owner !== state.form) ||
            (typeof v59QC !== 'undefined' && v59QC.importBusy) || input.readOnly) return;
          const value=input.value.trim(), amount=Number(value);
          if (input.validity?.badInput || input.validity?.stepMismatch || (value && (!Number.isFinite(amount) || amount<Number(input.min) ||
            (input.max && amount>Number(input.max)) || (field.key!=='deductible' && !Number.isInteger(amount))))) {
            input.setAttribute('aria-invalid','true');return;
          }
          input.removeAttribute('aria-invalid');
          if (field.key !== 'deductible') {v45SetTerm(id,field.key,value);return;}
          product.vxCoverageDeductible=value ? String(amount) : '';
          product.vxCatalogTouched=true;
          if (typeof v34Dirty !== 'undefined') v34Dirty=true;
          globalThis.v38RenderMenu?.();globalThis.v49ScheduleSave?.();globalThis.v46ScheduleVisibleSlides?.();
          mount();
        });
      }
      input.readOnly=!!field.locked;input.title=field.locked ? field.hint : field.label;
      input.placeholder=field.locked ? field.hint : '';
      if (input!==doc.activeElement) input.value=String(field.value ?? '').replace(/[$,]/g,'');
    }
    if (fields && !fields.firstElementChild) fields.remove();
  }

  function compactProducts(doc) {
    const grid = doc.getElementById('v38ManagerProducts'); if (!grid) return;
    const heading = doc.querySelector('#v59MondayProducts .panel-head');
    const toolbar = doc.getElementById('vxOrderToolbar');
    if (heading && toolbar && toolbar.parentElement !== heading) heading.append(toolbar);
    doc.body.classList.add('vx-product-lane');
    if (!doc.getElementById('vxProductLaneStyles')) {
      const style = doc.createElement('style'); style.id = 'vxProductLaneStyles';
      style.textContent = `
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane main.vx-commercial-layout{display:grid!important;grid-template-columns:minmax(0,1fr)!important;grid-template-areas:"sections" "home" "products" "audit" "details"!important;align-content:start!important;max-width:none!important;margin:0!important}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v59MondayProducts{width:100%!important;min-width:0!important;align-self:start!important;padding:7px!important;container-type:inline-size!important;container-name:protection-workspace}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts{display:flex!important;flex-direction:column!important;gap:3px!important;overflow:visible!important;max-height:none!important}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #vxOrderHead{display:none!important}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v59MondayProducts .v59-product-help{display:none!important}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #vxOrderToolbar{margin:2px 0 5px!important;font-size:11px!important}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v59MondayProducts .panel-head{margin-bottom:3px!important;padding-bottom:3px!important}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row{display:grid!important;grid-template-columns:minmax(180px,1fr) 96px minmax(145px,.65fr) 64px 70px 57px 55px 50px 60px!important;grid-auto-rows:auto!important;gap:4px 7px!important;padding:5px 7px!important;min-height:44px!important;align-items:center!important;overflow:visible!important;position:relative!important}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row>*{grid-column:auto!important;grid-row:auto!important;min-width:0!important}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row>.p-name{grid-column:1!important;grid-row:1!important}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row>.v47-price-tax{grid-column:2!important;grid-row:1!important}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row>.vx-product-term-summary{grid-column:3!important;grid-row:1!important;font:500 11px/1.25 system-ui,sans-serif;white-space:normal!important;text-align:left!important;background:transparent!important;border-color:transparent!important;box-shadow:none!important;padding:1px 3px!important;min-height:30px!important;color:var(--vx-theme-muted,#c0cfdd)!important}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row>label:has([data-v38-edit=premium]){grid-column:4!important;grid-row:1!important}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row>label:has([data-v38-edit=preferred]){grid-column:5!important;grid-row:1!important}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row>label:has([data-v38-edit=value]){grid-column:6!important;grid-row:1!important}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row>.vx-product-slides{grid-column:7!important;grid-row:1!important}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row>.vx-product-details-button{grid-column:9!important;grid-row:1!important;min-height:30px!important;height:30px!important;font-size:11px!important;padding:3px 6px!important}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row>.vx-product-spp{grid-column:8!important;grid-row:1!important}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row :is(.vx-product-slides,.vx-product-spp){min-width:0!important;box-sizing:border-box!important}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row .vx-product-toggle-label{display:flex!important;align-items:center!important;justify-content:center!important;gap:4px!important;white-space:nowrap!important;font-size:11px!important;margin:0!important}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row .vx-product-toggle-label input[type=checkbox]{flex:none!important;margin:0!important}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row>.vx-product-contract-fields{grid-column:1/-1!important;grid-row:auto!important;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(130px,100%),1fr));gap:7px}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row>.vx-product-contract-fields label{display:grid;gap:3px;min-width:0;font-size:11px}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row label.vx-check-hit{min-height:29px!important;height:29px!important;padding:2px 3px!important;gap:4px!important;flex-direction:row!important;justify-content:center!important;font-size:10px!important}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row .vx-check-name{position:static!important;width:auto!important;height:auto!important;clip-path:none!important;overflow:visible!important;font-size:10px!important;line-height:1.15!important}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row :is(input:not([type=checkbox]),select){height:30px!important;min-height:30px!important;padding:3px 6px!important;font-size:12px!important}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .vx-product-name{display:block!important;font:650 13px/1.22 system-ui,sans-serif!important;color:var(--vx-theme-text,#f4f7fa)!important;white-space:normal!important;overflow-wrap:anywhere!important;min-height:0!important;height:auto!important;padding:0!important;text-align:left!important;background:transparent!important;border:0!important;box-shadow:none!important}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row:not(.vx-product-expanded)>:not(.p-name):not(.v47-price-tax):not(.vx-product-term-summary):not(.vx-sheet-term):not(.vx-product-details-button):not(.vx-product-slides):not(.vx-product-spp):not(.vx-order-controls):not(label:has([data-v38-edit=premium],[data-v38-edit=preferred],[data-v38-edit=value])),
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row:not(.vx-product-expanded)>.p-name>:not(.vx-product-name),
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row:not(.vx-product-expanded)>.v47-price-tax>:not([data-v38-edit=price],.vx-command-monthly:not([hidden])){display:none!important}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row:not(.vx-product-expanded)>.p-name{padding-left:17px!important}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row:not(.vx-product-expanded)>.vx-order-controls{display:block!important;position:absolute!important;left:4px!important;top:9px!important;width:16px!important;min-width:16px!important}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row:not(.vx-product-expanded)>.vx-order-controls button{display:none!important}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row:not(.vx-product-expanded) [data-vx-drag-product]{display:block!important;font-size:0!important;line-height:24px!important;background:transparent!important;color:var(--vx-theme-muted,#bac7d4)!important}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row:not(.vx-product-expanded) [data-vx-drag-product]::before{content:'⠿';font-size:17px;line-height:24px}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row.vx-product-expanded{padding:9px!important;row-gap:9px!important;border-color:#29b8f2!important}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row.vx-product-expanded>.v59-vsc-fields{grid-column:1/-1!important;grid-row:auto!important;display:flex!important;flex-wrap:wrap!important;padding:7px 0!important}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row.vx-product-expanded>.vx-polish-overlap{grid-column:1/3!important}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row.vx-product-expanded>.v45-term-cell{grid-column:3/5!important}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #vxManagerDetailsColumn{display:flex!important;flex-direction:column!important;align-items:stretch!important;min-width:0!important;width:100%!important;grid-area:details!important}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #vxManagerDetailsColumn>*{width:100%;box-sizing:border-box;min-width:0}
@media(min-width:980px){
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane main.vx-commercial-layout{grid-template-columns:minmax(0,1fr) clamp(320px,25vw,380px)!important;grid-template-areas:"sections sections" "home details" "products details" "audit details"!important;grid-template-rows:auto auto auto minmax(0,1fr)!important}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #vxManagerHome{grid-column:1!important;grid-template-columns:minmax(0,1fr);gap:0}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v52Audit{grid-column:1!important}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #vxManagerDetailsColumn{align-self:start!important}
}
/* Keep the overview above the deep deal editors. The expanded Queue and
   expanded product retain their native working area and controls. */
@media(min-width:980px) {
  html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #vxManagerWaiting:has(~ #v38ManagerProducts .p-row){display:none!important}
  html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #vxManagerHome:has(.vx-minimized){grid-template-columns:minmax(0,1fr);align-items:center;gap:0}
  html body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerHome #vxManagerWorkspace.vx-minimized{--vx-queue-compact-height:48px;height:auto!important;min-height:0!important}
  html body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerWorkspace.vx-minimized .vx-workspace-head{display:none!important}
  html body.vx-private.vx-deal-desk.vx-manager-organized #vxManagerHome:has(.vx-minimized) #vxManagerWorkspace{grid-column:1;grid-row:1}
}
@media(min-width:980px) and (max-height:900px) {
  html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane main.vx-commercial-layout{gap:4px 8px!important;padding:5px 8px!important}
  html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row:not(.vx-product-expanded){min-height:32px!important;padding:2px 6px!important}
  html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row:not(.vx-product-expanded)>.vx-order-controls{top:4px!important}
  html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts{gap:2px!important}
  html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v59MondayProducts>p.sub{display:none!important}
  html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #vxManagerSectionNav{margin:0!important;padding:2px 0!important}
}
@media(min-width:1260px) and (max-height:900px){
  html.vx-meeting-fixed body.vx-private.vx-deal-desk.vx-manager-organized:not(.vx-meeting-tight)>header .bar{grid-template-columns:minmax(0,1fr) auto auto auto!important;grid-template-areas:"capture launch menu more"!important}
  html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane main.vx-commercial-layout:has(#vxManagerWorkspace.vx-minimized){grid-template-columns:clamp(415px,35%,520px) minmax(0,1fr) clamp(320px,25vw,380px)!important;grid-template-areas:"home sections sections" "products products details" "audit audit details"!important;grid-template-rows:auto auto minmax(0,1fr)!important}
  html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane main:has(#vxManagerWorkspace.vx-minimized) #vxManagerSectionNav{grid-area:sections!important;grid-column:2/4!important;display:flex!important;gap:2px!important;flex-wrap:wrap!important;align-content:start!important;max-width:100%!important;position:static!important;align-self:start!important}
  html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane main:has(#vxManagerWorkspace.vx-minimized) :is(#v59MondayProducts,#v52Audit){grid-column:1/3!important}
  html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane main:has(#vxManagerWorkspace.vx-minimized) #vxManagerSectionNav button{font-size:11px!important;height:24px!important;min-height:24px!important;padding:2px 4px!important;line-height:1.2!important}
  html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v59MondayProducts .panel-head{display:flex!important;gap:8px!important;justify-content:flex-start!important;align-items:center!important;flex-wrap:wrap!important}
  html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v59MondayProducts .panel-head #vxOrderToolbar{margin:0 0 0 auto!important;display:inline-flex!important;max-width:100%;align-items:center;gap:5px}
  html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v59MondayProducts #vxOrderToolbar>span{max-width:20ch;font-size:11px!important;line-height:1.15!important}
  html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row:not(.vx-product-expanded){min-height:30px!important;padding:1px 6px!important}
  html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row:not(.vx-product-expanded) :is(input:not([type=checkbox]),label.vx-check-hit,.vx-product-term-summary,.vx-product-details-button){box-sizing:border-box!important;height:26px!important;min-height:26px!important;padding-block:1px!important}
}
@media(min-width:980px) and (max-width:1200px){
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #vxManagerHome{grid-template-columns:minmax(0,1fr)}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #vxManagerHome #vxManagerWorkspace{grid-column:1;grid-row:1}
}
@media(min-width:761px){
@container protection-workspace (max-width:850px){
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row{grid-template-columns:minmax(150px,1fr) 88px 70px 76px 64px 64px!important;gap:4px 6px!important}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row>.p-name{grid-column:1/3!important;grid-row:1!important}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row>.v47-price-tax{grid-column:3/5!important;grid-row:1!important}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row>.vx-product-details-button{grid-column:6!important;grid-row:1!important}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row>.vx-product-term-summary{grid-column:1/3!important;grid-row:2!important}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row>label:has([data-v38-edit=premium]){grid-column:3!important;grid-row:2!important}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row>label:has([data-v38-edit=preferred]){grid-column:4!important;grid-row:2!important}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row>label:has([data-v38-edit=value]){grid-column:5!important;grid-row:2!important}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row>.vx-product-slides{grid-column:6!important;grid-row:2!important}
html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row>.vx-product-spp{grid-column:5!important;grid-row:1!important}
}
}
@media(max-width:760px){html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row{grid-template-columns:minmax(0,1fr) 80px 55px 55px!important}html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row>.vx-product-term-summary{grid-column:1/3!important;grid-row:2!important}html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row>label:has([data-v38-edit=premium]){grid-column:3!important;grid-row:2!important}html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row>label:has([data-v38-edit=preferred]){grid-column:4!important;grid-row:2!important}html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row>label:has([data-v38-edit=value]){grid-column:3!important;grid-row:3!important}html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row>.vx-product-slides{grid-column:4!important;grid-row:3!important}html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row>.vx-product-spp{grid-column:3!important;grid-row:1!important}html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row>.vx-product-details-button{grid-column:4!important;grid-row:1!important}html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #vxManagerDetailsColumn{grid-template-columns:1fr!important}}
`;
      doc.head.append(style);
    }
    for (const row of grid.querySelectorAll('.p-row')) {
      const name = row.querySelector('[data-v38-edit="name"]'), id = name?.dataset.v38Id;
      if (!id) continue;
      const product = typeof v38Find === 'function' ? v38Find(id) : null;
      const productName = product?.name || name.value || 'product';
      exposeToggle(row, '[data-v40-slide]', 'slides', 'Slides', productName);
      exposeToggle(row, '[data-v38-edit="spp"]', 'spp', 'SPP', productName);
      productContractFields(row, product);
      row.classList.toggle('vx-product-expanded', expandedProduct === String(id));
      const open = () => {
        expandedProduct = expandedProduct === String(id) ? null : String(id);
        compactProducts(doc);
        globalThis.VXManagerCommand?.editProduct?.(doc, expandedProduct);
      };
      let title = row.querySelector('.vx-product-name');
      if (!title) {title = doc.createElement('button');title.type = 'button';title.className = 'vx-product-name';title.addEventListener('click',open);name.before(title);}
      title.textContent = product?.name || name.value;
      title.setAttribute('aria-label','Edit '+title.textContent);
      let terms = row.querySelector('.vx-product-term-summary');
      if (!terms) {terms=doc.createElement('button');terms.type='button';terms.className='vx-product-term-summary';terms.addEventListener('click',open);row.append(terms);}
      const detail = [];
      if (product) {
        const coverage = globalThis.VXCoverageTerms?.offer?.(product);
        const months = product.v45TermMonths ?? coverage?.months;
        const miles = product.v45TermMiles ?? coverage?.miles;
        if (Number(months) > 0) detail.push(months+' mo');
        if (product.vxUnlimitedMiles || coverage?.unlimited) detail.push('Unlimited mi');
        else if (Number(miles) > 0) detail.push(Number(miles).toLocaleString('en-US')+' mi');
        const deductible=product.vxCoverageDeductible ?? coverage?.deductible;
        if (deductible !== undefined && deductible !== null && String(deductible).trim()) detail.push(String(deductible).startsWith('$')?deductible+' ded.':'$'+deductible+' ded.');
        if (product.v38SPP) detail.push('SPP');
      }
      terms.textContent = detail.join(' · ') || 'Set terms / details';
      if (product && product.v59CleanupAutoTerm != null && product.v45TermMonths === product.v59CleanupAutoTerm && !product.v59CleanupTermManual) {
        terms.textContent = 'Suggested ' + terms.textContent;
      }
      if (product && typeof v45SetTerm === 'function' && globalThis.VXProtectionDefaults) {
        let termInput = row.querySelector('.vx-sheet-term');
        if (!termInput) {
          termInput = doc.createElement('input');
          termInput.type = 'number';termInput.min = '1';termInput.max = '240';termInput.step = '1';
          termInput.className = 'vx-sheet-term';termInput.placeholder = 'Months';
          termInput.addEventListener('change', () => {
            if (termInput.validity.valid && !termInput.readOnly) v45SetTerm(id, 'months', termInput.value);
          });
          termInput.addEventListener('keydown', event => {if (event.key === 'Enter') termInput.blur();});
          row.append(termInput);
        }
        const policy = globalThis.VXProtectionDefaults.policyFor?.(product);
        termInput.readOnly = policy === 'gap' || policy === 'onecare';
        const description = terms.textContent;
        termInput.setAttribute('aria-label', productName + ' term in months');
        termInput.title = description;
        if (doc.activeElement !== termInput) termInput.value = product.v45TermMonths ?? globalThis.VXCoverageTerms?.offer?.(product)?.months ?? '';
      }
      terms.title = 'Edit coverage terms, deductible and product details';
      let button = row.querySelector('.vx-product-details-button');
      if (!button) {button=doc.createElement('button');button.type='button';button.className='vx-product-details-button';button.addEventListener('click',open);row.append(button);}
      button.textContent = expandedProduct === String(id) ? 'Done' : 'Details';
      button.setAttribute('aria-expanded',String(expandedProduct === String(id)));
      button.setAttribute('aria-label',(expandedProduct === String(id)?'Close details for ':'Edit details for ')+(product?.name || name.value));
    }
  }
  for (const name of ['v38RenderManager', 'v38OpenManager']) {
    const previous = globalThis[name]; if (typeof previous !== 'function') continue;
    globalThis[name] = function (...args) { const result = previous.apply(this, args); mount(); return result; };
  }
  globalThis.VXManagerLayout = Object.freeze({version: 'R5.10.25', draft: 'compact-manager', mount, jump});
  mount();
})();
