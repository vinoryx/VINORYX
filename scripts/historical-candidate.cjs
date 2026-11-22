'use strict';

const crypto = require('node:crypto');

const queueHash = '032b580a1bda01a2e7ed0bca0ccf30c3015905e2ade1fb3ef7a649ed491f7eb1';

const managerPolish = `<script id="vxHistoricalCandidateManagerPolish">
(() => {
  const apply = () => {
    const doc = typeof v38Manager !== 'undefined' && v38Manager && !v38Manager.closed ? v38Manager.document : null;
    if (!doc?.head || doc.getElementById('vxHistoricalCandidateStyle')) return;
    const style = doc.createElement('style');
    style.id = 'vxHistoricalCandidateStyle';
    style.textContent = \`
      html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts { gap: 3px !important; }
      html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .vx-product-name { font-size: 14px !important; line-height: 1.25 !important; }
      html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row:focus-within { outline: 1px solid #45aaff; outline-offset: -1px; }
    \`;
    doc.head.append(style);
  };
  for (const name of ['v38OpenManager', 'v38RenderManager']) {
    const original = globalThis[name];
    if (typeof original !== 'function') throw new Error('Historical Manager hook unavailable: ' + name);
    globalThis[name] = function (...args) {
      const result = original.apply(this, args);
      apply();
      return result;
    };
  }
  const extract = globalThis.v58ExtractDeal;
  if (typeof extract !== 'function') throw new Error('Historical OCR extraction hook unavailable');
  globalThis.v58ExtractDeal = function (...args) {
    const result = extract.apply(this, args);
    const coBuyers = [];
    for (const row of args[2]) {
      const words = row.words;
      const coBuyer = words.findIndex(word => /^cobuyer[:|]?$/i.test(word.text));
      if (coBuyer >= 0) {
        const parts = [];
        let previous = words[coBuyer];
        let uncertain = false;
        for (const word of words.slice(coBuyer + 1)) {
          if (word.x0 - previous.x1 > Math.max(12, (previous.y1 - previous.y0) * 3)) {
            uncertain = !/^(?:term|apr|base|total|products?)[:|]?$/i.test(word.text);
            break;
          }
          if (!/^[A-Za-z][A-Za-z'-]*$/.test(word.text) || !Number.isFinite(word.confidence) || word.confidence < 85) {
            uncertain = true;
            break;
          }
          parts.push(word.text);
          previous = word;
        }
        if (!uncertain && parts.length >= 2 && parts.length <= 5) coBuyers.push(parts.join(' '));
      }
      const buyer = words.findIndex(word => /^buyer[:|]?$/i.test(word.text));
      if (buyer < 0) continue;
      const boundary = words.findIndex((word, index) => {
        if (index <= buyer + 1) return false;
        const label = /^(?:term|apr|products?)[:|]?$/i.test(word.text) ||
          /^(?:base|total)$/i.test(word.text) && /^payment[:|]?$/i.test(words[index + 1]?.text || '');
        const previous = words[index - 1];
        return label && word.x0 - previous.x1 > Math.max(12, (previous.y1 - previous.y0) * 3);
      });
      if (boundary < 0) continue;
      const isolated = v20ParseOCRText(words.slice(buyer, boundary).map(word => word.text).join(' ')).customer;
      if (!isolated) continue;
      const contaminated = isolated + ' ' + words[boundary].text.replace(/[:|]$/, '');
      for (const target of [result.fields, result.facts]) {
        if (target?.customer?.toLowerCase() === contaminated.toLowerCase()) target.customer = isolated;
      }
    }
    if (!result.facts.coBuyer && coBuyers.length === 1) result.facts.coBuyer = coBuyers[0];
    return result;
  };
  apply();
})();
</script>`;

function replaceOnce(text, before, after, label) {
  const first = text.indexOf(before);
  if (first < 0 || text.indexOf(before, first + before.length) !== -1) {
    throw new Error(`Historical candidate: expected exactly one ${label}.`);
  }
  return text.slice(0, first) + after + text.slice(first + before.length);
}

function prepareCandidate(html) {
  const pattern = /(\/\* Embedded Queue Alert build [^*]+\*\/[\s\S]*?const encoded=')([^']+)(')/g;
  const matches = [...html.matchAll(pattern)];
  if (matches.length !== 1) throw new Error('Historical candidate: expected one embedded Queue payload.');
  const queue = Buffer.from(matches[0][2], 'base64');
  if (crypto.createHash('sha256').update(queue).digest('hex') !== queueHash) {
    throw new Error('Historical candidate: embedded Queue does not match the recorded original.');
  }
  let patched = queue.toString('utf8');
  patched = replaceOnce(patched, '  var lastFrameCount = null;',
    '  var retrySample = false;\n  var lastFrameCount = null;', 'Queue frame counter');
  patched = replaceOnce(patched, '  var picker = new CropEditor({ canvas: $("preview"), viewport: $("previewViewport"), onChange: updateCrop, onApply(area, { remember }) {',
    '  var picker = new CropEditor({ canvas: $("preview"), viewport: $("previewViewport"), onChange: updateCrop, onApply(area, { remember }) {\n    retrySample = false;', 'Queue area application');
  patched = replaceOnce(patched, '      session.pause();',
    '      retrySample = false;\n      session.pause();', 'Queue pause');
  patched = replaceOnce(patched, '      session.arm();',
    '      retrySample = false;\n      session.arm();', 'Queue arm');
  patched = replaceOnce(patched, '    session.stop();',
    '    retrySample = false;\n    session.stop();', 'Queue stop');
  patched = replaceOnce(patched,
    '    if (!session.armed || !owner.owned || !validActiveArea()) return;\n    if (!fresh) return;\n    const frame = readSample();\n    if (!frame) return;',
    `    if (!session.armed || !owner.owned || !validActiveArea()) {
      retrySample = false;
      return;
    }
    if (!fresh && !retrySample) return;
    let frame;
    try {
      frame = readSample();
    } catch (error) {
      retrySample = true;
      throw error;
    }
    if (!frame) return;
    retrySample = false;`, 'Queue sample read');
  const replacement = matches[0][1] + Buffer.from(patched).toString('base64') + matches[0][3];
  const result = html.slice(0, matches[0].index) + replacement + html.slice(matches[0].index + matches[0][0].length);
  const end = result.lastIndexOf('</body>');
  if (end < 0) throw new Error('Historical candidate: missing document body end.');
  return result.slice(0, end) + managerPolish + '\n' + result.slice(end);
}

module.exports = { prepareCandidate };
