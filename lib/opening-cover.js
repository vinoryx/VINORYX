/* VINORYX R5.10.25 — mountain atmosphere, light steel and rounded coverage panels.
 * Live identities, existing manufacturer artwork and OEM photos stay native.
 * One local scenic asset is reused across slides; it never rebuilds deal data.
 */
(function vinoryxOpeningCover() {
  'use strict';
  if (globalThis.VXOpeningCover || typeof liveRenderSlide !== 'function') return;

  const NS = 'http://www.w3.org/2000/svg';
  const clean = value => String(value ?? '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').trim().replace(/\s+/g, ' ');
  const palette = {ink:'#111923', muted:'#526273', rule:'#c5cdd5', red:'#ed1834', blue:'#00aaff'};
  let measuring = null, refreshing = false;

  function currentStep() { return typeof liveState !== 'undefined' ? liveState.steps?.[liveState.index] : null; }
  function isOpening(xml) {
    if (typeof liveState === 'undefined' || liveState.index !== 0) return false;
    const step = currentStep();
    if (!step || step.kind === 'catalog' || step.kind === 'custom') return false;
    const source = typeof xml === 'string' ? xml : step.xml || '';
    return /^welcome$/i.test(clean(step.label)) || /BIND_welcome_customer|Congratulations on your (?:new )?vehicle|Welcome to Group 1/i.test(source);
  }
  function sameDeal() {
    if (typeof liveState === 'undefined') return false;
    const current = globalThis.VXDealSession?.epoch;
    if (current !== undefined && liveState.vxDealEpoch !== undefined && current !== liveState.vxDealEpoch) return false;
    // Imports can update identity fields before the rebuilt deck is committed.
    // An old vehicle must not acquire the current buyer during that interval.
    const shown = liveState.f || {};
    const active = {
      ...(typeof state !== 'undefined' ? state.form : {}),
      ...(typeof v34Deal !== 'undefined' ? v34Deal.facts : {})
    };
    const identity = value => clean(value).toUpperCase();
    return !['vin', 'stock', 'darwinDealNumber'].some(key =>
      identity(shown[key]) && identity(active[key]) && identity(shown[key]) !== identity(active[key]));
  }
  function yearMakeModel(f) {
    const make = typeof canonicalMakeDisplay === 'function' ? canonicalMakeDisplay(f?.make) : clean(f?.make);
    const model = typeof canonicalModel === 'function' ? canonicalModel(f?.model, make) : clean(f?.model);
    return [clean(f?.year), clean(make), clean(model)].filter(Boolean).join(' ');
  }
  function details() {
    const live = typeof liveState !== 'undefined' ? liveState : {};
    const f = sameDeal() && !live.steps?.[0]?.introOnly ? live.f || {} : {};
    const identity = sameDeal() && !live.steps?.[0]?.introOnly ? globalThis.VXCustomerPersonalization?.identity?.() : null;
    const customer = clean(identity?.names ?? [f.customer, f.coBuyer].filter(Boolean).join(' & '));
    const headerVehicle = yearMakeModel(f);
    // Present the car clearly. Trim/package data remains in the deal for the
    // decoder and product workflow; the opening title uses year/make/model.
    const vehicle = headerVehicle;
    const manager = clean(live.c?.manager || f.manager || (typeof state !== 'undefined' && state.form?.manager) || '');
    return {customer, headerVehicle, vehicle, manager};
  }
  function element(name, attributes = {}, text) {
    const node = document.createElementNS(NS, name);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function fittedSize(text, size, width, weight = 600) {
    try {
      if (!measuring) measuring = document.createElement('canvas').getContext('2d');
      measuring.font = weight + ' ' + size + 'px Arial';
      const measured = measuring.measureText(text).width;
      return Math.min(size, size * width / Math.max(1, measured));
    } catch (_) { return Math.min(size, width / Math.max(1, text.length * .56)); }
  }
  function setText(node, value, size, width, weight = 600) {
    if (!node) return;
    if (node.textContent !== value) node.textContent = value;
    const next = fittedSize(value, size, width, weight).toFixed(2);
    if (node.getAttribute('font-size') !== next) node.setAttribute('font-size', next);
  }
  function text(svg, key, x, y, value, size, width, extra = {}) {
    const node = element('text', {x,y,fill:palette.ink,'font-family':'Arial, Helvetica, sans-serif','font-weight':600,'data-vx-cover-field':key,...extra});
    setText(node,value,size,width,Number(extra['font-weight']) || 600);
    svg.appendChild(node);
    return node;
  }
  function gradient(defs, id, stops, attributes = {}) {
    const node = element('linearGradient',{id,x1:0,y1:0,x2:0,y2:1,...attributes});
    for (const [offset,color,opacity] of stops) node.appendChild(element('stop',{offset,'stop-color':color,...(opacity === undefined ? {} : {'stop-opacity':opacity})}));
    defs.appendChild(node);
  }
  function themeDefinitions(svg) {
    if (svg.querySelector('[data-vx-theme-defs]')) return;
    const defs=element('defs',{'data-vx-theme-defs':''});
    gradient(defs,'vx-carbon-base',[[0,'#171b20'],[.55,'#080a0d'],[1,'#1d242c']]);
    gradient(defs,'vx-silver-rim',[[0,'#f3f6f8'],[.22,'#697782'],[.48,'#d4dce2'],[1,'#363f48']]);
    gradient(defs,'vx-silver-field',[[0,'#e3e8ee'],[.25,'#f9fafc'],[.64,'#ffffff'],[1,'#edf1f5']]);
    gradient(defs,'vx-silver-card',[[0,'#ffffff'],[1,'#e9eef3']]);
    gradient(defs,'vx-steel-header',[[0,'#f7f9fb'],[.46,'#e6edf2'],[1,'#ffffff']]);
    gradient(defs,'vx-blue-edge',[[0,'#1785ff'],[.5,'#63d7ff'],[1,'#008dff']],{x1:0,y1:0,x2:1,y2:0});
    gradient(defs,'vx-scene-opening-veil',[[0,'#fff',.94],[.18,'#fff',.88],[.4,'#fff',.12],[.53,'#fff',0],[1,'#fff',0]]);
    gradient(defs,'vx-scene-content-veil',[[0,'#fff',.995],[.43,'#fff',.985],[.7,'#fff',.96],[1,'#fff',.91]]);
    gradient(defs,'vx-scene-footer-shade',[[0,'#08121c',0],[1,'#08121c',.66]]);
    const carbon=element('pattern',{id:'vx-carbon-weave',width:8,height:8,patternUnits:'userSpaceOnUse'});
    carbon.appendChild(element('path',{d:'M-2 2L2-2M0 8L8 0M6 10L10 6',stroke:'#7d8790','stroke-width':1,'stroke-opacity':.11}));
    carbon.appendChild(element('path',{d:'M-1 5L5-1M3 9L9 3',stroke:'#000','stroke-width':2,'stroke-opacity':.26}));
    defs.appendChild(carbon);
    const steel=element('pattern',{id:'vx-steel-grain',width:6,height:6,patternUnits:'userSpaceOnUse'});
    steel.appendChild(element('path',{d:'M0 1H6M0 4H6',stroke:'#697d8f','stroke-width':.5,'stroke-opacity':.045}));
    defs.appendChild(steel);
    // Only the native 1600-unit overview uses these audited pastel panels.
    // CSS softens their corners without replacing nodes, moving content or
    // changing graph lanes/reveal wrappers. Other coordinate systems keep
    // their existing radii; no selector targets masks or clip paths.
    const panels=element('style',{'data-vx-rounded-panel-theme':''});
    panels.textContent=`
svg.vx-shared-header-art[viewBox="0 0 1600 900"] rect:is([fill="#f0f6ff"],[fill="#f2f8f5"],[fill="#fff4f6"]) {rx:18px;ry:18px;stroke-width:1.2px;filter:drop-shadow(0 2px 2px #213a5008)}
svg.vx-shared-header-art[viewBox="0 0 1600 900"] rect:is([fill="#eef7f5"],[fill="#f5effa"],[fill="#fff8eb"],[fill="#eef6ff"],[fill="#edf8f5"],[fill="#f1f9f3"],[fill="#f5f2ff"],[fill="#f4f7fb"],[fill="#fff5f6"]) {rx:16px;ry:16px;stroke-width:1.2px;filter:drop-shadow(0 2px 2px #213a5008)}
`;
    defs.appendChild(panels);
    // Each serialized slide carries its own alpha filter. The logo therefore
    // remains clear even when projected into an isolated customer window.
    if (globalThis.VXGroup1Logo) defs.appendChild(globalThis.VXGroup1Logo.createFilter(document,'vx-group1-clear'));
    svg.appendChild(defs);
  }
  function renderSurface(svg,{scale=1,opening=false}={}) {
    if(svg.querySelector('[data-vx-presentation-surface]')) return;
    themeDefinitions(svg);
    const surface=element('g',{'data-vx-presentation-surface':'','aria-hidden':'true','pointer-events':'none',...(scale!==1?{transform:'scale('+scale+')'}:{})});
    surface.appendChild(element('rect',{x:0,y:130,width:1600,height:770,fill:'url(#vx-silver-field)'}));
    // One static, same-origin photograph is shared by every slide and the menu.
    // The native silver base remains a fallback if the asset is unavailable.
    surface.appendChild(element('image',{href:'/presentation/mountain-stage-r51025.webp',x:0,y:0,width:1600,height:900,preserveAspectRatio:'xMidYMid slice','data-vx-scenic-background':'mountain-stage'}));
    surface.appendChild(element('rect',{x:0,y:130,width:1600,height:770,fill:opening?'url(#vx-scene-opening-veil)':'url(#vx-scene-content-veil)'}));
    surface.appendChild(element('path',{d:'M1100 130H1600V560L1376 666L1600 286V130Z',fill:'#fff',opacity:opening ? .22 : .12}));
    if(opening) {
      surface.appendChild(element('rect',{x:0,y:792,width:1600,height:108,fill:'url(#vx-scene-footer-shade)'}));
    } else {
      // Decoration stays inside the existing camera area, clear of native
      // footers and legal copy. Graphs/reveal groups retain their coordinates.
      surface.appendChild(element('path',{d:'M1270 900Q1490 832 1600 732V900Z',fill:'url(#vx-steel-header)'}));
      surface.appendChild(element('path',{d:'M1270 900Q1490 832 1600 732V900Z',fill:'url(#vx-steel-grain)'}));
      surface.appendChild(element('path',{d:'M1270 900Q1490 832 1600 732',fill:'none',stroke:'url(#vx-blue-edge)','stroke-width':2}));
    }
    // Insert after the native canvas background, before the first body shape.
    const background=Array.from(svg.children).find(node=>String(node.localName||node.tagName).toLowerCase()==='rect' && Number(node.getAttribute('width'))>=1599*scale && Number(node.getAttribute('height'))>=899*scale);
    if(background) svg.insertBefore(surface,background.nextSibling); else svg.insertBefore(surface,svg.firstChild);
  }
  function renderHeader(svg, {scale = 1, section = ''} = {}) {
    themeDefinitions(svg);
    const value = details();
    const header = element('g', {'data-vx-presentation-header':'', ...(scale !== 1 ? {transform:'scale(' + scale + ')'} : {})});
    header.appendChild(element('rect',{width:1600,height:129,fill:'url(#vx-steel-header)'}));
    header.appendChild(element('rect',{width:1600,height:129,fill:'url(#vx-steel-grain)'}));
    header.appendChild(element('rect',{width:1600,height:7,fill:palette.red}));
    // Keep the customer-name panel clear: no diagonal blue frame through
    // long buyer/co-buyer names. A short horizontal blue accent sits entirely
    // beneath the brand column, away from the customer and OEM columns.
    header.appendChild(element('rect',{x:0,y:129,width:1600,height:5,fill:'url(#vx-silver-rim)'}));
    header.appendChild(element('rect',{x:64,y:130,width:56,height:3,rx:1.5,fill:'url(#vx-blue-edge)','data-vx-header-accent':''}));
    const logo = document.querySelector('img.vx-group1-logo')?.getAttribute('src') || '';
    if (logo) header.appendChild(element('image',{href:logo,x:64,y:35,width:164,height:53,preserveAspectRatio:'xMinYMid meet',filter:'url(#vx-group1-clear)',style:'mix-blend-mode:normal','aria-label':'Group 1'}));
    text(header,'brand-context',243,70,'AUTOMOTIVE / VIRTUAL F&I',14,320,{'letter-spacing':2.6,fill:palette.muted,'font-weight':700});
    for (const x of [586,1038]) header.appendChild(element('line',{x1:x,y1:31,x2:x,y2:105,stroke:'#c4ced7','stroke-width':1}));
    text(header,'customer',1287,61,value.customer,34,460,{'text-anchor':'middle','font-weight':700,fill:palette.ink,'data-vx-customer-name':'presentation'});
    text(header,'header-vehicle',1287,100,value.headerVehicle,24,460,{'text-anchor':'middle',fill:palette.muted,'font-weight':400});
    // Coverage cards begin at y=140. Their title fits below the logo without
    // moving a graph, product reveal or the camera-safe portion of the canvas.
    if (section) text(header,'section',64,121,section,24,500,{'font-weight':700,fill:palette.ink});
    svg.appendChild(header);
    return header;
  }
  function refreshHeader(svg) {
    const header = svg?.querySelector('[data-vx-presentation-header]');
    if (!header) return;
    const value = details();
    setText(header.querySelector('[data-vx-cover-field="customer"]'),value.customer,34,460,700);
    setText(header.querySelector('[data-vx-cover-field="header-vehicle"]'),value.headerVehicle,24,460,400);
  }
  function style() {
    if (document.getElementById('vxOpeningCoverStyle')) return;
    const sheet = document.createElement('style'); sheet.id = 'vxOpeningCoverStyle';
    sheet.textContent = `
#liveSlideFrame.vx-shared-header {background:#eff2f6;isolation:isolate}
#liveSlideFrame.vx-shared-header > svg text {text-rendering:geometricPrecision}
#liveSlideFrame.vx-shared-header > svg rect:is([fill="#f1f4f8"],[fill="#f0f3f7"],[fill="#f6f8fa"],[fill="#edf2f7"]) {fill:url(#vx-silver-card)}
#liveSlideFrame.vx-opening-cover {background:#eff2f6}
#liveSlideFrame.vx-opening-cover > svg.vx-opening-art {width:100%;height:100%;display:block}
#liveSlideFrame.vx-shared-header > #vxOemClean {position:absolute!important;left:50%!important;top:1.8%!important;transform:translateX(-50%)!important;width:12%!important;height:7.7%!important;max-width:none!important;max-height:none!important;padding:0!important;margin:0!important;background:transparent!important;border:0!important;box-shadow:none!important;z-index:3}
#liveSlideFrame.vx-shared-header > #vxOemClean > img {display:block;width:100%!important;height:100%!important;max-width:100%!important;max-height:100%!important;object-fit:contain;filter:drop-shadow(0 1px 1px #213a501a);background:linear-gradient(160deg,#fff,#e6edf2 54%,#f7f9fb);border:1px solid #c4ced7;border-radius:14px;padding:5px 13px!important;box-sizing:border-box}
#liveSlideFrame.vx-shared-header > #vxOemClean > img[hidden] {display:none!important}
#liveSlideFrame.vx-shared-header > #vxOemClean > span {font:700 clamp(16px,2.5vw,42px)/1 Arial,Helvetica,sans-serif;color:#111923}
#liveSlideFrame.vx-shared-header > #vxOemClean > [data-vx-dealer-name] {top:calc(100% + 6px)!important;width:210%!important;max-width:none!important;font-size:clamp(10px,1.2vw,19px);line-height:1.2;letter-spacing:0;color:#526273}
#liveSlideFrame.vx-shared-header [data-vx-dealer-name] > .vx-dealer-group1-logo {filter:url(#vx-dealer-group1-clear)!important;mix-blend-mode:normal!important}
#liveSlideFrame.vx-opening-cover > .vx-model-photo {left:3%!important;top:42%!important;width:51%!important;height:53%!important;max-width:none!important;margin:0!important;padding:0!important;z-index:1;background:transparent;border:0;box-shadow:none}
#liveSlideFrame.vx-opening-cover > .vx-model-photo img {width:100%;height:calc(100% - 18px);max-height:100%;object-fit:contain;object-position:left center;mix-blend-mode:normal}
/* Keep a single mountain stage. Processed vehicle cutouts sit on its pad. */
#liveSlideFrame.vx-opening-cover > .vx-model-photo:is([data-vx-photo-blend="studio"],[data-vx-photo-blend="alpha"]) img {height:100%;object-position:left bottom}
#liveSlideFrame.vx-opening-cover > .vx-model-photo[data-vx-photo-blend="scene"] {display:flex;flex-direction:column;justify-content:flex-end;align-items:flex-start}
#liveSlideFrame.vx-opening-cover > .vx-model-photo[data-vx-photo-blend="scene"] img {flex:0 1 auto;height:auto;max-height:100%;object-position:left bottom;border-radius:0!important;border:0;box-sizing:border-box;box-shadow:none}
#liveSlideFrame.vx-opening-cover > .vx-model-photo figcaption {position:absolute;left:0;bottom:30px;align-self:flex-start;font:400 clamp(9px,.8vw,13px)/1.25 Arial,Helvetica,sans-serif;color:#fff;background:#101b29b8;border:1px solid #ffffff24;border-radius:4px;padding:3px 6px;margin:0}
`;
    document.head.appendChild(sheet);
  }
  function render() {
    style();
    const value = details();
    const svg = element('svg',{viewBox:'0 0 1600 900',preserveAspectRatio:'xMidYMid meet',xmlns:NS,role:'img','aria-label':'Your vehicle and Virtual Finance & Insurance Manager',class:'live-svg vx-opening-art'});
    svg.appendChild(element('rect',{width:1600,height:900,fill:'#fff'}));
    renderSurface(svg,{opening:true});
    // The car occupies the left half; the manager sits above the camera on the
    // right. Keep the region x>=880, y>=432 clear for the presenter's movement.
    // The scenic environment is behind the live vehicle, with no baked-in car
    // or customer identity. Automotive contours frame the reserved camera area.
    const accent = element('g',{'data-vx-cover-accent':'','aria-hidden':'true','pointer-events':'none'});
    accent.appendChild(element('path',{d:'M880 900 C1190 814 1450 681 1600 520 L1600 900 Z',fill:'url(#vx-silver-rim)'}));
    accent.appendChild(element('path',{d:'M930 900 C1220 814 1470 694 1600 552 L1600 900 Z',fill:'url(#vx-steel-header)'}));
    accent.appendChild(element('path',{d:'M930 900 C1220 814 1470 694 1600 552 L1600 900 Z',fill:'url(#vx-steel-grain)'}));
    accent.appendChild(element('path',{d:'M930 900 C1220 814 1470 694 1600 552',fill:'none',stroke:'#0076c3','stroke-width':10,opacity:.17}));
    accent.appendChild(element('path',{d:'M930 900 C1220 814 1470 694 1600 552',fill:'none',stroke:'url(#vx-blue-edge)','stroke-width':3}));
    svg.appendChild(accent);
    renderHeader(svg);
    text(svg,'congratulations',75,212,'Congratulations!',54,1445,{'font-weight':700,'font-style':'italic'});
    text(svg,'vehicle',75,277,value.vehicle,45,1390,{'font-weight':700});
    svg.appendChild(element('rect',{x:75,y:299,width:208,height:4,fill:palette.red,'data-vx-cover-title-rule':''}));
    text(svg,'manager-title',960,337,'Your Virtual Finance & Insurance Manager',20,575,{fill:palette.muted,'font-weight':600});
    text(svg,'manager',960,382,value.manager,40,575,{'font-weight':700});
    svg.appendChild(element('rect',{x:960,y:399,width:181,height:28,rx:14,fill:'url(#vx-carbon-base)',stroke:palette.blue,'stroke-width':1.5,'data-vx-cover-live-badge':''}));
    svg.appendChild(element('circle',{cx:977,cy:413,r:4,fill:'#47ca89'}));
    text(svg,'live',990,419,'Zoom presentation',16,140,{fill:'#fff','font-weight':600});
    svg.appendChild(element('line',{x1:65,y1:854,x2:815,y2:854,stroke:'#d1dce6','stroke-width':2}));
    svg.appendChild(element('line',{x1:65,y1:854,x2:112,y2:854,stroke:palette.blue,'stroke-width':4}));
    const total = typeof liveState !== 'undefined' ? liveState.steps.length : 1;
    text(svg,'count',815,881,'1 / '+total,15,95,{'text-anchor':'end',fill:'#f3f7fa','font-weight':400});
    return svg;
  }
  function refresh() {
    if (refreshing) return;
    refreshing = true;
    try {
      const frame = document.getElementById('liveSlideFrame');
      if (!frame) return;
      const svg = frame.querySelector('svg.vx-opening-art');
      frame.classList.toggle('vx-opening-cover',!!svg && isOpening());
      frame.classList.toggle('vx-shared-header',!!frame.querySelector('[data-vx-presentation-header]'));
      if (!svg || !isOpening()) return;
      const value = details();
      const field = key => svg.querySelector('[data-vx-cover-field="'+key+'"]');
      refreshHeader(svg);
      setText(field('vehicle'),value.vehicle,45,1390,700);
      setText(field('manager'),value.manager,40,575,700);
      if (!sameDeal()) frame.querySelector('.vx-model-photo')?.remove();
    } finally { refreshing = false; }
  }
  const nativeRender = liveRenderSlide;
  globalThis.liveRenderSlide = function(xml,...args) {return isOpening(xml) ? render() : nativeRender.call(this,xml,...args);};
  for (const name of ['liveSetStep','v38RenderMenu','v38RenderManager','v41SetContact','v46LiveSetInput']) {
    const previous = globalThis[name];
    if (typeof previous !== 'function') continue;
    globalThis[name] = function(...args) {const result=previous.apply(this,args);refresh();return result;};
  }
  globalThis.VXOpeningCover = Object.freeze({isOpening,yearMakeModel,details,refresh,render,renderHeader,refreshHeader,renderSurface,themeDefinitions});
  style();
})();
