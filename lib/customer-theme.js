/* VINORYX customer-menu review — a familiar, single-lane package comparison.
 * Visual declarations outrank the lazily mounted native white-header styles.
 * Header geometry and camera-fit rules remain owned by the native modules.
 * Scoped styles and a local artwork filter only: native package selection,
 * pricing, payment terms and viewport-fit logic remain the source of truth.
 */
(function vinoryxCustomerTheme() {
  'use strict';
  if (globalThis.VXCustomerTheme) {
    globalThis.VXCustomerTheme.apply();
    return;
  }

  const id = 'vxCustomerThemeStyle';
  const css = `
#v34Menu.v34-menu {
  --vx-menu-ink:#101820;
  --vx-menu-muted:#4f5d6b;
  --vx-menu-blue:#008dce;
  --vx-menu-line:#cbd2d9;
  color:var(--vx-menu-ink)!important;
  background:linear-gradient(180deg,#f8fafcf7,#f7f9fbf0 38%,#f4f7fae3 65%,#edf1f4cf),url('/presentation/mountain-stage-r51025.webp') center/cover no-repeat,#eff3f7!important;
  font-family:Arial,Helvetica,sans-serif!important;
  isolation:isolate;
}
#v34Menu.v34-menu::before,#v34Menu.v34-menu::after {content:'';position:absolute;right:0;bottom:0;width:43%;height:var(--vx-camera-height,112px);pointer-events:none;z-index:-1}
#v34Menu.v34-menu::before {background:repeating-linear-gradient(0deg,#ffffff1a 0 1px,transparent 1px 3px),linear-gradient(135deg,#f7f9fb,#dce4eb 58%,#f5f8fa)!important;border-top-left-radius:100% 100%;box-shadow:inset 0 1px 2px #ffffffb3}
#v34Menu.v34-menu::after {background:none!important;border-top:2px solid #009fdf;border-top-left-radius:100% 100%}
#v34Menu.v34-menu .v34-menu-head {
  position:relative;
  color:#111923!important;
  background:repeating-linear-gradient(0deg,#ffffff20 0 1px,transparent 1px 3px),linear-gradient(110deg,#f7f9fb,#e6edf2 55%,#fff)!important;
  border-top:4px solid #e21c3a!important;
  border-bottom:1px solid #a7b4bf!important;
  box-shadow:0 2px 0 #fff,0 4px 12px #1e354514!important;
  padding:13px 26px;
  gap:20px;
}
#v34Menu.v34-menu .v34-menu-head::after {content:'';position:absolute;left:0;right:0;bottom:0;height:2px;background:linear-gradient(90deg,#70808b,#f6f9fb 34%,#7d8b97 70%,#1abfff)!important;pointer-events:none}
#v34Menu.v34-menu .v34-menu-mark {line-height:1.2;min-width:0}
#v34Menu.v34-menu .v59-menu-brand {gap:12px;letter-spacing:0!important;color:#5b6d7c!important;font-weight:400!important}
#v34Menu.v34-menu img.vx-group1-logo,#v34Menu.v34-menu #vxDealerMenuName>.vx-dealer-group1-logo {background:transparent!important;padding:0!important;border:0!important;border-radius:0!important;box-shadow:none!important;filter:url(#vx-menu-group1-clear)!important;mix-blend-mode:normal!important}
#v34Menu.v34-menu .v34-menu-kicker {color:#526273!important;font-size:11px!important;letter-spacing:1.8px!important;font-weight:600!important}
#v34Menu.v34-menu .vx-menu-personal {border-left:1px solid #4f5a64!important;padding-left:0!important;align-items:center!important;justify-content:center!important;text-align:center!important}
#v34Menu.v34-menu #v34MenuTitle {font-size:clamp(19px,1.7vw,29px)!important;font-weight:750!important;letter-spacing:-.45px!important;line-height:1.15;text-align:center!important;color:#111923!important}
#v34Menu.v34-menu #v34MenuVehicle {font-size:clamp(12px,1vw,17px)!important;font-weight:400!important;color:#526273!important;letter-spacing:.1px!important;text-align:center!important}
#v34Menu.v34-menu #vxOemMenu {max-width:180px!important;height:54px!important;box-sizing:border-box;padding:4px 8px!important;background:linear-gradient(135deg,#fff,#e2e8ee 54%,#fff)!important;border:1px solid #bac6d0!important;border-radius:12px!important;box-shadow:inset 0 1px #fff,0 2px 5px #20344712!important}
#v34Menu.v34-menu #vxOemMenu img {height:42px!important;max-height:42px!important}
#v34Menu.v34-menu #vxDealerMenuName {color:#43586b!important;font-size:14px!important;font-weight:600!important;line-height:1.25}
#v34Menu.v34-menu .v34-menu-mark {color:#acb9c5!important}
#v34Menu.v34-menu .v34-menu-head-actions .v34-menu-btn {background:linear-gradient(#252e37,#10161d)!important;color:#f1f5f8!important;border-color:#62707c!important;border-radius:6px!important;box-shadow:inset 0 1px #ffffff10!important;font-size:12px!important;font-weight:650!important}
#v34Menu.v34-menu .v34-menu-head-actions .v34-menu-btn:hover {background:#263b4a!important;border-color:#38b9f1!important}
#v34Menu.v34-menu .v34-menu-head-actions .v34-menu-btn.cta {background:#08699b!important;border-color:#3ac1ff!important;color:#fff!important}
#v34Menu.v34-menu .v34-menu-body>.v34-menu-panel {background:#ffffffc9!important;border:1px solid #bac5cf!important;border-radius:11px!important;box-shadow:0 4px 16px #1523330b,inset 0 1px #fff!important}
#v34Menu.v34-menu .v34-panel-header {background:linear-gradient(110deg,#fff,#edf1f5)!important;border-bottom:1px solid #d2d9df!important;padding-top:13px!important;padding-bottom:10px!important}
#v34Menu.v34-menu .v34-panel-header h2 {color:#101820!important;letter-spacing:-.35px!important;font-size:20px!important;font-weight:750!important}
#v34Menu.v34-menu .v34-panel-header p {color:#53616e!important;font-size:12px!important;line-height:1.35}
#v34Menu.v34-menu .v34-selected-count {color:#125272!important;background:#eaf7fd!important;border:1px solid #b2d6e8!important;border-radius:5px!important;font-size:11px!important;letter-spacing:.1px!important;font-weight:700!important}
#v34Menu.v34-menu .v38-package-grid {padding-top:13px!important;gap:13px!important}
#v34Menu.v34-menu .v38-tier {background:linear-gradient(160deg,#fff,#edf1f4)!important;border:1px solid #bec8d1!important;border-radius:9px!important;box-shadow:0 2px 6px #14202d0a!important;transition:none}
#v34Menu.v34-menu .v38-tier.premium,#v34Menu.v34-menu .v38-tier.preferred,#v34Menu.v34-menu .v38-tier.value {border-color:#bec8d1!important}
#v34Menu.v34-menu .v38-tier.active {outline:2px solid #008fce!important;outline-offset:0!important;border-color:#008fce!important;box-shadow:0 0 0 4px #009ed512!important}
#v34Menu.v34-menu .v38-tier.over {outline:3px dashed #008fce!important;outline-offset:-3px!important;background:#f0faff!important}
#v34Menu.v34-menu .v38-tier-header,#v34Menu.v34-menu .v38-tier.preferred .v38-tier-header,#v34Menu.v34-menu .v38-tier.value .v38-tier-header {
  background:repeating-linear-gradient(135deg,#ffffff04 0 1px,transparent 1px 4px),linear-gradient(110deg,#0d1319,#252e37)!important;
  border:1px solid #323e48!important;border-bottom:2px solid #9aa7b2!important;border-radius:6px!important;color:#fff!important;
  box-shadow:inset 0 1px #ffffff12!important;
}
#v34Menu.v34-menu .v38-tier.active .v38-tier-header {border-bottom-color:#24c2ff!important}
#v34Menu.v34-menu .v38-tier-header b {font-size:19px!important;font-weight:750!important;letter-spacing:-.3px!important}
#v34Menu.v34-menu .v38-tier-header small {color:#c4ced7!important;font-size:11px!important;font-weight:400!important}
#v34Menu.v34-menu .v38-tier-selected {color:#bcf0ff!important;background:#007daf33!important;border:1px solid #0d9ac8!important;border-radius:4px!important;padding:4px 5px;font-size:9px!important;font-weight:750!important;letter-spacing:.45px!important}
#v34Menu.v34-menu .vx-menu-products {scrollbar-color:#9cabba #e8edf2}
#v34Menu.v34-menu .v38-item {background:#fff!important;border-color:#d2dbe3!important;border-left-color:var(--v38-accent,#7891a7)!important;border-radius:6px!important;box-shadow:0 1px 0 #ffffffa6!important;color:#16212c!important}
#v34Menu.v34-menu .v49-item-title {color:#17232e!important;font-size:14px!important;font-weight:750!important;line-height:1.28!important}
#v34Menu.v34-menu .v49-item-benefit {color:#53616d!important;font-size:12px!important;font-weight:400!important;line-height:1.35!important}
#v34Menu.v34-menu .v49-item-term {color:#314d60!important;font-size:11px!important;font-weight:650!important;line-height:1.32!important}
#v34Menu.v34-menu .vx-menu-options {color:#536a7b!important;border-radius:4px!important}
#v34Menu.v34-menu .vx-menu-options:hover {background:#edf8fe!important;border-color:#8ac8e2!important;color:#006796!important}
#v34Menu.v34-menu .v38-tier-placeholder {border-color:#b7c4cf!important;color:#556574!important;background:#f6f8fa!important}
#v34Menu.v34-menu .v38-tier .v43-tier-payment {
  background:linear-gradient(120deg,#fff,#e9eef3)!important;
  color:#101820!important;border:1px solid #b8c5d0!important;border-top:3px solid #8b9ba9!important;border-radius:6px!important;
  box-shadow:inset 0 1px #fff,0 1px 2px #0f1b280a!important;
}
#v34Menu.v34-menu .v43-payment-label {color:#4b5c6c!important;font-weight:700!important;letter-spacing:.8px!important}
#v34Menu.v34-menu .v38-tier .v43-payment-value {color:#101820!important;font-variant-numeric:tabular-nums;font-weight:750!important;letter-spacing:-.7px!important}
#v34Menu.v34-menu .v43-payment-extra {color:#24556f!important}
#v34Menu.v34-menu .v43-payment-qualifier {color:#4f5d6b!important}
#v34Menu.v34-menu .vx-menu-payment-term {color:#344e61!important;font-size:12px!important;font-weight:600!important}
#v34Menu.v34-menu .vx-menu-spp-term {color:#2e5d70!important}
#v34Menu.v34-menu .v38-tier.active .v43-tier-payment {background:linear-gradient(120deg,#0c131a,#202c37)!important;border-color:#405969!important;border-top-color:#13b8ff!important;box-shadow:inset 0 1px #72d9ff33!important;color:#fff!important}
#v34Menu.v34-menu .v38-tier.active .v43-payment-value {color:#fff!important}
#v34Menu.v34-menu .v38-tier.active .v43-payment-label {color:#bdcdd9!important}
#v34Menu.v34-menu .v38-tier.active .v43-payment-extra {color:#b5e8fa!important}
#v34Menu.v34-menu .v38-tier.active .v43-payment-qualifier {color:#c0ced9!important}
#v34Menu.v34-menu .v38-tier.active .vx-menu-payment-term {color:#e1edf5!important}
#v34Menu.v34-menu .v38-tier.active .vx-menu-spp-term {color:#b5e8fa!important}
#v34Menu.v34-menu .v34-menu-footer {color:#465565!important;right:44%;font-size:11px!important;line-height:1.4}
#v34Menu.v34-menu .v34-menu-footer #vxMenuStatus {color:#315b59!important}
#v34Menu.v34-menu .vx-menu-details {color:#243f51!important}
#v34Menu.v34-menu .vx-menu-details>summary {background:linear-gradient(#fff,#e8edf1)!important;border-color:#b8c5d0!important;border-radius:5px!important;color:#203c4d!important}
#v34Menu.v34-menu .vx-menu-details[open]>summary {background:#e9f6fd!important;border-color:#6eb8db!important}
#v34Menu.v34-menu .vx-menu-details-body {border-color:#a6b8c7!important;border-top:3px solid #008fce!important;box-shadow:0 10px 32px #0e1b2a26!important;background:#fbfcfd!important;color:#243d4e!important}
#v34Menu.v34-menu button:focus-visible,#v34Menu.v34-menu summary:focus-visible,#v34Menu.v34-menu .vx-menu-products:focus-visible {outline:3px solid #008acb!important;outline-offset:3px!important}
#v34Menu.v34-menu .v38-tier-headbutton:focus-visible {outline-color:#63d0ff!important}
#v34Menu.v34-menu .v38-tier.active .v43-tier-payment:focus-visible {outline-color:#008acb!important}
#vxProductOptions {color:#17232e!important;border:1px solid #a9b6c2!important;border-top:4px solid #e21c3a!important;background:linear-gradient(145deg,#fff,#edf1f5)!important;box-shadow:0 16px 50px #050b1740!important;border-radius:10px!important}
#vxProductOptions::backdrop {background:#08121c80!important}
#vxProductOptions h2 {color:#101820!important}
#vxProductOptions p {color:#52616d!important}
#vxProductOptions button {background:#fff!important;border-color:#b7c6d2!important;color:#1c3b50!important;border-radius:5px!important}
#vxProductOptions button:hover {background:#eaf7fd!important;border-color:#80bfdd!important}
#vxProductOptions .vx-option-close {background:linear-gradient(#25323d,#0e1821)!important;color:#fff!important;border-color:#377391!important;border-bottom:2px solid #10b6f6!important}
#vxProductOptions .vx-option-remove {color:#9c1d36!important;border-color:#d9a9b1!important;background:#fff!important}
#vxProductOptions button:focus-visible {outline:3px solid #008acb!important;outline-offset:2px!important}
/* Keep the presentation's identity band and scenic setting. The menu uses
 * quiet surfaces so product terms and the existing payment engine lead. */
#v34Menu.v34-menu[data-vx-menu-design="familiar"] .v34-menu-head {padding:5px 4.1%!important;min-height:94px;box-sizing:border-box}
#v34Menu.v34-menu[data-vx-menu-design="familiar"] .v34-menu-head::before {display:none}
#v34Menu.v34-menu[data-vx-menu-design="familiar"] .v34-menu-head::after {left:4.1%;right:auto;width:90px;height:2px;background:linear-gradient(90deg,#00a9ef,#7ccff0)!important}
#v34Menu.v34-menu[data-vx-menu-design="familiar"] .vx-menu-personal {position:relative;z-index:1;border-left:0!important}
#v34Menu.v34-menu[data-vx-menu-design="familiar"] .v34-menu-body {padding:8px 24px var(--vx-camera-height,112px)!important}
#v34Menu.v34-menu[data-vx-menu-design="familiar"] .v34-menu-body>.v34-menu-panel {background:transparent!important;border:0!important;border-radius:0!important;box-shadow:none!important}
#v34Menu.v34-menu[data-vx-menu-design="familiar"] .v34-panel-header {padding:0 4px 5px!important;background:transparent!important;border:0!important}
#v34Menu.v34-menu[data-vx-menu-design="familiar"] .v34-panel-header h2 {font-size:23px!important;line-height:1.2;letter-spacing:-.6px!important}
#v34Menu.v34-menu[data-vx-menu-design="familiar"] .v34-panel-header p {font-size:13px!important;margin:3px 0 0!important}
#v34Menu.v34-menu[data-vx-menu-design="familiar"] .v34-selected-count {background:transparent!important;border:0!important;color:#5a6875!important;font-weight:500!important;font-size:12px!important}
#v34Menu.v34-menu[data-vx-menu-design="familiar"] .v38-package-grid {gap:16px!important;padding:3px 3px 10px!important}
#v34Menu.v34-menu[data-vx-menu-design="familiar"] .v38-tier {background:linear-gradient(150deg,#fff,#f8fafcf5)!important;border:1px solid #c8d1d9!important;border-radius:16px!important;padding:8px!important;gap:5px!important;box-shadow:0 4px 14px #182b3c0b!important}
#v34Menu.v34-menu[data-vx-menu-design="familiar"] .v38-tier.active {outline:2px solid #008fce!important;outline-offset:0!important;box-shadow:0 5px 18px #008fce0d!important}
#v34Menu.v34-menu[data-vx-menu-design="familiar"] .v38-tier .v38-tier-header {order:0;background:linear-gradient(135deg,#fff,#e9eef2 55%,#f6f9fb)!important;border:0!important;border-radius:9px!important;box-shadow:inset 0 1px #fff!important;box-sizing:border-box;min-height:28px!important;padding:0 5px 2px!important;color:#142231!important;align-items:center!important}
#v34Menu.v34-menu[data-vx-menu-design="familiar"] .v38-tier-header b {font-size:21px!important;color:#142231!important;font-weight:700!important}
#v34Menu.v34-menu[data-vx-menu-design="familiar"] .v38-tier-headbutton {display:flex;align-items:baseline;gap:9px;padding:0!important}
#v34Menu.v34-menu[data-vx-menu-design="familiar"] .v38-tier-header small {display:block!important;color:#5c6c79!important;font-size:12px!important;white-space:nowrap}
#v34Menu.v34-menu[data-vx-menu-design="familiar"] .v38-tier-selected {background:#e8f6fc!important;border:0!important;border-radius:4px!important;color:#006998!important;font-size:10px!important;letter-spacing:.6px!important;padding:5px 7px!important}
#v34Menu.v34-menu[data-vx-menu-design="familiar"] .v38-tier .v43-tier-payment {order:3;flex:0 0 auto!important;display:grid!important;grid-template-columns:minmax(0,1fr) auto;min-height:78px!important;margin:0!important;padding:7px 11px!important;gap:2px 7px!important;justify-content:stretch!important;background:linear-gradient(135deg,#f5f8fa,#e9eff3)!important;border:0!important;border-top:2px solid #c9d3dc!important;border-radius:10px!important;box-shadow:inset 0 1px #fff!important;color:#142231!important}
#v34Menu.v34-menu[data-vx-menu-design="familiar"] .v38-tier.active .v43-tier-payment {background:#edf7fc!important;border-top-color:#009fd9!important}
#v34Menu.v34-menu[data-vx-menu-design="familiar"] .v38-tier .v43-payment-label {grid-row:1;grid-column:1/-1;color:#4e626f!important;font-size:10px!important;letter-spacing:.65px!important;line-height:1.2!important}
#v34Menu.v34-menu[data-vx-menu-design="familiar"] .v38-tier .v43-payment-value {grid-row:2;grid-column:1;color:#101c28!important;font-size:30px!important;letter-spacing:-1px!important;line-height:1.12!important}
#v34Menu.v34-menu[data-vx-menu-design="familiar"] .v38-tier .vx-menu-payment-term {grid-row:2;grid-column:2;align-self:center;color:#435767!important;font-size:12px!important;line-height:1.2!important}
#v34Menu.v34-menu[data-vx-menu-design="familiar"] .v38-tier .v43-payment-qualifier {grid-row:4;grid-column:1/-1;color:#536574!important;font-size:10px!important;line-height:1.2!important}
#v34Menu.v34-menu[data-vx-menu-design="familiar"] .v38-tier .v43-payment-extra {grid-row:3;grid-column:1}
#v34Menu.v34-menu[data-vx-menu-design="familiar"] .v38-tier .vx-menu-spp-term {grid-row:3;grid-column:2}
#v34Menu.v34-menu[data-vx-menu-design="familiar"] .v43-payment-extra,#v34Menu.v34-menu[data-vx-menu-design="familiar"] .vx-menu-spp-term {color:#176574!important;font-size:12px!important;line-height:1.25!important}
#v34Menu.v34-menu[data-vx-menu-design="familiar"] .vx-menu-products {order:1;flex:1 1 0!important;min-height:0!important;display:flex!important;flex-direction:column!important;gap:3px!important;padding:0!important;scrollbar-width:thin}
#v34Menu.v34-menu[data-vx-menu-design="familiar"] .v38-item {background:color-mix(in srgb,var(--v38-accent,#7891a7) 6%,#fff)!important;border:1px solid color-mix(in srgb,var(--v38-accent,#7891a7) 21%,#fff)!important;border-left:3px solid var(--v38-accent,#8b9eae)!important;border-radius:8px!important;box-shadow:inset 0 1px #ffffffb3!important;min-height:0!important;padding:0!important;gap:5px!important;flex:none!important}
#v34Menu.v34-menu[data-vx-menu-design="familiar"] .v38-item-name {width:100%;min-width:0;gap:0!important;display:block!important}
#v34Menu.v34-menu[data-vx-menu-design="familiar"] .vx-menu-product-info {width:100%;min-width:0;margin:0;color:#263a4b}
#v34Menu.v34-menu[data-vx-menu-design="familiar"] .vx-menu-product-summary {display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:baseline;gap:3px 8px;position:relative;padding:6px 19px 6px 8px;border:0;border-radius:7px;list-style:none;cursor:pointer;min-height:40px;box-sizing:border-box}
#v34Menu.v34-menu[data-vx-menu-design="familiar"] .vx-menu-product-summary::-webkit-details-marker {display:none}
#v34Menu.v34-menu[data-vx-menu-design="familiar"] .vx-menu-product-summary::after {content:'+';position:absolute;right:3px;top:8px;font:400 15px/1 Arial;color:#6c7e8b}
#v34Menu.v34-menu[data-vx-menu-design="familiar"] .vx-menu-product-info[open]>.vx-menu-product-summary::after {content:'−'}
#v34Menu.v34-menu[data-vx-menu-design="familiar"] .vx-menu-product-summary:hover {background:#f0f7fb}
#v34Menu.v34-menu[data-vx-menu-design="familiar"] .v49-item-title {grid-row:1;grid-column:1;font-size:14px!important;line-height:1.2!important;color:#172b3b!important;font-weight:700!important;overflow-wrap:break-word}
#v34Menu.v34-menu[data-vx-menu-design="familiar"] .v49-item-term {grid-row:1;grid-column:2;text-align:right;font-size:12px!important;line-height:1.2!important;color:#405b70!important;font-weight:600!important}
#v34Menu.v34-menu[data-vx-menu-design="familiar"] .vx-menu-product-body {padding:5px 10px 10px 8px;background:#ffffff9c;border-top:1px solid #dce5eb;border-radius:0 0 6px 6px;font-size:13px;line-height:1.4}
#v34Menu.v34-menu[data-vx-menu-design="familiar"] .v49-item-benefit {grid-row:2;grid-column:1/-1;font-size:13px!important;line-height:1.28!important;color:#3c5265!important;white-space:normal!important;overflow:visible!important;display:block!important}
#v34Menu.v34-menu[data-vx-menu-design="familiar"] .vx-menu-full-benefit {margin:0 0 7px;font-size:13px;line-height:1.4;color:#3c5265}
#v34Menu.v34-menu[data-vx-menu-design="familiar"] .vx-menu-options {margin:5px 0}
#v34Menu.v34-menu[data-vx-menu-design="familiar"] .v34-menu-footer {left:28px;right:44%;font-size:11px!important}
#v34Menu.v34-menu[data-vx-menu-design="familiar"] #vxIncludedWarrantyMenu {margin:4px 3px 0!important;padding:7px 10px!important;font-size:12px!important;line-height:1.35!important;border-radius:6px!important;flex:none}
@media(max-width:1100px) {
  #v34Menu.v34-menu[data-vx-menu-design="familiar"] .v34-menu-body {padding-left:12px!important;padding-right:12px!important}
  #v34Menu.v34-menu[data-vx-menu-design="familiar"] .v38-package-grid {gap:9px!important}
  #v34Menu.v34-menu[data-vx-menu-design="familiar"] .v38-tier {padding:7px!important}
}
@media(max-height:760px) {
  #v34Menu.v34-menu[data-vx-menu-design="familiar"] .v34-menu-head {min-height:82px;padding-top:7px;padding-bottom:7px}
  #v34Menu.v34-menu[data-vx-menu-design="familiar"] .v34-panel-header {padding-bottom:8px!important}
  #v34Menu.v34-menu[data-vx-menu-design="familiar"] .v34-panel-header h2 {font-size:22px!important}
  #v34Menu.v34-menu[data-vx-menu-design="familiar"] .v38-tier {gap:5px!important;padding:7px!important}
  #v34Menu.v34-menu[data-vx-menu-design="familiar"] .vx-menu-product-summary {padding-top:4px;padding-bottom:4px;min-height:38px}
}
@media(max-width:1100px) {
  #v34Menu.v34-menu .vx-menu-personal {padding-left:16px}
  #v34Menu.v34-menu .v34-menu-kicker {font-size:9px!important;letter-spacing:1px!important}
  #v34Menu.v34-menu .v59-menu-brand {gap:6px}
  #v34Menu.v34-menu .v38-package-grid {gap:8px!important;padding-top:10px!important}
  #v34Menu.v34-menu .v38-tier-header b {font-size:17px!important}
  #v34Menu.v34-menu .v49-item-title {font-size:13px!important}
  #v34Menu.v34-menu .v49-item-benefit {font-size:11px!important}
}
@media(max-width:800px) {
  #v34Menu.v34-menu .v34-menu-head {padding:9px 12px;gap:10px}
  #v34Menu.v34-menu .vx-menu-personal {padding-left:10px;gap:3px 7px}
  #v34Menu.v34-menu .v34-menu-kicker {font-size:8px!important;letter-spacing:.7px!important}
  #v34Menu.v34-menu #v34MenuTitle {font-size:17px!important}
  #v34Menu.v34-menu #v34MenuVehicle {font-size:11px!important}
  #v34Menu.v34-menu #vxOemMenu {max-width:130px!important;height:46px!important;padding:4px 7px!important}
  #v34Menu.v34-menu #vxOemMenu img {height:36px!important;max-height:36px!important}
  #v34Menu.v34-menu #vxDealerMenuName {font-size:12px!important}
  #v34Menu.v34-menu .v34-panel-header h2 {font-size:17px!important}
  #v34Menu.v34-menu .v38-tier-header b {font-size:15px!important}
  #v34Menu.v34-menu .v38-tier-selected {font-size:8px!important;padding:3px}
  #v34Menu.v34-menu .v49-item-title {font-size:12px!important}
  #v34Menu.v34-menu .v49-item-benefit {font-size:10.5px!important}
  #v34Menu.v34-menu .v49-item-term {font-size:10px!important}
  #v34Menu.v34-menu .vx-menu-payment-term {font-size:10.5px!important}
  #v34Menu.v34-menu .v34-menu-footer {font-size:10px!important;right:40%}
}
@media(max-height:760px) {
  #v34Menu.v34-menu .v34-menu-head {padding-top:8px;padding-bottom:8px}
  #v34Menu.v34-menu .v34-panel-header {padding-top:9px!important;padding-bottom:7px!important}
  #v34Menu.v34-menu .v49-item-title {font-size:13px!important}
  #v34Menu.v34-menu .v49-item-benefit {font-size:11px!important}
  #v34Menu.v34-menu .v49-item-term {font-size:10.5px!important}
}
@media(max-height:510px) {
  #v34Menu.v34-menu .v34-menu-head {padding-top:5px;padding-bottom:5px}
  #v34Menu.v34-menu .v34-panel-header {padding-top:5px!important;padding-bottom:4px!important}
  #v34Menu.v34-menu .v34-panel-header h2 {font-size:15px!important}
  #v34Menu.v34-menu .v38-package-grid {padding-top:6px!important}
  #v34Menu.v34-menu .v38-tier-header b {font-size:14px!important}
  #v34Menu.v34-menu .v43-payment-label,#v34Menu.v34-menu .v43-payment-qualifier {font-size:9px!important}
  #v34Menu.v34-menu .v34-menu-footer {font-size:9px!important}
}
@media(forced-colors:active) {
  #v34Menu.v34-menu {background:Canvas!important;color:CanvasText!important}
  #v34Menu.v34-menu::before,#v34Menu.v34-menu::after,#v34Menu.v34-menu .v34-menu-head::after {display:none}
  #v34Menu.v34-menu .v34-menu-head,#v34Menu.v34-menu .v34-panel-header,#v34Menu.v34-menu .v38-tier,#v34Menu.v34-menu .v38-tier-header,#v34Menu.v34-menu .v43-tier-payment,#vxProductOptions {background:Canvas!important;color:CanvasText!important;box-shadow:none!important;border:1px solid CanvasText!important}
  #v34Menu.v34-menu .v38-tier.active {outline-color:Highlight!important}
  #v34Menu.v34-menu .v43-payment-value,#v34Menu.v34-menu .v43-payment-label,#v34Menu.v34-menu .v43-payment-extra,#v34Menu.v34-menu .v43-payment-qualifier,#v34Menu.v34-menu .vx-menu-payment-term {color:CanvasText!important}
  #v34Menu.v34-menu button:focus-visible,#v34Menu.v34-menu summary:focus-visible,#vxProductOptions button:focus-visible {outline-color:Highlight!important}
}
`;

  function menuBrandFilter() {
    const menu = document.getElementById('v34Menu');
    globalThis.VXGroup1Logo?.install(document,menu,'vx-menu-group1-clear');
  }

  function apply() {
    if (!document.getElementById(id)) {
      const sheet = document.createElement('style');
      sheet.id = id;
      sheet.textContent = css;
      document.head.appendChild(sheet);
    }
    // Keep the exact source glyphs and red brand color. The menu carries its
    // own filter so it can be opened before a slide has ever been rendered.
    // Its customer-window clone receives these same inert SVG definitions.
    menuBrandFilter();
    decorateProducts();
  }

  function decorateProducts() {
    const menu = document.getElementById('v34Menu');
    if (!menu) return;
    menu.dataset.vxMenuDesign = 'familiar';
    for (const item of menu.querySelectorAll('.v38-item[data-v38-product]')) {
      const label = item.querySelector('.v38-item-name');
      if (!label || label.querySelector('.vx-menu-product-info')) continue;
      const title = label.querySelector('.v49-item-title');
      if (!title) continue;
      // Move the existing nodes, never reconstruct coverage or calculate prices.
      // This retains brochures, contract-basis disclosures and their handlers.
      const term = label.querySelector('.v49-item-term');
      const benefit = label.querySelector('.v49-item-benefit');
      const detail = document.createElement('details');
      detail.className = 'vx-menu-product-info';
      const summary = document.createElement('summary');
      summary.className = 'vx-menu-product-summary';
      summary.appendChild(title);
      if (benefit) summary.appendChild(benefit);
      if (term) summary.appendChild(term);
      const body = document.createElement('div');
      body.className = 'vx-menu-product-body';
      // Only known stock copy gets a shorter reading line. A manager's custom
      // description is never rewritten; the full stock wording stays available.
      const fullBenefit = benefit?.textContent?.trim() || '';
      const concise = conciseBenefits.get(fullBenefit);
      if (concise) {
        benefit.textContent = concise;
        benefit.setAttribute('title', fullBenefit);
        const full = document.createElement('p');
        full.className = 'vx-menu-full-benefit';
        full.textContent = fullBenefit;
        body.appendChild(full);
      }
      if (term && /^Term:\s*/.test(term.textContent || '')) {
        term.setAttribute('title', term.textContent);
        term.textContent = term.textContent.replace(/^Term:\s*/, '');
      }
      while (label.firstChild) body.appendChild(label.firstChild);
      detail.appendChild(summary); detail.appendChild(body); label.appendChild(detail);
    }
  }
  const conciseBenefits = new Map([
    ['Covered mechanical, electrical & high-tech repairs: eligible infotainment, navigation and driver-assistance systems.', 'Covered mechanical, electrical and high-tech repairs.'],
    ['Interior stains & tears, exterior finish; windshield repair, replacement, applicable reprogramming & recalibration', 'Interior, exterior and eligible windshield protection.'],
    ['Paintless repair for eligible door dings and minor dents while preserving the factory finish', 'Paintless repair for eligible door dings and minor dents.'],
    ['Lost or damaged key and remote replacement, including eligible transponder programming', 'Key and remote replacement, with eligible programming.'],
    ['Potholes and road debris: eligible tire and wheel repair or replacement', 'Eligible tire and wheel repairs from road hazards.'],
    ['Helps address an eligible loan shortfall after a declared total loss', 'Eligible loan shortfall following a declared total loss.']
  ]);
  for (const name of ['v38RenderBoard','v38RenderMenu']) {
    const previous = globalThis[name];
    if (typeof previous !== 'function') continue;
    globalThis[name] = function(...args) {const result = previous.apply(this,args); apply(); return result;};
  }
  globalThis.VXCustomerTheme = Object.freeze({version:'R5.10.25-menu-draft',apply,decorateProducts});
  apply();
})();
