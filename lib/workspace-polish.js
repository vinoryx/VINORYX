/* VINORYX workspace typography and flow. Native controls and deal data stay in place. */
(function vinoryxWorkspacePolish() {
  'use strict';
  if (globalThis.VXWorkspacePolish) { globalThis.VXWorkspacePolish.mount(); return; }

  const font = 'Arial, "Helvetica Neue", Helvetica, sans-serif';
  const homeCSS = `
    body:not(.live-active):not(.vx-private){--vx-ui-font:${font};font-family:var(--vx-ui-font)!important;font-size:16px!important;line-height:1.5;background:#0c0f14!important;color:#eef5fa!important}
    body:not(.live-active):not(.vx-private)>header,body:not(.live-active):not(.vx-private)>main{font-family:${font}!important}
    body:not(.live-active):not(.vx-private)>header *,body:not(.live-active):not(.vx-private)>main *{font-family:${font}!important;box-sizing:border-box}
    body:not(.live-active):not(.vx-private)>header{background:repeating-linear-gradient(132deg,#ffffff04 0 2px,transparent 2px 7px),linear-gradient(110deg,#20252d,#090c11 62%,#1b2028)!important;border-bottom:1px solid #8290a1!important;box-shadow:inset 0 3px 0 #ee1739,0 3px 15px #0003}
    body:not(.live-active):not(.vx-private)>header .headinner{max-width:1280px;padding:18px 28px;justify-content:flex-start;gap:18px}
    body:not(.live-active):not(.vx-private)>header .subbrand{font-size:12px!important;letter-spacing:.12em!important;color:#b6c3d3!important}
    body:not(.live-active):not(.vx-private)>header .pill{font-size:12px!important;letter-spacing:.04em!important;margin-left:auto}
    body:not(.live-active):not(.vx-private)>main.container{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(320px,.9fr);gap:18px;max-width:1280px;padding:0 28px 32px}
    body:not(.live-active):not(.vx-private)>main.container>*{grid-column:1/-1;min-width:0}
    body:not(.live-active):not(.vx-private)>main>.intro{padding:28px 0 0!important}
    body:not(.live-active):not(.vx-private)>main>.intro h1{font-size:clamp(26px,2.6vw,34px)!important;line-height:1.2!important;letter-spacing:-.035em!important;color:#f4f8fc!important;margin:0 0 8px!important}
    body:not(.live-active):not(.vx-private)>main>.intro p:not(.v53-dev-info){font-size:16px!important;color:#b9cbd9!important;line-height:1.5!important}
    body:not(.live-active):not(.vx-private)>main #vxHomeStorePanel{display:grid;grid-template-columns:minmax(200px,.7fr) minmax(280px,1fr);align-items:center;gap:20px;padding:18px 22px;background:#1b222c;border:1px solid #465568;border-radius:14px;position:relative;z-index:70}
    body:not(.live-active):not(.vx-private)>main #vxHomeStorePanel h2{font-size:18px!important;line-height:1.3!important;margin:0 0 4px!important;color:#f1f7fb!important}
    body:not(.live-active):not(.vx-private)>main #vxHomeStorePanel p{font-size:14px!important;color:#bacbd7!important;line-height:1.45!important;margin:0!important}
    body:not(.live-active):not(.vx-private) #vxWorkspaceStoreSearch{width:100%!important;max-width:none!important;margin:0!important;z-index:70}
    body:not(.live-active):not(.vx-private) #vxWorkspaceStoreQuery{display:block;width:100%!important;height:46px!important;min-height:46px!important;padding:11px 14px!important;font:400 16px/1.5 ${font}!important;background:#f8fbff!important;color:#142b3d!important;border:1px solid #8aa3b6!important;border-radius:9px!important;box-shadow:none!important}
    body:not(.live-active):not(.vx-private) #vxWorkspaceStoreQuery::placeholder{color:#526d81!important;opacity:1}
    body:not(.live-active):not(.vx-private) #vxWorkspaceStoreResults{max-height:min(380px,60vh)!important;top:calc(100% + 7px)!important;border-radius:11px!important;border-color:#91a7b8!important;box-shadow:0 16px 36px #0005!important}
    body:not(.live-active):not(.vx-private) #vxWorkspaceStoreResults button{min-height:64px!important;display:grid!important;grid-template-columns:58px minmax(0,1fr);gap:2px 12px!important;align-items:center!important;padding:11px 14px!important;font:400 14px/1.4 ${font}!important}
    body:not(.live-active):not(.vx-private) #vxWorkspaceStoreResults .vx-store-number{grid-column:1;grid-row:1/3;align-self:center;display:flex;align-items:center;justify-content:center;min-height:35px;border-radius:6px;background:#e4f0fa;color:#155379;font-weight:700;font-size:15px}
    body:not(.live-active):not(.vx-private) #vxWorkspaceStoreResults .vx-store-name{grid-column:2;font-size:15px;font-weight:700;color:#152e41;overflow-wrap:anywhere}
    body:not(.live-active):not(.vx-private) #vxWorkspaceStoreResults .vx-store-region{grid-column:2;font-size:13px;color:#536f82}
    body:not(.live-active):not(.vx-private) #vxWorkspaceStoreResults p{padding:14px!important;font-size:14px!important;line-height:1.5!important;color:#36546a!important}
    body:not(.live-active):not(.vx-private)>main>.v24-imports{grid-column:1;grid-row:auto;display:block!important;margin:0!important;min-width:0}
    body:not(.live-active):not(.vx-private)>main #snipPanel{margin:0!important;padding:22px!important;border:1px solid #465568!important;border-radius:14px!important;background:#1c232d!important;box-shadow:none!important;height:100%;min-width:0}
    body:not(.live-active):not(.vx-private)>main #snipPanel .snip-title{align-items:flex-start;gap:14px}
    body:not(.live-active):not(.vx-private)>main #snipPanel .snip-title h2{font-size:22px!important;line-height:1.3!important;color:#f4f8fc!important}
    body:not(.live-active):not(.vx-private)>main #snipPanel .snip-title p{font-size:14px!important;line-height:1.5!important;color:#bdd0dd!important;margin:8px 0 18px!important}
    body:not(.live-active):not(.vx-private)>main #snipPanel .snip-kicker{font-size:12px!important;color:#84d9ff!important;font-weight:700!important;letter-spacing:.08em!important}
    body:not(.live-active):not(.vx-private)>main #snipPanel .snip-local-tag{font-size:11px!important;letter-spacing:.02em!important;line-height:1.4!important;background:#293a4a!important;color:#d8eaf4!important;max-width:130px;text-align:center}
    body:not(.live-active):not(.vx-private)>main #snipPanel .snip-zone{min-height:118px!important;padding:18px!important;gap:12px!important;background:#111922!important;border:1px dashed #769bb2!important;border-radius:10px!important;flex-wrap:wrap!important}
    body:not(.live-active):not(.vx-private)>main #snipPanel .snip-zone strong{font-size:16px!important;color:#f2f8fc!important}
    body:not(.live-active):not(.vx-private)>main #snipPanel .snip-zone small{font-size:13px!important;line-height:1.5!important;color:#b7cddc!important;margin-top:3px}
    body:not(.live-active):not(.vx-private)>main #snipPanel .snip-zone button{min-height:42px!important;font-size:14px!important;padding:10px 14px!important;background:#3bbdff!important;color:#051c2b!important;border-color:#3bbdff!important;font-weight:700!important;border-radius:8px!important}
    body:not(.live-active):not(.vx-private)>main #snipPanel #snipStatus{font-size:13px!important;line-height:1.5!important;padding:12px!important;margin-top:14px!important;border-radius:8px!important}
    body:not(.live-active):not(.vx-private)>main #snipPanel .vx-import-secondary{gap:10px!important;margin-top:16px!important}
    body:not(.live-active):not(.vx-private)>main #snipPanel .vx-import-secondary button{font-size:14px!important;min-height:40px!important;padding:8px 12px!important;background:#263747!important;color:#eff7fc!important;border-color:#668399!important}
    body:not(.live-active):not(.vx-private)>main #snipPanel .vx-import-secondary .vx-new-note{font-size:13px!important;line-height:1.5!important;color:#b7cbd9!important}
    body:not(.live-active):not(.vx-private)>main>.v49-recall-quick{grid-column:2;align-content:start;align-items:start;display:grid!important;grid-template-columns:minmax(0,1fr) auto;gap:12px!important;margin:0!important;padding:22px!important;border:1px solid #465568!important;border-radius:14px!important;background:#181f29!important;color:#eff5fa!important;max-width:none;width:100%}
    body:not(.live-active):not(.vx-private)>main>.v49-recall-quick .vx-recall-heading{grid-column:1/-1;font-size:22px!important;line-height:1.3!important;letter-spacing:-.02em;margin:0!important;color:#f4f8fc!important}
    body:not(.live-active):not(.vx-private)>main>.v49-recall-quick .vx-recall-intro{grid-column:1/-1;font-size:14px!important;line-height:1.5!important;font-weight:400!important;color:#bdd0dd!important;margin:0 0 7px!important}
    body:not(.live-active):not(.vx-private)>main>.v49-recall-quick>label{grid-column:1/-1;font-size:14px!important;color:#ddeaf3!important;margin:0!important}
    body:not(.live-active):not(.vx-private)>main>.v49-recall-quick input{grid-column:1;width:100%!important;max-width:none!important;min-width:0!important;height:42px!important;min-height:42px!important;font:400 16px/1.4 ${font}!important;padding:9px 12px!important;border:1px solid #8ba3b4!important;border-radius:8px!important;background:#f8fbff!important;color:#173147!important}
    body:not(.live-active):not(.vx-private)>main>.v49-recall-quick button{font-size:14px!important;line-height:1.4!important;height:auto!important;min-height:42px!important;padding:9px 14px!important;background:#224c6a!important;color:#f2f7fc!important;border:1px solid #7196af!important;border-radius:8px!important}
    body:not(.live-active):not(.vx-private)>main>.v49-recall-quick>span,body:not(.live-active):not(.vx-private)>main>.v49-recall-quick>small,body:not(.live-active):not(.vx-private)>main>.v49-recall-quick>p,body:not(.live-active):not(.vx-private)>main>.v49-recall-quick>div,body:not(.live-active):not(.vx-private)>main>.v49-recall-quick>details{grid-column:1/-1;font-size:13px!important;line-height:1.5!important;color:#b9cedc!important}
    body:not(.live-active):not(.vx-private)>main .v49-recall-quick #vxRecallChoices{grid-column:1/-1;width:100%;max-width:100%;min-height:42px;font:400 14px/1.5 ${font}!important;padding:9px 12px;background:#233e52;color:#f1f7fb;border:1px solid #6b8ba2;border-radius:8px}
    body:not(.live-active):not(.vx-private)>main>.v41-launch{margin:0!important;padding:19px 22px!important;background:#181f29!important;border:1px solid #465568!important;border-radius:14px!important;gap:14px!important}
    body:not(.live-active):not(.vx-private)>main>.v41-launch strong{font-size:16px!important;color:#f1f6fb!important}
    body:not(.live-active):not(.vx-private)>main>.v41-launch small{font-size:13px!important;line-height:1.5!important;color:#b7cbd9!important}
    body:not(.live-active):not(.vx-private)>main .v41-launch-buttons{gap:10px!important}
    body:not(.live-active):not(.vx-private)>main .v41-launch-buttons button,body:not(.live-active):not(.vx-private)>main .vx-workspace-more>summary{font-size:14px!important;min-height:44px!important;line-height:1.4!important;padding:10px 15px!important;background:#273647!important;color:#edf6fc!important;border:1px solid #668399!important;border-radius:8px!important}
    body:not(.live-active):not(.vx-private)>main .v41-launch-buttons #v41OpenManager{background:#3bbdff!important;color:#051c2b!important;border-color:#3bbdff!important;font-weight:700!important}
    body:not(.live-active):not(.vx-private)>main .v41-launch-buttons #v41OpenMenu{background:#f4f8fc!important;color:#183c54!important;border-color:#f4f8fc!important}
    body:not(.live-active):not(.vx-private)>main footer{margin:0!important;padding:0!important;font-size:13px!important;color:#b4c9d8!important}
    body:not(.live-active):not(.vx-private)>main footer summary{font-size:13px!important;line-height:1.5!important;color:#b8d1e1!important}
    body:not(.live-active):not(.vx-private) :is(button,input,select,textarea,summary):focus-visible{outline:2px solid #58caff!important;outline-offset:3px!important}
    @media(max-width:850px){body:not(.live-active):not(.vx-private)>main.container{grid-template-columns:minmax(0,1fr);gap:16px}body:not(.live-active):not(.vx-private)>main>.v24-imports,body:not(.live-active):not(.vx-private)>main>.v49-recall-quick{grid-column:1}body:not(.live-active):not(.vx-private)>main #vxHomeStorePanel{grid-template-columns:1fr;gap:12px}}
    @media(max-width:520px){body:not(.live-active):not(.vx-private)>header .headinner{padding:15px 18px}body:not(.live-active):not(.vx-private)>header .pill{display:none}body:not(.live-active):not(.vx-private)>main.container{padding:0 16px 24px}body:not(.live-active):not(.vx-private)>main #snipPanel,body:not(.live-active):not(.vx-private)>main>.v49-recall-quick,body:not(.live-active):not(.vx-private)>main>.v41-launch,body:not(.live-active):not(.vx-private)>main #vxHomeStorePanel{padding:17px!important}body:not(.live-active):not(.vx-private)>main #snipPanel .snip-local-tag{max-width:92px}body:not(.live-active):not(.vx-private)>main .v41-launch-buttons button{flex:1 1 135px}body:not(.live-active):not(.vx-private)>main .vx-workspace-more{margin-left:0}}
  `;

  const managerCSS = `
    body.vx-private.vx-ui-polished{--desk-font:${font};--vx-ui-font:${font};font-family:${font}!important;font-size:16px!important;line-height:1.5!important;background:#111c27!important;color:#edf5fa!important}
    body.vx-private.vx-ui-polished *{font-family:${font}!important;box-sizing:border-box}
    body.vx-private.vx-ui-polished :is(input,select,textarea,button,summary,label){font-family:${font}!important}
    body.vx-private.vx-ui-polished>header{background:#172938!important;border-color:#405a70!important}
    body.vx-private.vx-ui-polished #vxDealDeskIdentity h1,body.vx-private.vx-ui-polished #vxManagerTopline h1{font-family:${font}!important;font-size:18px!important;line-height:1.3!important}
    body.vx-private.vx-ui-polished #vxManagerContext{font-family:${font}!important;font-size:13px!important;line-height:1.5!important}
    body.vx-private.vx-ui-polished #vxManagerLocation label,body.vx-private.vx-ui-polished #vxMeetingSetting{font-family:${font}!important;font-size:13px!important;line-height:1.5!important}
    body.vx-private.vx-ui-polished #vxManagerLocation input,body.vx-private.vx-ui-polished #vxManagerLocation button,body.vx-private.vx-ui-polished #vxManagerLocation details>summary,body.vx-private.vx-ui-polished #vxCameraMode{font-family:${font}!important;font-size:14px!important;line-height:1.4!important;min-height:36px!important;height:auto!important;padding:7px 9px!important}
    body.vx-private.vx-ui-polished #vxManagerLocation #vxManagerRegion{width:148px!important}
    body.vx-private.vx-ui-polished #vxManagerLocation #v49DealNumber{width:140px!important}
    body.vx-private.vx-ui-polished #vxManagerRecallRow #vxManagerRecallChoices{font:400 14px/1.4 ${font}!important;min-height:38px!important}
    body.vx-private.vx-ui-polished #vxManagerTopline #vxManagerLocation{display:flex!important;flex-wrap:wrap!important;align-items:center!important;align-content:flex-start!important;gap:8px!important;width:100%!important;max-width:100%!important;min-width:0!important}
    body.vx-private.vx-ui-polished #vxManagerTopline #vxManagerLocation>label,body.vx-private.vx-ui-polished #vxManagerTopline #vxManagerLocation>.v50-store-field{flex:0 1 auto!important;max-width:100%!important;min-width:0!important}
    body.vx-private.vx-ui-polished #vxManagerTopline #vxManagerLocation .v49-dealbar{display:flex!important;flex:1 0 100%!important;flex-wrap:wrap!important;align-items:center!important;gap:8px!important;width:100%!important;max-width:100%!important;min-width:0!important;margin:1px 0 0!important;padding:9px 0 0!important;border-top:1px solid #40596d!important}
    body.vx-private.vx-ui-polished #vxManagerTopline #vxManagerLocation .v49-dealbar>small,body.vx-private.vx-ui-polished #vxManagerTopline #vxManagerLocation .v49-dealbar>[role="status"]{display:block!important;flex:1 0 100%!important;width:100%!important;max-width:100%!important;min-width:0!important;white-space:normal!important;overflow-wrap:anywhere!important;word-break:normal!important;margin:0!important;font-size:12px!important;line-height:1.5!important}
    body.vx-private.vx-ui-polished #vxManagerTopline #vxManagerLocation .v49-dealbar :is(button,summary){white-space:normal!important;max-width:100%!important}
    body.vx-private.vx-ui-polished>header .bar :is(button,summary),body.vx-private.vx-ui-polished>header #vxManagerCapture button,body.vx-private.vx-ui-polished #vxManagerMore .vx-more-items button{font-family:${font}!important;font-size:14px!important;line-height:1.4!important;min-height:38px!important;padding:8px 11px!important}
    body.vx-private.vx-ui-polished #vxManagerCapture{gap:8px!important}
    body.vx-private.vx-ui-polished #vxManagerLocation .v49-dealbar{gap:7px!important}
    body.vx-private.vx-ui-polished #vxManagerLocation .v49-dealbar small,body.vx-private.vx-ui-polished #vxDealSessionStatus{font-family:${font}!important;font-size:12px!important;line-height:1.5!important}
    body.vx-private.vx-ui-polished #v46ManagerPayments{background:#1b3244!important;font-family:${font}!important;font-size:14px!important;line-height:1.5!important;padding:10px 14px!important;gap:8px!important}
    body.vx-private.vx-ui-polished #v46ManagerPayments button,body.vx-private.vx-ui-polished #vxManagerWorkspaceToolbar button,body.vx-private.vx-ui-polished #vxManagerWorkspaceToolbar a{font-family:${font}!important;font-size:14px!important;line-height:1.4!important;min-height:36px!important;padding:7px 11px!important}
    body.vx-private.vx-ui-polished #vxWorkspaceToolbarStatus{font-family:${font}!important;font-size:12px!important;line-height:1.5!important}
    body.vx-private.vx-ui-polished main.vx-commercial-layout{padding:16px!important;gap:14px!important;align-items:start!important}
    body.vx-private.vx-ui-polished .panel,body.vx-private.vx-ui-polished .v43-manager-fold,body.vx-private.vx-ui-polished .vx-wr{border-color:#405a70!important;border-radius:10px!important;background:#1b2b3a!important}
    body.vx-private.vx-ui-polished .panel-head h2,body.vx-private.vx-ui-polished #v59MondayProducts .panel-head h2{font-family:${font}!important;font-size:17px!important;line-height:1.4!important}
    body.vx-private.vx-ui-polished .field,body.vx-private.vx-ui-polished .fields>label,body.vx-private.vx-ui-polished .v43-manager-fold>summary,body.vx-private.vx-ui-polished .vx-wr>summary,body.vx-private.vx-ui-polished .v57-store-panel>summary,body.vx-private.vx-ui-polished #vxCPOControls>summary,body.vx-private.vx-ui-polished #vxCustomerControls>summary,body.vx-private.vx-ui-polished #v59MondayFinance>summary{font-family:${font}!important;font-size:14px!important;line-height:1.5!important}
    body.vx-private.vx-ui-polished .sub,body.vx-private.vx-ui-polished .foot,body.vx-private.vx-ui-polished .panel>p,body.vx-private.vx-ui-polished #vxCustomerControls>section.panel>p.sub,body.vx-private.vx-ui-polished #v59MondayProducts .v59-product-help{font-family:${font}!important;font-size:13px!important;line-height:1.5!important}
    body.vx-private.vx-ui-polished input:not([type=checkbox]):not([type=radio]):not([type=file]),body.vx-private.vx-ui-polished select,body.vx-private.vx-ui-polished textarea{font-family:${font}!important;font-size:14px!important;line-height:1.5!important;min-height:38px!important;border-radius:7px!important;padding:8px 10px!important}
    body.vx-private.vx-ui-polished .fields,body.vx-private.vx-ui-polished #v41ContactFields,body.vx-private.vx-ui-polished #v38Struct{gap:12px!important}
    body.vx-private.vx-ui-polished #v59MondayProducts{padding:15px!important;min-width:0}
    body.vx-private.vx-ui-polished #v52Audit .vx-checks-toggle{font-family:${font}!important;font-size:14px!important;line-height:1.5!important;min-height:38px!important;padding:7px 10px!important}
    body.vx-private.vx-ui-polished #v52Audit .v59-cleanup-issue{font-size:14px!important;line-height:1.5!important;min-height:32px!important}
    body.vx-private.vx-ui-polished #vxOrderToolbar{font-size:13px!important;line-height:1.5!important;margin-bottom:14px!important}
    body.vx-private.vx-ui-polished #vxOrderToolbar button{font-size:13px!important;line-height:1.5!important;min-height:36px!important;padding:7px 10px!important}
    body.vx-private.vx-ui-polished #v59MondayProducts #vxOrderHead{display:none!important}
    body.vx-private.vx-ui-polished #v38ManagerProducts .p-row{grid-template-columns:repeat(14,minmax(0,1fr))!important;gap:10px!important;padding:13px!important;border-radius:9px!important}
    body.vx-private.vx-ui-polished #v38ManagerProducts .p-row>.p-name{grid-column:1/span 6!important;grid-row:1!important}
    body.vx-private.vx-ui-polished #v38ManagerProducts .p-row>.v47-price-tax{grid-column:7/span 2!important;grid-row:1!important}
    body.vx-private.vx-ui-polished #v38ManagerProducts .p-row>.v45-term-cell,body.vx-private.vx-ui-polished #v38ManagerProducts .p-row>.v59-vsc-anchor{grid-column:9/span 2!important;grid-row:1!important}
    body.vx-private.vx-ui-polished #v38ManagerProducts .p-row>.vx-polish-overlap{grid-column:11/span 4!important;grid-row:1!important}
    body.vx-private.vx-ui-polished #v38ManagerProducts .p-row>label:has([data-v38-edit="premium"]){grid-column:1/span 2!important;grid-row:2!important}
    body.vx-private.vx-ui-polished #v38ManagerProducts .p-row>label:has([data-v38-edit="preferred"]){grid-column:3/span 2!important;grid-row:2!important}
    body.vx-private.vx-ui-polished #v38ManagerProducts .p-row>label:has([data-v38-edit="value"]){grid-column:5/span 2!important;grid-row:2!important}
    body.vx-private.vx-ui-polished #v38ManagerProducts .p-row>.p-plan{grid-column:7/span 2!important;grid-row:2!important}
    body.vx-private.vx-ui-polished #v38ManagerProducts .p-row>.v40-slide-toggle{grid-column:9/span 2!important;grid-row:2!important}
    body.vx-private.vx-ui-polished #v38ManagerProducts .p-row>.vx-order-controls{grid-column:11/span 3!important;grid-row:2!important;justify-content:flex-start!important}
    body.vx-private.vx-ui-polished #v38ManagerProducts .p-row>.del{grid-column:14!important;grid-row:2!important;justify-self:end!important}
    body.vx-private.vx-ui-polished #v38ManagerProducts .p-row>.v59-vsc-fields{grid-column:1/-1!important;grid-row:3!important;padding-top:12px!important;gap:12px!important}
    body.vx-private.vx-ui-polished #v38ManagerProducts .p-row input:not([type=checkbox]),body.vx-private.vx-ui-polished #v38ManagerProducts .p-row select{font-family:${font}!important;font-size:14px!important;line-height:1.4!important;min-height:38px!important;height:auto!important;padding:8px!important}
    body.vx-private.vx-ui-polished #v38ManagerProducts .p-row .vx-polish-caption{display:block!important;font-size:13px!important;line-height:1.4!important;margin:0 0 6px!important}
    body.vx-private.vx-ui-polished #v38ManagerProducts .p-row .v49-manager-benefit,body.vx-private.vx-ui-polished #v38ManagerProducts .p-row .p-name small,body.vx-private.vx-ui-polished #v38ManagerProducts .v59-vsc-fields label{font-size:13px!important;line-height:1.5!important}
    body.vx-private.vx-ui-polished #v38ManagerProducts .p-row .v59-vsc-anchor{font-size:13px!important;line-height:1.4!important;padding-top:25px!important}
    body.vx-private.vx-ui-polished #v38ManagerProducts .p-row label.vx-check-hit{flex-direction:row!important;min-height:38px!important;padding:6px!important;gap:7px!important;font-size:13px!important}
    body.vx-private.vx-ui-polished #v38ManagerProducts .p-row .vx-check-name{position:static!important;width:auto!important;height:auto!important;overflow:visible!important;clip-path:none!important;font-size:13px!important;line-height:1.4!important}
    body.vx-private.vx-ui-polished #v38ManagerProducts .p-row label.vx-check-hit input[type=checkbox]{width:17px!important;height:17px!important;min-width:17px!important;min-height:17px!important}
    body.vx-private.vx-ui-polished #vxManagerDetailsColumn{gap:12px!important}
    body.vx-private.vx-ui-polished #vxManagerDetailsColumn .panel{padding:13px!important}
    body.vx-private.vx-ui-polished #vxDealerIdentityPanel [data-vx-dealer-search]{width:100%!important;font-size:14px!important;min-height:42px!important;padding:9px 11px!important}
    body.vx-private.vx-ui-polished #vxDealerIdentityPanel [data-vx-dealer-results]{max-height:310px;overflow:auto;border-radius:8px}
    body.vx-private.vx-ui-polished #vxDealerIdentityPanel .vx-store-result{display:grid!important;grid-template-columns:52px minmax(0,1fr);align-items:center;gap:3px 10px!important;padding:11px!important;width:100%!important;text-align:left!important;min-height:66px!important;white-space:normal!important}
    body.vx-private.vx-ui-polished #vxDealerIdentityPanel .vx-store-number{grid-column:1;grid-row:1/3;display:flex;align-items:center;justify-content:center;min-height:34px;border-radius:5px;background:#2b5263;color:#caf2ed;font-size:14px!important;font-weight:700}
    body.vx-private.vx-ui-polished #vxDealerIdentityPanel .vx-store-name{grid-column:2;font-size:14px!important;font-weight:700;line-height:1.4!important;overflow-wrap:anywhere}
    body.vx-private.vx-ui-polished #vxDealerIdentityPanel .vx-store-region{grid-column:2;font-size:13px!important;line-height:1.4!important;color:#b5d0df}
    body.vx-private.vx-ui-polished #vxManagerWaiting{margin:0 0 14px;padding:21px;border:1px solid #4b7487;border-radius:10px;background:linear-gradient(135deg,#1a3b49,#182b3a);color:#ebf7fb}
    body.vx-private.vx-ui-polished #vxManagerWaiting h3{font-size:22px!important;line-height:1.3!important;margin:0 0 8px!important;color:#f3faff!important}
    body.vx-private.vx-ui-polished #vxManagerWaiting p{font-size:15px!important;line-height:1.5!important;max-width:720px;margin:0!important;color:#bed6e1!important}
    body.vx-private.vx-ui-polished #vxManagerWaiting .vx-waiting-actions{display:flex;gap:9px;flex-wrap:wrap;margin-top:17px}
    body.vx-private.vx-ui-polished #vxManagerWaiting button{font-size:14px!important;line-height:1.4!important;min-height:40px!important;padding:9px 13px!important;border-color:#7195a7!important}
    body.vx-private.vx-ui-polished #vxManagerWaiting button:first-child{background:#91ddd3!important;color:#12333a!important;border-color:#91ddd3!important}
    body.vx-private.vx-ui-polished #vxManagerWaiting[hidden]{display:none!important}
    body.vx-private.vx-ui-polished[data-vx-deal-ready="false"] main.vx-commercial-layout{display:flex!important;flex-direction:column!important;align-items:stretch!important;max-width:1440px!important;width:100%!important;margin:0 auto!important}
    body.vx-private.vx-ui-polished[data-vx-deal-ready="false"] #v59MondayProducts{width:100%!important;order:2!important}
    body.vx-private.vx-ui-polished[data-vx-deal-ready="false"] #vxManagerDetailsColumn{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;align-items:start!important;width:100%!important;order:3!important}
    body.vx-private.vx-ui-polished[data-vx-deal-ready="false"] #v38ManagerProducts>.warning{background:#20394a!important;border:1px solid #446679!important;color:#c5dce8!important;font-size:14px!important;line-height:1.5!important;padding:12px!important;border-radius:8px!important}
    body.vx-private.vx-ui-polished #vxManagerWorkspace :is(button,input,select,textarea,label){font-family:${font}!important;font-size:14px!important;line-height:1.5!important}
    body.vx-private.vx-ui-polished #vxManagerWorkspace p,body.vx-private.vx-ui-polished #vxManagerWorkspace small,body.vx-private.vx-ui-polished #vxManagerWorkspace time,body.vx-private.vx-ui-polished #vxManagerWorkspace .vx-followup-notes{font-family:${font}!important;font-size:13px!important;line-height:1.5!important}
    @media(min-width:1100px){body.vx-private.vx-ui-polished[data-vx-deal-ready="true"] main.vx-commercial-layout{grid-template-columns:minmax(0,1fr) 360px!important}}
    @media(max-width:820px){body.vx-private.vx-ui-polished[data-vx-deal-ready="false"] #vxManagerDetailsColumn{grid-template-columns:minmax(0,1fr)!important}body.vx-private.vx-ui-polished #vxManagerLocation #vxManagerRegion{width:126px!important}body.vx-private.vx-ui-polished #vxDealDeskIdentity h1{white-space:normal!important}}
    @container protection-workspace (max-width:700px){
      body.vx-private.vx-ui-polished #v38ManagerProducts .p-row{grid-template-columns:repeat(12,minmax(0,1fr))!important}
      body.vx-private.vx-ui-polished #v38ManagerProducts .p-row>.p-name{grid-column:1/span 8!important}
      body.vx-private.vx-ui-polished #v38ManagerProducts .p-row>.v47-price-tax{grid-column:9/span 4!important}
      body.vx-private.vx-ui-polished #v38ManagerProducts .p-row>.v45-term-cell,body.vx-private.vx-ui-polished #v38ManagerProducts .p-row>.v59-vsc-anchor{grid-column:1/span 6!important;grid-row:2!important}
      body.vx-private.vx-ui-polished #v38ManagerProducts .p-row>.vx-polish-overlap{grid-column:7/span 6!important;grid-row:2!important}
      body.vx-private.vx-ui-polished #v38ManagerProducts .p-row>label.vx-check-hit,body.vx-private.vx-ui-polished #v38ManagerProducts .p-row>.p-plan,body.vx-private.vx-ui-polished #v38ManagerProducts .p-row>.v40-slide-toggle{grid-row:3!important}
      body.vx-private.vx-ui-polished #v38ManagerProducts .p-row>.vx-order-controls{grid-column:1/span 6!important;grid-row:4!important}
      body.vx-private.vx-ui-polished #v38ManagerProducts .p-row>.del{grid-column:12!important;grid-row:4!important}
      body.vx-private.vx-ui-polished #v38ManagerProducts .p-row>.v59-vsc-fields{grid-row:5!important}
      body.vx-private.vx-ui-polished #v38ManagerProducts .p-row label.vx-check-hit{flex-direction:column!important;text-align:center;gap:5px!important}
    }
    @media(forced-colors:active){body.vx-private.vx-ui-polished #vxManagerWaiting{background:Canvas;color:CanvasText;border-color:CanvasText}}
  `;

  function style(doc, id, css) {
    if (!doc?.head) return;
    let node = doc.getElementById(id);
    if (!node) { node = doc.createElement('style'); node.id = id; node.textContent = css; }
    if (doc.head.lastElementChild !== node) doc.head.append(node);
  }
  function make(doc, tag, className, text) {
    const node = doc.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }
  function updateReadyCopy() {
    const status = document.getElementById('snipStatus');
    const text = String(status?.textContent || '').trim();
    if (text.startsWith('Ready. Paste the entire Darwin screen here.') ||
        text.startsWith('Ready for the next deal. First use downloads OCR engine files;')) {
      status.textContent = 'Paste a Darwin screenshot to begin. Review the details, then save the deal to keep it in this browser.';
    }
  }
  function mountHome() {
    if (!document?.body || document.body.classList.contains('vx-private')) return;
    updateReadyCopy();
    style(document, 'vxWorkspacePolishStyles', homeCSS);
    const main = document.querySelector('body>main.container');
    const intro = main?.querySelector(':scope>.intro');
    const imports = main?.querySelector(':scope>.v24-imports');
    const recall = main?.querySelector(':scope>.v49-recall-quick');
    const actions = main?.querySelector(':scope>.v41-launch');
    const search = document.getElementById('vxWorkspaceStoreSearch');
    if (!main || !intro) return;
    // This old development-only claim is inaccurate in the authenticated Site.
    for (const stale of intro.querySelectorAll('.v53-dev-info')) stale.remove();
    let panel = document.getElementById('vxHomeStorePanel');
    if (search && !panel) {
      panel = make(document, 'section', '', ''); panel.id = 'vxHomeStorePanel';
      panel.setAttribute('aria-labelledby', 'vxHomeStoreTitle');
      const text = make(document, 'div', 'vx-home-store-copy', '');
      const title = make(document, 'h2', '', 'Find your dealership'); title.id = 'vxHomeStoreTitle';
      const description = make(document, 'p', '', 'Search store number, dealership name, or region.');
      text.append(title, description); panel.append(text, search); intro.after(panel);
      const input = document.getElementById('vxWorkspaceStoreQuery');
      if (input) input.placeholder = 'Store number, name, or region';
    }
    if (recall && !recall.querySelector('.vx-recall-heading')) {
      const heading = make(document, 'h2', 'vx-recall-heading', 'Pick up a saved deal');
      const text = make(document, 'p', 'vx-recall-intro', 'Recall the customer, vehicle, and protection menu together.');
      recall.prepend(heading, text);
    }
    // Move the existing nodes. Their native listeners, values and focus remain intact.
    let anchor = panel || intro;
    for (const node of [imports, recall, actions]) {
      if (!node) continue;
      if (anchor.nextElementSibling !== node) anchor.after(node);
      anchor = node;
    }
  }
  function managerDoc() {
    try { return typeof v38Manager !== 'undefined' && v38Manager && !v38Manager.closed ? v38Manager.document : null; }
    catch (_) { return null; }
  }
  function hasDeal() {
    const form = typeof state !== 'undefined' ? state.form || {} : {};
    const deal = typeof v34Deal !== 'undefined' ? v34Deal || {} : {};
    const facts = deal.facts || {};
    return !!(deal.products?.length || ['customer','vin','stock','darwinDealNumber'].some(key => String(form[key] || facts[key] || '').trim()));
  }
  function readableManagerControls(doc) {
    // Legacy Manager modules use deeply nested !important font shorthands.
    // Set only these primary controls and labels, after their native render.
    const selectors = [
      '#vxManagerTopline label', '#vxManagerTopline button',
      '#vxManagerTopline input:not([type=checkbox]):not([type=radio])',
      '#vxManagerTopline select', '#v57StoreToggle',
      '#vxManagerRecallRow label', '#vxManagerRecallChoices',
      '#v39First', '#v39Prev', '#v39Next', '#v39Last',
      '#vxLimitedPowertrain label', '#vxLimitedPowertrain label span',
      '#vxLimitedPowertrain label strong', '#vxLimitedPowertrain input:not([type=checkbox])',
      '#vxLimitedPowertrain select',
      '#v38ManagerProducts label', '#v38ManagerProducts .vx-check-name',
      '#v38ManagerProducts .vx-polish-caption',
    ];
    for (const node of doc.querySelectorAll(selectors.join(','))) {
      if (node.style.getPropertyValue('font-size') !== '14px' || node.style.getPropertyPriority('font-size') !== 'important') {
        node.style.setProperty('font-size', '14px', 'important');
      }
      if (node.style.getPropertyValue('line-height') !== '1.4' || node.style.getPropertyPriority('line-height') !== 'important') {
        node.style.setProperty('line-height', '1.4', 'important');
      }
    }
    for (const id of ['v39First','v39Prev','v39Next','v39Last']) {
      const button = doc.getElementById(id);
      if (!button) continue;
      button.style.setProperty('padding', '5px 2px', 'important');
      button.style.setProperty('height', '36px', 'important');
      button.style.setProperty('min-height', '36px', 'important');
    }
  }
  function mountManager() {
    updateReadyCopy();
    const doc = managerDoc();
    if (!doc?.body?.classList.contains('vx-private')) return;
    doc.body.classList.add('vx-ui-polished');
    doc.body.dataset.vxDealReady = String(hasDeal());
    style(doc, 'vxWorkspaceManagerPolishStyles', managerCSS);
    readableManagerControls(doc);
    const products = doc.getElementById('v59MondayProducts');
    const grid = doc.getElementById('v38ManagerProducts');
    if (!products || !grid) return;
    let waiting = doc.getElementById('vxManagerWaiting');
    if (!waiting) {
      waiting = make(doc, 'section', '', ''); waiting.id = 'vxManagerWaiting';
      waiting.setAttribute('aria-labelledby', 'vxManagerWaitingTitle');
      const title = make(doc, 'h3', '', 'Ready for your next deal'); title.id = 'vxManagerWaitingTitle';
      const note = make(doc, 'p', '', 'Import a screenshot or recall a saved deal. Customer details and protection products will fill this workspace.');
      const buttons = make(doc, 'div', 'vx-waiting-actions', '');
      const choose = make(doc, 'button', '', 'Choose screenshot'); choose.type = 'button';
      choose.addEventListener('click', () => doc.getElementById('vxChooseScreenshot')?.click());
      const previous = make(doc, 'button', '', 'Find a saved deal'); previous.type = 'button';
      previous.addEventListener('click', () => {
        const field = doc.getElementById('v49DealNumber');
        field?.focus(); field?.select?.();
      });
      buttons.append(choose, previous); waiting.append(title, note, buttons); grid.before(waiting);
    }
    waiting.hidden = hasDeal();
    if (!waiting.hidden) {
      const warning = grid.querySelector(':scope>.warning');
      if (warning?.textContent.includes('No eligible products. Import')) {
        warning.textContent = 'Protection products appear here after you import or recall a deal.';
      }
    }
  }
  function mount() { mountHome(); mountManager(); }
  if (typeof v38RenderManager === 'function') {
    const render = v38RenderManager;
    v38RenderManager = function () { const value = render.apply(this, arguments); mountManager(); return value; };
  }
  if (typeof v38OpenManager === 'function') {
    const open = v38OpenManager;
    v38OpenManager = function () { const value = open.apply(this, arguments); mountManager(); return value; };
  }
  document.addEventListener('vinoryx:deal-recalled', mount);
  document.addEventListener('vinoryx:deal-history', mountHome);
  globalThis.VXWorkspacePolish = Object.freeze({version:'5.10.5', mount, mountHome, mountManager});
  mount();
})();
