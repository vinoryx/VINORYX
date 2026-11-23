/* Retain the approved Group 1 raster glyphs while removing their white matte.
 * The artwork has two inks: black and #ec5b55. Extract their separate coverage
 * masks, then apply the original inks. This also unmattes antialiased edges;
 * backdrop blending alone cannot do that inside isolated/cloned headers.
 */
(function vinoryxGroup1Logo() {
  'use strict';
  if (globalThis.VXGroup1Logo) return;
  const NS = 'http://www.w3.org/2000/svg';

  function node(doc, tag, attributes = {}) {
    const element = doc.createElementNS(NS, tag);
    for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
    return element;
  }

  function createFilter(doc, id, dark = false) {
    const filter = node(doc, 'filter', {id, x:0, y:0, width:'100%', height:'100%', 'color-interpolation-filters':'sRGB'});
    // The matrices convert the white-matted source into coverage only. Floods
    // retain the solid ink colors even on partially covered edge pixels.
    const blankColors = '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ';
    filter.appendChild(node(doc, 'feColorMatrix', {in:'SourceGraphic', type:'matrix', values:blankColors + '-1.1310344827586207 .1310344827586207 0 0 1', result:'blackCoverage'}));
    filter.appendChild(node(doc, 'feFlood', {'flood-color':dark ? '#ffffff' : '#000000', result:'blackInk'}));
    filter.appendChild(node(doc, 'feComposite', {in:'blackInk', in2:'blackCoverage', operator:'in', result:'blackGlyphs'}));
    filter.appendChild(node(doc, 'feColorMatrix', {in:'SourceGraphic', type:'matrix', values:blankColors + '1.7586206896551724 -1.7586206896551724 0 0 0', result:'redCoverage'}));
    filter.appendChild(node(doc, 'feFlood', {'flood-color':'#ec5b55', result:'redInk'}));
    filter.appendChild(node(doc, 'feComposite', {in:'redInk', in2:'redCoverage', operator:'in', result:'redGlyphs'}));
    const merge = node(doc, 'feMerge', {result:'brandGlyphs'});
    merge.appendChild(node(doc, 'feMergeNode', {in:'blackGlyphs'}));
    merge.appendChild(node(doc, 'feMergeNode', {in:'redGlyphs'}));
    filter.appendChild(merge);
    filter.appendChild(node(doc, 'feComposite', {in:'brandGlyphs', in2:'SourceAlpha', operator:'in'}));
    return filter;
  }

  function install(doc, host, id, dark = false) {
    if (!host || host.querySelector('#' + id)) return;
    const svg = node(doc, 'svg', {width:0, height:0, 'aria-hidden':'true', focusable:'false', 'data-vx-group1-effects':''});
    svg.style.cssText = 'position:absolute;width:0;height:0;pointer-events:none;overflow:hidden';
    const defs = node(doc, 'defs');
    defs.appendChild(createFilter(doc, id, dark));
    svg.appendChild(defs);
    host.appendChild(svg);
  }

  globalThis.VXGroup1Logo = Object.freeze({createFilter, install});
})();
