/* VINORYX R5.10.25 — one light steel/rounded theme for every customer slide.
 * Rendering stays native: remove only the legacy top header, then reuse the
 * opening cover's live header. Coverage cards and reveals keep their positions.
 */
(function vinoryxPresentationHeader() {
  'use strict';
  if (globalThis.VXPresentationHeader || !globalThis.VXOpeningCover?.renderHeader) return;

  const cover = globalThis.VXOpeningCover;
  const protectedTags = new Set(['svg','defs','style','title','desc']);
  let refreshing = false;

  function viewport(svg) {
    const values = String(svg?.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
    if (values.length !== 4 || values.some(value => !Number.isFinite(value)) || values[2] <= 0 || values[3] <= 0) return null;
    // All native slide families use the same 16:9 canvas in two unit systems.
    // A future renderer with another aspect ratio keeps its own header.
    if (values[0] !== 0 || values[1] !== 0 || Math.abs(values[2] / values[3] - 16 / 9) > .001) return null;
    return {width:values[2],height:values[3],scale:values[3] / 900};
  }
  function number(node, attribute, fallback = NaN) {
    const raw = node.getAttribute(attribute);
    return raw === null ? fallback : Number(raw);
  }
  function legacyHeaderNode(node, boundary) {
    const tag = String(node.localName || node.tagName || '').toLowerCase();
    if (protectedTags.has(tag)) return false;
    if (tag === 'g') {
      const children = Array.from(node.children).filter(child => !['title','desc'].includes(String(child.localName || child.tagName).toLowerCase()));
      return children.length > 0 && children.every(child => legacyHeaderNode(child, boundary));
    }
    // A rotated/transformed object is not an audited legacy header element.
    if (node.hasAttribute('transform')) return false;
    if (tag === 'line') return Math.min(number(node,'y1'),number(node,'y2')) >= 0 && Math.max(number(node,'y1'),number(node,'y2')) < boundary;
    const y = number(node,'y',0);
    if (tag === 'text') return y > 0 && y < boundary;
    if (!['rect','image','foreignobject'].includes(tag)) return false;
    const height = number(node,'height');
    // Full-canvas backgrounds start at zero too; keep them and every body node.
    return y >= 0 && height > 0 && y + height < boundary;
  }
  function roundProductBox(box, radius) {
    box.setAttribute('rx',radius);
    box.setAttribute('ry',radius);
    box.setAttribute('data-vx-product-card','');
  }

  // Catalog and individual dealer-product slides use inches in their viewBox.
  // Restore their panel corners in the same units, including the accent that
  // used to run square from top to bottom along the panel's left edge.
  function catalogPanels(svg, scale) {
    const fills = new Set(['#f0f3f7','#f6f8fa','#eff3f7','#f1f4f8','#edf2f7']);
    for (const box of svg.children) {
      if (String(box.tagName).toLowerCase() !== 'rect' || !fills.has(box.getAttribute('fill'))) continue;
      const height = number(box,'height');
      if (!(height > 0)) continue;
      roundProductBox(box,Math.min(18 * scale,height * .42));
      const accent = box.nextElementSibling;
      if (String(accent?.tagName).toLowerCase() !== 'rect' || number(accent,'x') !== number(box,'x') ||
          number(accent,'y') !== number(box,'y') || number(accent,'height') !== height) continue;
      const inset = Math.min(height * .22,10 * scale);
      accent.setAttribute('x',number(box,'x') + 6 * scale);
      accent.setAttribute('y',number(box,'y') + inset);
      accent.setAttribute('height',height - 2 * inset);
      accent.setAttribute('rx',number(accent,'width') / 2);
    }
  }

  function apply(svg, isProductSlide = false) {
    if (!svg || svg.querySelector('[data-vx-presentation-header]')) return svg;
    const box = viewport(svg);
    if (!box) return svg;
    const coverage = Array.from(svg.children).some(node => String(node.localName || node.tagName).toLowerCase() === 'text' && node.textContent.trim() === 'Coverage at a glance');
    // Coverage begins at y=135; the native XML divider ends at y=141.5.
    // The first native main title begins at y=144. Remove actual legacy nodes
    // instead of masking them, so old combined identities cannot reappear.
    const boundary = (coverage ? 133 : 143) * box.scale;
    for (const node of Array.from(svg.children)) if (legacyHeaderNode(node,boundary)) node.remove();
    if (isProductSlide && !coverage) catalogPanels(svg,box.scale);
    cover.renderSurface?.(svg,{scale:box.scale});
    cover.renderHeader(svg,{scale:box.scale,section:coverage ? 'Coverage at a glance' : ''});
    svg.classList.add('vx-shared-header-art');
    return svg;
  }
  function refresh() {
    if (refreshing) return;
    refreshing = true;
    try {
      const frame = document.getElementById('liveSlideFrame');
      const svg = frame?.querySelector('svg.live-svg');
      if (!frame) return;
      const header = svg?.querySelector('[data-vx-presentation-header]');
      frame.classList.toggle('vx-shared-header',!!header);
      if (header) cover.refreshHeader(svg);
    } finally { refreshing = false; }
  }

  for (const name of ['liveRenderSlide','v21RenderCatalogSlide','v21RenderCustomProductSlide']) {
    const previous = globalThis[name];
    if (typeof previous !== 'function') continue;
    globalThis[name] = function(...args) {return apply(previous.apply(this,args),name !== 'liveRenderSlide');};
  }
  for (const name of ['liveSetStep','v38RenderMenu','v38RenderManager','v41SetContact','v46LiveSetInput']) {
    const previous = globalThis[name];
    if (typeof previous !== 'function') continue;
    globalThis[name] = function(...args) {const result = previous.apply(this,args);refresh();return result;};
  }
  globalThis.VXPresentationHeader = Object.freeze({version:'R5.10.25',apply,refresh});
  refresh();
})();
