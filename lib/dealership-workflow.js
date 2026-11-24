/* R5.10.19: readable store lookup, keyboard selection and a cached directory index.
 * The staff-free VFI directory supplies identity; regions never supply tax rates.
 * Recognition reuses the screenshot reader's existing word boxes only.
 */
(function vinoryxDealershipWorkflow() {
  'use strict';
  if (globalThis.VXDealershipWorkflow || !globalThis.VXDealerIdentity || typeof state === 'undefined') return;
  const identity = VXDealerIdentity, views = new WeakMap(), indexes = new WeakMap();
  let directoryCache = null;
  const clean = value => String(value ?? '').normalize('NFKC').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().replace(/\s+/g, ' ');
  const normID = value => clean(value).toUpperCase();
  const form = () => state.form || (state.form = {});
  const facts = () => typeof v34Deal === 'undefined' ? {} : (v34Deal.facts || (v34Deal.facts = {}));
  const epoch = () => globalThis.VXDealSession?.epoch;
  const scope = () => [epoch(), clean(form().vin || facts().vin), clean(form().darwinDealNumber || facts().darwinDealNumber), identity.snapshot().storeId].join('|');
  const copy = value => JSON.parse(JSON.stringify(value));
  function words(value) {
    return clean(value).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      .replace(/\bsouth\s+pointe\b/g, 'southpointe')
      .replace(/\bchevy\b/g, 'chevrolet').replace(/\bvolkswagen\b/g, 'vw')
      .replace(/\bmercedes[\s-]*benz\b/g, 'mercedes').replace(/\b(?:cdjr|cjdr|cjd)\b/g, 'chrysler jeep dodge')
      .replace(/[^a-z0-9]+/g, ' ').trim().split(/\s+/).filter(Boolean);
  }
  function nameKeys(value) {
    const variants = [clean(value), clean(value).replace(/\([^)]*\)/g, ' ')];
    const result = new Set();
    for (const variant of variants) {
      let tokens = words(variant).filter(word => !['of', 'the', 'and', 'inc', 'llc', 'ltd'].includes(word));
      if (['chrysler', 'jeep', 'dodge'].every(word => tokens.includes(word))) tokens = tokens.filter(word => word !== 'ram');
      if (tokens.length) {result.add(tokens.join('')); result.add([...tokens].sort().join(''));}
    }
    return [...result].filter(Boolean);
  }
  function nameDirections(value) {
    const text = words(value).join(' ').replace(/\b(north|south)\s+(east|west)\b/g, '$1$2');
    return [...new Set(text.match(/(?:north|south)(?:east|west)|\b(?:north|south|east|west)\b/g) || [])].sort().join('|');
  }
  function directory() {
    const imported = typeof v57Directory !== 'undefined' && Array.isArray(v57Directory) ? v57Directory : [];
    const sourceDirectory = globalThis.VXStoreDirectory;
    // Imported lists can be edited in place. Track the exact fields used by
    // native identity so a fast lookup never serves an outdated override.
    const signature = JSON.stringify(imported.map(row => [String(row?.id ?? ''), String(row?.name ?? ''), String(row?.region ?? '')]));
    if (directoryCache?.source === sourceDirectory && directoryCache.signature === signature) return directoryCache.rows;
    const ledger = new Map((sourceDirectory?.rows || []).map(row => [normID(row.id), row]));
    const source = [...ledger.values(), ...imported];
    const ids = [...new Set(source.map(row => normID(row?.id)).filter(Boolean))];
    const rows = ids.map(storeId => {
      const row = ledger.get(storeId);
      return {storeId, ...identity.directory(storeId), ledgerName: clean(row?.name),
        aliases: Array.isArray(row?.aliases) ? row.aliases.map(clean).filter(Boolean) : [], ledgerCode: clean(row?.ledgerCode),
        dmsRegion: clean(row?.dmsRegion), dmsCodes: Array.isArray(row?.dmsCodes) ? [...row.dmsCodes] : [],
        dmsAccount: clean(row?.dmsAccount), ledgerRegion: clean(row?.region)};
    }).filter(row => row.name || row.conflict);
    for (const row of rows) {
      Object.freeze(row.aliases);Object.freeze(row.dmsCodes);Object.freeze(row);
      indexes.set(row, {
        keys: [...new Set([row.name, row.ledgerName, ...row.aliases].flatMap(nameKeys))],
        regionKey: nameKeys(row.region)[0],
        tokens: words([row.storeId, row.name, row.ledgerName, ...row.aliases, row.region, row.ledgerCode,
          row.dmsRegion, ...row.dmsCodes, row.dmsAccount].join(' ')),
      });
    }
    directoryCache = {source: sourceDirectory, signature, rows: Object.freeze(rows)};
    return directoryCache.rows;
  }
  // Current business names and the original ledger name share one store ID.
  // Only sourced, per-store aliases qualify; brand/location guesses do not.
  function rowKeys(row) {
    return indexes.get(row)?.keys || [...new Set([row.name, row.ledgerName, ...(row.aliases || [])].flatMap(nameKeys))];
  }
  function canonicalID(value, rows = directory()) {
    const raw = normID(value), numeric = /^\d+$/.test(raw) ? raw.replace(/^0+(?=\d)/, '') : raw;
    return rows.find(row => row.storeId === raw)?.storeId || rows.find(row => row.storeId === numeric)?.storeId || raw;
  }
  function editDistance(a, b, limit) {
    if (Math.abs(a.length - b.length) > limit) return limit + 1;
    let prior = Array.from({length: b.length + 1}, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const next = [i];
      for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1] + 1, prior[j] + 1, prior[j - 1] + Number(a[i - 1] !== b[j - 1]));
      if (Math.min(...next) > limit) return limit + 1;
      prior = next;
    }
    return prior[b.length];
  }
  function matchName(value, {ocr = false} = {}) {
    const query = clean(value).replace(/^(?:dealership|dealer|rooftop|store)(?:\s+name)?\s*[:|]\s*/i, '')
      .replace(/\s+\b(?:store|dealer)\s*(?:#|no\.?|number|id)\s*[:#]?\s*[a-z0-9_-]+\s*$/i, '');
    const keys = nameKeys(query), rows = directory().filter(row => !row.conflict), exact = rows.filter(row => rowKeys(row).some(key => keys.includes(key)));
    if (exact.length) return {match: exact.length === 1 ? copy(exact[0]) : null, candidates: exact.map(row => row.storeId), method: 'normalized name'};
    // Only a dealership header can use small OCR corrections. A partial brand
    // or broad family name never qualifies; competing close matches stay open.
    const key = keys[0] || '', limit = key.length >= 20 ? 2 : key.length >= 12 ? 1 : 0;
    if (!ocr || !limit) return {match: null, candidates: [], method: ''};
    const prefix = value => value.slice(0, 3).replace(/[il1]/g, 'i').replace(/[o0]/g, 'o');
    const direction = nameDirections(query);
    const ranked = rows.map(row => {
      // A known location direction is identity, not an OCR typo: Northwest
      // must never be repaired to Southwest merely because two letters differ.
      const compatibleKeys = direction ? [row.name, row.ledgerName, ...row.aliases].filter(name => {
        const candidate = nameDirections(name);return !candidate || candidate === direction;
      }).flatMap(nameKeys) : rowKeys(row);
      const distance = Math.min(...compatibleKeys.filter(k => prefix(k) === prefix(key)).map(k => editDistance(key, k, limit + 1)), limit + 2);
      return {row, distance};
    }).sort((a, b) => a.distance - b.distance);
    const best = ranked[0], close = ranked.filter(item => item.distance <= limit + 1);
    if (best?.distance <= limit && (!ranked[1] || ranked[1].distance > best.distance + 1))
      return {match: copy(best.row), candidates: [best.row.storeId], method: 'unique OCR name'};
    return {match: null, candidates: close.map(item => item.row.storeId), method: ''};
  }
  function runs(row) {
    const words = [...(row?.words || [])].filter(w => clean(w.text)).sort((a, b) => a.x0 - b.x0), result = [];
    let run = [];
    for (const word of words) {
      const h = Math.max(4, Number(word.y1) - Number(word.y0) || 12);
      if (run.length && word.x0 - run.at(-1).x1 > h * 3) {result.push(run); run = [];}
      run.push(word);
    }
    if (run.length) result.push(run);
    return result;
  }
  const storeLabel = /^(?:(?:selling|delivering)\s+)?(?:dealership|dealer|rooftop|store)(?:\s+name)?(?:\s*[:|–—-]\s*|\s+)/i;
  const storeNumberLabel = /^(?:(?:selling|delivering)\s+)?(?:store|dealer|rooftop)(?:\s*(?:id|number|no\.?|#))?\s*[:#|]?\s*(\d{1,5})\b(?=\s*(?:$|[|–—-]))/i;
  const lineText = row => clean(row?.text || (row?.words || []).map(word => word.text).join(' '));

  function capturedStoreNumbers(lines) {
    if (!Array.isArray(lines)) return [];
    const ids = [];
    for (const row of lines.slice(0, 16)) {
      const text = lineText(row);
      if (/^(?:customer|vehicle|trade|products?|fees|coverage)\b/i.test(text)) break;
      const match = storeNumberLabel.exec(text);
      if (match) ids.push(match[1]);
    }
    return ids;
  }
  function headerNames(lines) {
    if (!Array.isArray(lines)) return [];
    // The native reader can return one whole-line box instead of word boxes.
    // Recognize that supported output without inventing word coordinates.
    const dashboard = /^(?:(?:darwin|f[i1l]|f\s*&\s*i|finance|manager|cash|transaction|purchase|lease|deal)\s+)*dashboard\b[:]?/i;
    const output = [], anchors = [];
    for (const row of lines) {
      const words = row.words || [];
      for (const [index, word] of words.entries()) {
        if (!/dashboard/i.test(word.text)) continue;
        const titleRun = runs({words: words.slice(0, index + 1)}).at(-1);
        const title = clean((titleRun || []).map(token => token.text).join(' '));
        if (!dashboard.test(title)) continue;
        const inline = title.replace(dashboard, '').replace(/^[\s|:–—-]+/, '').replace(storeLabel, '');
        if (inline && matchName(inline, {ocr: true}).match) output.push(inline);
        anchors.push({word, row});
      }
    }
    for (const row of lines.slice(0, 16)) {
      const text = lineText(row);
      if (/^(?:customer|vehicle|trade|products?|fees|coverage)\b/i.test(text)) break;
      if (storeLabel.test(text) && !storeNumberLabel.test(text)) {
        const name = text.replace(storeLabel, '');
        const explicit = /[:|–—]/.test(text.slice(0, text.length - name.length));
        if (name.length >= 4 && name.length <= 140 && (explicit || matchName(name).match)) output.push(name);
      } else if (!anchors.length && matchName(text).match) {
        // A cropped title can omit Dashboard. Exact ledger names on their own
        // header line are still evidence; fuzzy guesses require a title.
        output.push(text);
      }
    }
    for (const {word: anchor, row: anchorRow} of anchors) {
      // Some dashboard headers show the dealership beside the title. Take the
      // immediately following run only when the ledger recognizes its full name.
      const followingWords = anchorRow.words.slice(anchorRow.words.indexOf(anchor) + 1);
      const beside = clean((runs({words: followingWords})[0] || []).map(word => word.text).join(' '))
        .replace(/^[|:–—-]+\s*/, '').replace(storeLabel, '');
      if (beside && matchName(beside, {ocr: true}).match) output.push(beside);
      const h = Math.max(4, Number(anchor.y1) - Number(anchor.y0) || 12), ay = Number(anchor.y ?? (anchor.y0 + anchor.y1) / 2);
      const left = Math.min(anchor.x0, ...(anchorRow.words || []).filter(w => /^(?:darwin|finance|manager|cash|transaction|purchase|lease|deal|dashboard)$/i.test(w.text)).map(w => w.x0)) - h * 2;
      const nearby = [];
      for (const row of lines) {
        const ry = Number(row.y ?? ((row.words?.[0]?.y0 || 0) + (row.words?.[0]?.y1 || 0)) / 2);
        if (ry <= ay + h * .2 || ry > ay + h * 4.5) continue;
        for (const run of runs(row)) {
          if (run[0].x0 < left || run[0].x0 > anchor.x1 + h * 18) continue;
          const name = clean(run.map(w => w.text).join(' '));
          const eligible = name.length >= 2 && name.length <= 140 && !/^(?:customer|vehicle|trade|products?|deal\s|home\b|support\b|choose\b|finance\b)/i.test(name);
          const heights = run.map(word => Number(word.y1) - Number(word.y0)).filter(value => Number.isFinite(value) && value > 0).sort((a,b) => a - b);
          if (eligible && name.length >= 4) output.push(name);
          nearby.push({name, eligible, x: run[0].x0, y: ry, height: Math.max(2,heights[Math.floor(heights.length / 2)] || h)});
        }
      }
      // The title is often twice the name's font size. Follow consecutive,
      // aligned name rows using their own heights, never the Dashboard height.
      const following = first => {
        const next = nearby.filter(second => {
          const glyph = Math.max(first.height,second.height), gap = second.y - first.y;
          return gap > glyph * .55 && gap < glyph * 2.2 && Math.abs(first.x - second.x) < glyph * 2;
        });
        const nearest = Math.min(...next.map(item => item.y));
        // Keep rejected body labels as barriers, so wrapping cannot jump over
        // a customer/vehicle row and assemble an otherwise plausible name.
        return next.filter(item => item.eligible && item.y - nearest < Math.max(first.height,item.height) * .4);
      };
      for (const first of nearby.filter(item => item.eligible)) for (const second of following(first)) {
        const combined = first.name + ' ' + second.name;
        if (combined.length <= 140) output.push(combined);
        for (const third of following(second)) if (combined.length + third.name.length < 140)
          output.push(combined + ' ' + third.name);
      }
    }
    return [...new Set(output)];
  }
  function enrichRead(read, lines = []) {
    if (!read || typeof read !== 'object') return read;
    const a = read.facts || (read.facts = {}), f = read.fields || (read.fields = {}), rows = directory();
    // prepare() sees this same read again after the OCR boxes are gone. A
    // conflict must not become a unique match merely because its ID was cleared.
    if (a.vxStoreMatchConflict || /conflicting dealership identities/i.test(a.vxStoreMatchReview || '')) {
      for (const target of [a,f]) {delete target.darwinStoreId;delete target.dealershipName;delete target.dealershipRegion;}
      a.vxStoreMatchConflict = true;
      return read;
    }
    const storeIds = [...new Set([a.darwinStoreId, f.darwinStoreId, ...capturedStoreNumbers(lines)].map(value => canonicalID(value, rows)).filter(Boolean))];
    const numbered = storeIds.length === 1 ? rows.find(row => row.storeId === storeIds[0] && !row.conflict) : null;
    const candidates = [...new Set([a.vxCapturedStoreName, f.vxCapturedStoreName, a.dealershipName, f.dealershipName, ...headerNames(lines)].map(clean).filter(Boolean))];
    const resolved = candidates.map(name => ({name, ...matchName(name, {ocr: true})})), matches = new Map(resolved.filter(item => item.match).map(item => [item.match.storeId, item]));
    if (storeIds.length > 1 || matches.size > 1 || storeIds.length && matches.size && !matches.has(storeIds[0])) {
      for (const target of [a, f]) {delete target.darwinStoreId;delete target.dealershipName;delete target.dealershipRegion;}
      a.vxStoreMatchConflict = true;
      const evidence = [
        ...storeIds.map(id => 'captured Store ' + id),
        ...[...matches.values()].map(item => item.name + ' (Store ' + item.match.storeId + ')'),
      ];
      a.vxStoreMatchReview = 'The screenshot contains conflicting dealership identities: ' + evidence.join(' / ') + '. Choose the correct store.';
      if (candidates[0]) a.vxCapturedStoreName = candidates[0];
      return read;
    }
    const resolvedName = matches.size === 1 ? [...matches.values()][0] : null;
    const match = numbered || resolvedName?.match;
    if (match) {
      for (const target of [a, f]) {target.darwinStoreId = match.storeId;target.dealershipName = match.name;target.dealershipRegion = match.region || '';}
      a.vxStoreMatchSource = numbered ? 'Store number in VFI directory' : 'Screenshot dealership name matched to VFI directory';
      a.vxStoreMatchMethod = numbered ? 'store number' : resolvedName.method;
      if (resolvedName) a.vxCapturedStoreName = resolvedName.name;
      delete a.vxStoreMatchReview;
    } else if (candidates.length) {
      a.vxCapturedStoreName = candidates[0];
      a.vxStoreMatchReview = resolved.some(item => item.candidates.length > 1) ? 'More than one dealership matches this name. Choose the correct store.' : 'Dealership name read. Search to choose its store number and region.';
    }
    return read;
  }
  function recoverCurrent() {
    const a = facts(), f = form();
    const current = identity.snapshot();
    if (current.manual || current.storeId && current.name || a.vxStoreMatchReview?.includes('conflicting') || !clean(a.vxCapturedStoreName)) return false;
    const result = matchName(a.vxCapturedStoreName, {ocr: true}).match;
    if (!result) return false;
    for (const target of [a, f]) {
      target.darwinStoreId = result.storeId;target.dealershipName = result.name;target.dealershipRegion = result.region || '';
      target._vxDealerIdentity = {version: 1, ...result, manual: false, selectedBy: 'saved screenshot dealership name'};
    }
    delete a.vxStoreMatchReview;
    return true;
  }
  const storeQuery = value => clean(value).replace(/^(?:(?:store|dealer|rooftop)\s*)?#?\s*(?=\d)/i, '');
  function search(query) {
    const raw = storeQuery(query), terms = words(raw), rows = directory(), exact = canonicalID(raw, rows);
    if (!raw) return [...rows].sort((a, b) => a.storeId.localeCompare(b.storeId, undefined, {numeric: true}));
    const joined = nameKeys(raw)[0];
    // A complete region query stays within that region. Otherwise a name such
    // as South Shore in North East can accidentally match "South East".
    const regionMatches = joined ? rows.filter(row => indexes.get(row).regionKey === joined) : [];
    if (regionMatches.length) return regionMatches.sort((a, b) => a.storeId.localeCompare(b.storeId, undefined, {numeric: true}));
    return rows.filter(row => {
      const tokens = indexes.get(row).tokens, flat = tokens.join('');
      return row.storeId === exact || terms.every(term => tokens.some(token => token.includes(term))) || joined && flat.includes(joined);
    }).sort((a, b) => Number(b.storeId === exact) - Number(a.storeId === exact) ||
      Number(b.storeId.startsWith(raw)) - Number(a.storeId.startsWith(raw)) || a.storeId.localeCompare(b.storeId, undefined, {numeric: true}));
  }
  function managerDocument() {try {return typeof v38Manager !== 'undefined' && v38Manager && !v38Manager.closed ? v38Manager.document : null;} catch (_) {return null;}}
  const css = `
    html body.vx-private.vx-deal-desk>header #vxManagerTopline #vxManagerLocation{display:flex!important;flex-wrap:wrap!important;align-items:center!important;justify-content:flex-start!important;column-gap:8px!important;row-gap:7px!important;grid-template-columns:none!important}
    html body.vx-private.vx-deal-desk>header #vxManagerLocation>label{display:inline-flex!important;flex:0 0 auto!important;justify-content:flex-start!important}
    html body.vx-private.vx-deal-desk>header #vxManagerLocation #vxManagerDealershipName{position:relative;display:flex!important;align-items:center;gap:8px;flex:1 1 340px!important;min-width:260px!important;max-width:420px!important;margin:0!important}
    html body.vx-private.vx-deal-desk>header #vxManagerLocation #vxManagerDealershipName>label{display:block!important;flex:0 0 auto!important;font:600 12px/1.3 Arial,sans-serif!important;color:#d5e4f2;white-space:nowrap}
    html body.vx-private.vx-deal-desk>header #vxManagerLocation #vxManagerDealershipName #vxQuickStoreSearch{flex:1 1 0%!important;box-sizing:border-box!important;min-width:0!important;width:100%!important;max-width:none!important;margin:0!important;padding:7px 11px!important;height:36px!important;min-height:36px!important;max-height:none!important;font:500 14px/20px Arial,sans-serif!important;background:#142535!important;color:#f0f6fc!important;border:1px solid #5c778f!important;border-radius:7px!important;box-shadow:inset 0 1px 2px #0002}
    html body.vx-private.vx-deal-desk>header #vxManagerLocation #vxQuickStoreSearch:focus{outline:2px solid #8dcaf2!important;outline-offset:2px}
    html body.vx-private #vxQuickStoreResults{position:fixed!important;z-index:240!important;display:flex!important;flex-direction:column!important;width:540px;max-width:calc(100vw - 24px);max-height:440px;box-sizing:border-box!important;margin:0!important;padding:0!important;overflow:hidden!important;background:#132333!important;color:#e7f0f9!important;border:1px solid #59738b!important;border-radius:10px!important;box-shadow:0 16px 40px #0008;font-family:Arial,sans-serif!important}
    html body.vx-private #vxQuickStoreResults[hidden]{display:none!important}
    html body.vx-private #vxQuickStoreResults .vx-store-summary{display:flex;align-items:center;justify-content:space-between;gap:10px;flex:0 0 auto;margin:0!important;padding:11px 14px!important;border-bottom:1px solid #30485d;font:600 12px/18px Arial,sans-serif!important;color:#dcebf7}
    html body.vx-private #vxQuickStoreList{position:relative;display:block!important;min-height:0;flex:1 1 auto;overflow:auto!important;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#6b859c #132333;padding:5px!important;margin:0!important}
    html body.vx-private #vxQuickStoreResults #vxQuickStoreList>button{appearance:none!important;display:grid!important;grid-template-columns:52px minmax(0,1fr) auto!important;align-items:center!important;gap:11px!important;box-sizing:border-box!important;width:100%!important;height:auto!important;min-height:64px!important;max-height:none!important;padding:10px!important;margin:0 0 3px!important;border:1px solid transparent!important;border-radius:6px!important;background:transparent!important;color:#eaf3fc!important;text-align:left!important;text-transform:none!important;white-space:normal!important;font:500 14px/20px Arial,sans-serif!important;cursor:pointer;box-shadow:none!important;overflow:visible!important}
    html body.vx-private #vxQuickStoreResults #vxQuickStoreList>button:hover,
    html body.vx-private #vxQuickStoreResults #vxQuickStoreList>button.is-active{background:#23425b!important;border-color:#709ab8!important}
    html body.vx-private #vxQuickStoreResults #vxQuickStoreList>button:focus-visible{outline:2px solid #9bd8ff!important;outline-offset:-2px}
    html body.vx-private #vxQuickStoreResults .vx-store-number{display:flex;align-items:center;justify-content:center;align-self:center;box-sizing:border-box;min-height:34px;padding:5px 4px;border:1px solid #47667e;border-radius:5px;background:#20394e;color:#d2edff;font:700 14px/20px Arial,sans-serif;font-variant-numeric:tabular-nums}
    html body.vx-private #vxQuickStoreResults .vx-store-copy{display:flex;flex-direction:column;gap:3px;min-width:0;text-align:left}
    html body.vx-private #vxQuickStoreResults .vx-store-name{display:block;font:600 14px/20px Arial,sans-serif!important;color:#f3f7fb;overflow-wrap:anywhere}
    html body.vx-private #vxQuickStoreResults .vx-store-region{display:block;font:400 12px/17px Arial,sans-serif!important;color:#bbcede;overflow-wrap:anywhere}
    html body.vx-private #vxQuickStoreResults .vx-store-selected{display:block;align-self:center;padding:3px 6px;border:1px solid #527f79;border-radius:4px;background:#24463f;color:#c2e8dc;font:600 11px/16px Arial,sans-serif!important}
    html body.vx-private #vxQuickStoreResults .vx-store-help{flex:0 0 auto;margin:0!important;padding:8px 14px!important;border-top:1px solid #30485d;background:#10202e;color:#a9bfd2;font:400 11px/16px Arial,sans-serif!important}
    body.vx-private #vxStoreLedgerReference{margin:0 10px 10px;padding-top:8px;border-top:1px solid #40576b;color:#c4d4e4;font:12px/1.45 Arial,sans-serif;overflow-wrap:anywhere}
    @media(max-width:760px){html body.vx-private.vx-deal-desk>header #vxManagerLocation #vxManagerDealershipName{flex-basis:100%!important;max-width:none!important;min-width:0!important}html body.vx-private #vxQuickStoreResults #vxQuickStoreList>button{grid-template-columns:46px minmax(0,1fr) auto!important;gap:8px!important}}
  `;
  function positionResults(doc, view) {
    if (view.results.hidden || !view.input.getBoundingClientRect) return;
    const rect = view.input.getBoundingClientRect(), win = doc.defaultView;
    const viewportWidth = win?.innerWidth || doc.documentElement?.clientWidth;
    const viewportHeight = win?.innerHeight || doc.documentElement?.clientHeight;
    if (!viewportWidth || !viewportHeight) return;
    const width = Math.min(Math.max(rect.width, 540), viewportWidth - 24);
    const below = viewportHeight - rect.bottom - 14, above = rect.top - 14;
    const useAbove = below < 180 && above > below;
    const height = Math.max(100, Math.min(440, useAbove ? above : below));
    Object.assign(view.results.style, {width: width + 'px', left: Math.max(12, Math.min(rect.left, viewportWidth - width - 12)) + 'px',
      maxHeight: height + 'px', top: useAbove ? 'auto' : rect.bottom + 7 + 'px', bottom: useAbove ? viewportHeight - rect.top + 7 + 'px' : 'auto'});
  }
  function setActive(view, index, scroll = true) {
    view.active = index >= 0 && index < view.buttons.length ? index : -1;
    view.buttons.forEach((button, n) => {button.classList.toggle('is-active', n === view.active);button.setAttribute('aria-selected', String(n === view.active));});
    const button = view.buttons[view.active];
    if (!button) {view.input.removeAttribute('aria-activedescendant');return;}
    view.input.setAttribute('aria-activedescendant', button.id);
    // Scroll only the result list; scrollIntoView can displace the Manager header.
    if (scroll && Number.isFinite(button.offsetTop)) {
      const top = button.offsetTop, bottom = top + button.offsetHeight;
      if (top < view.list.scrollTop) view.list.scrollTop = top;
      else if (bottom > view.list.scrollTop + view.list.clientHeight) view.list.scrollTop = bottom - view.list.clientHeight;
    }
  }
  function renderResults(doc, view) {
    const query = view.input.value, matches = search(query), expected = scope(), results = view.results;
    results.hidden = false;view.input.setAttribute('aria-expanded', 'true');
    if (view.query === query && view.expected === expected && view.indexSource === directoryCache.rows) {positionResults(doc, view);return;}
    view.query = query;view.expected = expected;view.indexSource = directoryCache.rows;view.matches = matches;
    view.list.replaceChildren();view.list.scrollTop = 0;view.buttons = [];setActive(view, -1);
    view.note.textContent = matches.length ? matches.length + (matches.length === 1 ? ' store' : ' stores') + ' · Select for this deal' : 'No matching stores · Try a name, store number or region';
    const currentId = identity.snapshot().storeId;
    for (const row of matches) {
      const button = doc.createElement('button');button.type = 'button';button.tabIndex = -1;button.dataset.vxQuickStoreId = row.storeId;
      button.id = 'vxStoreOption' + row.storeId;button.setAttribute('role', 'option');button.setAttribute('aria-selected', 'false');
      button.setAttribute('aria-label', 'Use Store ' + row.storeId + ' · ' + (row.name || 'Name needs confirmation') + ' · ' + (row.region || 'Region needs confirmation'));
      button.title = [row.ledgerName && row.ledgerName !== row.name ? 'Ledger name: ' + row.ledgerName : '',
        row.ledgerCode ? 'Ledger code: ' + row.ledgerCode : '', row.dmsRegion || 'DMS region not provided in the ledger'].filter(Boolean).join(' · ');
      const number = doc.createElement('span');number.className = 'vx-store-number';number.textContent = row.storeId;
      const copy = doc.createElement('span');copy.className = 'vx-store-copy';
      const name = doc.createElement('span');name.className = 'vx-store-name';name.textContent = row.name || 'Name needs confirmation';
      const region = doc.createElement('span');region.className = 'vx-store-region';
      region.textContent = row.dmsRegion && row.region === row.ledgerRegion ? [row.region, row.dmsCodes.join(' / '), row.dmsAccount].filter(Boolean).join(' · ') : row.region || 'Region needs confirmation';
      copy.append(name, region);button.append(number, copy);
      if (row.storeId === currentId) {const selected = doc.createElement('span');selected.className = 'vx-store-selected';selected.textContent = 'Current';button.append(selected);}
      const index = view.buttons.length;view.buttons.push(button);
      button.addEventListener('mousedown', event => event.preventDefault());
      button.addEventListener('mouseenter', () => setActive(view, index, false));
      button.addEventListener('click', () => {
        if (scope() !== expected) {view.close();return;}
        if (typeof v59QC !== 'undefined' && v59QC.importBusy || typeof v49Restoring !== 'undefined' && v49Restoring) {view.note.textContent = 'Finish the current screenshot or recall, then select the store.';return;}
        if (identity.selectStore(row.storeId)) view.close();
      });
      view.list.append(button);
    }
    positionResults(doc, view);
  }
  function mount() {
    const doc = managerDocument(), location = doc?.getElementById('vxManagerLocation');
    if (!location || !doc.body.classList.contains('vx-private')) return;
    if (!doc.getElementById('vxDealershipWorkflowStyles')) {const style = doc.createElement('style');style.id = 'vxDealershipWorkflowStyles';style.textContent = css;doc.head.append(style);}
    let view = views.get(doc);
    if (!view) {
      const host = doc.createElement('div');host.id = 'vxManagerDealershipName';
      const label = doc.createElement('label');label.htmlFor = 'vxQuickStoreSearch';label.textContent = 'Store Ledger';
      const input = doc.createElement('input');input.id = 'vxQuickStoreSearch';input.type = 'search';input.autocomplete = 'off';input.placeholder = 'Store #, name, or region';
      input.setAttribute('role', 'combobox');input.setAttribute('aria-autocomplete', 'list');input.setAttribute('aria-haspopup', 'listbox');
      input.setAttribute('aria-label', 'Search Store Ledger by number, name, or region');input.setAttribute('aria-controls', 'vxQuickStoreList');input.setAttribute('aria-expanded', 'false');
      const results = doc.createElement('div');results.id = 'vxQuickStoreResults';results.hidden = true;results.setAttribute('aria-label', 'Dealership search results');
      const note = doc.createElement('p');note.className = 'vx-store-summary';note.setAttribute('role', 'status');note.setAttribute('aria-live', 'polite');
      const list = doc.createElement('div');list.id = 'vxQuickStoreList';list.setAttribute('role', 'listbox');list.setAttribute('aria-label', 'Matching dealerships');
      const help = doc.createElement('p');help.className = 'vx-store-help';help.textContent = '↑ ↓ Navigate   ·   Enter Select   ·   Esc Close';
      results.append(note, list, help);host.append(label, input);location.prepend(host);doc.body.append(results);
      view = {host, input, results, note, list, buttons: [], matches: [], active: -1, editing: false, scope: scope()};views.set(doc, view);
      view.close = () => {view.editing = false;results.hidden = true;input.setAttribute('aria-expanded', 'false');setActive(view, -1);mount();};
      input.addEventListener('focus', () => {view.editing = true;input.select?.();renderResults(doc, view);});
      input.addEventListener('input', () => {view.editing = true;renderResults(doc, view);});
      const keys = event => {
        if (event.key === 'Escape') {event.preventDefault();event.stopPropagation();view.close();}
        else if (event.key === 'Tab') view.close();
        else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault();event.stopPropagation();view.editing = true;renderResults(doc, view);
          const count = view.buttons.length;if (!count) return;
          setActive(view, view.active < 0 ? event.key === 'ArrowDown' ? 0 : count - 1 : (view.active + (event.key === 'ArrowDown' ? 1 : -1) + count) % count);
        } else if (event.key === 'Enter') {
          event.preventDefault();event.stopPropagation();renderResults(doc, view);
          const exact = view.matches.findIndex(row => row.storeId === canonicalID(storeQuery(input.value)));
          const index = view.active >= 0 ? view.active : exact >= 0 ? exact : view.matches.length === 1 ? 0 : -1;
          view.buttons[index]?.click();
        }
      };
      input.addEventListener('keydown', keys);results.addEventListener('keydown', keys);
      doc.addEventListener('click', event => {if (!host.contains(event.target) && !results.contains(event.target)) view.close();});
      const reposition = () => positionResults(doc, view);
      doc.addEventListener('scroll', reposition, true);doc.defaultView?.addEventListener?.('resize', reposition);
    }
    const currentScope = scope();
    if (view.scope !== currentScope) {view.scope = currentScope;view.editing = false;view.results.hidden = true;view.input.setAttribute('aria-expanded', 'false');setActive(view, -1);}
    const current = identity.snapshot();
    if (!view.editing) view.input.value = current.name || clean(facts().vxCapturedStoreName);
    view.input.title = current.storeId ? 'Store ' + current.storeId + ' · ' + current.name + ' · ' + (current.region || 'Region needs confirmation') : facts().vxStoreMatchReview || 'Search the VFI store directory by number, name or region.';
    // Keep disagreement visible in the Manager until the manager resolves it.
    // textContent keeps captured OCR text out of markup and the customer view.
    let captureReview = doc.getElementById('vxStoreCaptureReview');
    if (!captureReview) {
      captureReview = doc.createElement('small'); captureReview.id = 'vxStoreCaptureReview';
      captureReview.setAttribute('role', 'status'); location.after(captureReview);
    }
    const message = facts().vxStoreMatchConflict && !current.storeId ? clean(facts().vxStoreMatchReview) : '';
    if (captureReview.textContent !== message) captureReview.textContent = message;
    captureReview.hidden = !message;
    if (message) view.input.setAttribute('aria-describedby', 'vxStoreCaptureReview');
    else view.input.removeAttribute('aria-describedby');
    const ledger = globalThis.VXStoreDirectory?.rows?.find(row => normID(row.id) === current.storeId);
    const panel = doc.getElementById('vxDealerIdentityPanel');
    let reference = doc.getElementById('vxStoreLedgerReference');
    if (panel && ledger) {
      if (!reference) {reference = doc.createElement('p');reference.id = 'vxStoreLedgerReference';panel.append(reference);}
      reference.textContent = 'DMS ledger: ' + (ledger.dmsRegion || 'Region not provided') +
        (ledger.ledgerCode ? ' · Ledger code: ' + ledger.ledgerCode : '') +
        (ledger.displayName ? ' · Ledger name: ' + ledger.name : '') +
        (current.manual ? ' · Current deal uses confirmed manager details.' : '');
      reference.hidden = false;
    } else if (reference) reference.hidden = true;
    positionResults(doc, view);
  }
  if (typeof v58ExtractDeal === 'function') {const prior = v58ExtractDeal;globalThis.v58ExtractDeal = function (result, words, lines, ...rest) {return enrichRead(prior.call(this, result, words, lines, ...rest), lines);};}
  if (globalThis.VXDealSession?.prepare) {
    const prior = VXDealSession.prepare;
    VXDealSession.prepare = function (token, incoming, fields, ...rest) {
      if (token?.epoch !== undefined && token.epoch !== epoch()) return prior.call(this, token, incoming, fields, ...rest);
      enrichRead({facts: incoming, fields});return prior.call(this, token, incoming, fields, ...rest);
    };
  }
  if (globalThis.VXDealSession?.committed) {const prior = VXDealSession.committed;VXDealSession.committed = function (...args) {const result = prior.apply(this, args);mount();return result;};}
  for (const name of ['v38RenderManager', 'v38OpenManager', 'v41AfterImport']) {
    const prior = globalThis[name];if (typeof prior !== 'function') continue;
    globalThis[name] = function (...args) {recoverCurrent();const result = prior.apply(this, args);mount();return result;};
  }
  if (typeof v49Recall === 'function') {
    const prior = v49Recall;
    globalThis.v49Recall = async function (...args) {
      const result = await prior.apply(this, args);
      if (recoverCurrent()) identity.refresh();
      mount();
      if (result) {
        // The native ledger already announces the recalled number and store.
        // Clear the previous blank-deal instructions without hiding warnings.
        const doc = managerDocument();
        for (const id of ['vxDealSessionStatus', 'v41ManagerMessage']) {
          const note = doc?.getElementById(id);
          if (note?.textContent === 'New deal ready. Paste a Darwin screenshot or choose a file.') note.textContent = '';
        }
        const projection = doc?.getElementById('vxCustomerWindowStatus');
        if (/^Customer (?:window|view) ready for the next deal\.$/.test(projection?.textContent || ''))
          projection.textContent = 'Ready to present the recalled deal.';
      }
      return result;
    };
  }
  globalThis.VXDealershipWorkflow = Object.freeze({version: 'R5.10.19', matchName, headerNames, enrichRead, recoverCurrent, search, mount});
  if (recoverCurrent()) identity.refresh();
  mount();
})();
