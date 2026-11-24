/* Private Manager reference. Read positioned text already produced by Darwin OCR. */
(function () {
  'use strict';
  const headings = {
    factors: /^deal factors$/,
    previous: /^previously purchased$/,
    similar: /^similar customers(?: also purchased)?$/,
    interview: /^latest interview$/,
  };
  const warranty = /^(\d{1,3})\s*(years?|months?)\s*\/\s*(\d{1,3}(?:,\d{3})+|\d{1,7}|unlimited)\s+miles?\s+((?:limited\s+)?(?:basic|bumper[ -]to[ -]bumper|roadside(?: assistance)?|rust|corrosion(?: perforation)?|drivetrain|powertrain|high[ -]tech|emissions|hybrid|electric vehicle|battery) warranty)$/i;
  const tidy = value => String(value ?? '').replace(/\s+/g, ' ').trim();
  const median = values => values.sort((a, b) => a - b)[Math.floor(values.length / 2)];
  const withoutBullet = value => tidy(value).replace(/^[○◦•●·°*|:]+\s*/, '');
  const comparison = value => tidy(value).toLowerCase();
  const product = value => /^[\p{L}\d][\p{L}\p{M}\d &'’©®™+()./\-]{1,79}$/u.test(value) &&
    !/\b\d{5,}\b|\b[A-HJ-NPR-Z0-9]{17}\b/.test(value);
  const key = '_vxDarwinReference';

  function panels(lines) {
    const rows = [];
    for (const line of lines || []) {
      for (const [index, word] of (line.words || []).entries()) {
        const h = Math.max(5, (word.y1 - word.y0) || 10);
        const title = [];
        for (const next of line.words.slice(index, index + 4)) {
          if (title.length && next.x0 - title.at(-1).x1 > h * 1.6) break;
          title.push(next);
          const label = comparison(withoutBullet(title.map(w => w.text).join(' '))).replace(/:$/, '');
          const section = Object.keys(headings).find(name => headings[name].test(label));
          if (section) {
            rows.push({section, x: word.x0, end: next.x1, y: line.y, h});
            break;
          }
        }
      }
    }
    return rows;
  }

  function read(lines) {
    const anchors = panels(lines);
    const groups = anchors.map(anchor => anchors.filter(other => Math.abs(anchor.x - other.x) <= anchor.h * 6));
    const group = groups.sort((a, b) => new Set(b.map(item => item.section)).size - new Set(a.map(item => item.section)).size)[0];
    if (!group || new Set(group.map(item => item.section)).size < 2) return null;
    const sections = [...new Map(group.sort((a, b) => a.y - b.y).map(item => [item.section, item])).values()];
    const glyph = median(sections.map(item => item.h));
    const left = median(sections.map(item => item.x)) - glyph * 3;
    // Re-form baselines within the sidebar. Labels, bullets and percentages
    // have different text heights and can straddle the page-wide OCR rows.
    const words = lines.flatMap(row => row.words || []).filter(word => word.x0 >= left)
      .map(word => ({...word, center: (word.y0 + word.y1) / 2})).sort((a, b) => a.center - b.center);
    const local = [];
    for (const word of words) {
      const last = local.at(-1);
      if (last && word.center - last.start <= glyph * .55) last.words.push(word);
      else local.push({start: word.center, words: [word]});
    }
    const lane = local.map(row => ({
      y: median(row.words.map(word => word.center)),
      text: withoutBullet(row.words.sort((a, b) => a.x0 - b.x0).map(word => word.text).join(' ')),
    })).filter(row => row.text);
    for (const row of lane) {
      const normalized = comparison(row.text).replace(/^[®©]+\s*/, '').replace(/:$/, '');
      const section = Object.keys(headings).find(name => headings[name].test(normalized));
      if (section && !sections.some(anchor => anchor.section === section)) sections.push({section, y: row.y, h: glyph});
    }
    sections.sort((a, b) => a.y - b.y);
    const first = sections[0];
    const top = lane.filter(row => row.y < first.y - first.h && first.y - row.y <= first.h * 38);
    const vinCandidates = [...new Set(top.map(row => row.text.toUpperCase().match(/^(?:VIN\s*[:#]?\s*)?([A-HJ-NPR-Z0-9]{17})$/)?.[1]).filter(Boolean))];
    const coverage = top.flatMap((row, index) => {
      const next = top[index + 1], continues = next && next.y - row.y <= first.h * 3 && /^(?:assistance )?warranty$/i.test(next.text);
      const match = (continues ? row.text + ' ' + next.text : row.text).match(warranty);
      return match ? [{name: match[4], term: match[1] + ' ' + match[2], miles: match[3]}] : [];
    });
    const result = {vin: vinCandidates.length === 1 ? vinCandidates[0] : '', conflictingVIN: vinCandidates.length > 1, rows: {}};
    if (coverage.length) result.rows.coverage = coverage.slice(0, 12);
    for (const [index, section] of sections.entries()) {
      const bottom = sections[index + 1]?.y ?? section.y + section.h * 34;
      const values = lane.filter(row => row.y > section.y + section.h * .65 && row.y < bottom - section.h * .65).map(row => row.text);
      if (section.section === 'factors') {
        const items = values.reduce((found, value) => {
          if (/^(?:gap insurance|vehicle recovery)$/i.test(value)) found.push({name: value, lines: []});
          else if (found.length) found.at(-1).lines.push(value);
          return found;
        }, []).map(({name, lines}) => {
          const text = lines.join(' ');
          const percentage = /\b(\d{1,2}|100)\s*%/.exec(text)?.[1];
          const isGap = /^gap insurance$/i.test(name);
          const threshold = /\btop\s+(\d{1,3})\s+NICB\b/i.exec(text)?.[1];
          const detail = isGap && percentage && /amount\s+financed/i.test(text) && /purchase\s+price/i.test(text)
            ? 'Darwin flags financing above ' + percentage + '% of the purchase price.'
            : !isGap && threshold && /hot\s*spot/i.test(text)
              ? 'Darwin flags a top ' + threshold + ' NICB hotspot.'
              : '';
          return {name, detail};
        });
        if (items.length) result.rows.factors = items;
      }
      if (section.section === 'previous') {
        if (values.some(value => /^no (?:previous purchases|previously purchased products)(?: found)?[.!]?$/i.test(value))) result.rows.previous = [];
        else if (values.length && values.every(product)) result.rows.previous = values.slice(0, 12);
      }
      if (section.section === 'similar') {
        const matches = values.flatMap(value => {
          const match = value.match(/^(.+?)\s+(100|[1-9]?\d)\s*%$/);
          return match && product(match[1]) ? [{name: match[1], percent: Number(match[2])}] : [];
        });
        if (matches.length) result.rows.similar = matches.slice(0, 15);
      }
      if (section.section === 'interview') {
        const status = values.join(' ').match(/^(?:interview\s+)?(not yet completed|not completed|completed|in progress|not started)\b/i)?.[1];
        if (status) result.rows.interview = status[0].toUpperCase() + status.slice(1).toLowerCase();
      }
    }
    return Object.keys(result.rows).length ? result : null;
  }

  function collect(captures, incomingVin) {
    const rows = {}, conflicts = new Set();
    const vins = [...new Set(captures.map(value => value.vin).filter(Boolean))];
    if (captures.some(value => value.conflictingVIN) || vins.length > 1 || vins.length && incomingVin && vins[0] !== incomingVin) return null;
    for (const capture of captures) for (const [section, value] of Object.entries(capture.rows)) {
      if (conflicts.has(section)) continue;
      const prior = rows[section];
      if (prior === undefined) { rows[section] = value; continue; }
      if (comparison(JSON.stringify(prior)) === comparison(JSON.stringify(value))) continue;
      if (Array.isArray(prior) && Array.isArray(value) && prior.length && value.length) {
        const items = arr => arr.map(item => comparison(JSON.stringify(item)));
        if (items(prior).every(item => items(value).includes(item))) { rows[section] = value; continue; }
        if (items(value).every(item => items(prior).includes(item))) continue;
      }
      delete rows[section];
      conflicts.add(section);
    }
    return {vin: vins[0] || '', rows, conflicts: [...conflicts]};
  }

  function identity(form) {
    return {vin: tidy(form?.vin).toUpperCase(), deal: tidy(form?.darwinDealNumber), store: tidy(form?.darwinStoreId)};
  }

  function snapshot(form) {
    const saved = form?.[key], current = identity(form);
    return saved?.version === 1 && (current.vin || current.deal && current.store) &&
      ['vin','deal','store'].every(field => current[field] === saved.identity?.[field]) ? saved.rows || {} : {};
  }

  function apply(form, capture, identityFromImport, same) {
    if (!capture) return false;
    const current = identity(form), incoming = identity(identityFromImport);
    const referenceVin = capture.vin || incoming.vin;
    if (['vin','deal','store'].some(field => current[field] && incoming[field] && current[field] !== incoming[field])) return false;
    if (referenceVin ? current.vin !== referenceVin : !same && !(incoming.deal && incoming.deal === current.deal && incoming.store && incoming.store === current.store)) return false;
    if (!current.vin && !(current.deal && current.store)) return false;
    const rows = {...(same ? snapshot(form) : {}), ...capture.rows};
    for (const section of capture.conflicts) delete rows[section];
    form[key] = {version: 1, identity: current, rows};
    return true;
  }

  globalThis.VXDarwinReference = Object.freeze({read, collect, snapshot, apply});
})();
