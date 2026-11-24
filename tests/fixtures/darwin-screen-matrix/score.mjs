// Score JSONL committed observations exported by the isolated browser import harness.
// Pass separate output files for baseline and candidate; print one JSON object per file.
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const spec = JSON.parse(await readFile(new URL('./matrix.json', import.meta.url),'utf8'));

export function score(row) {
  const fixture = spec.scenarios.find(item => item.id === row.id);
  if (!fixture) throw Error('Unknown fixture ' + row.id);
  const expected = {...spec.facts};
  if (fixture.crop) for (const key of spec.identity) expected[key] = null;
  if (fixture.missingMonthly) for (const key of ['0.monthly','1.monthly']) expected[key] = null;
  if (fixture.unreadable) for (const key of Object.keys(expected)) expected[key] = null;
  const actual = {...row.facts};
  for (const [index, product] of (actual.products || []).entries()) {
    for (const k of ['name','price','monthly']) actual[index+'.'+k] = product[k];
  }
  const mismatches = [];
  let visible = 0, missingSource = 0, accepted = 0, withheld = 0;
  for (const [key, target] of Object.entries(expected)) {
    const found = actual[key];
    const absent = found === null || found === undefined || found === '';
    if (target === null) {
      missingSource++;
      if (absent) {withheld++; continue;}
    } else {
      visible++;
      if (!absent && String(found) === String(target)) {accepted++; continue;}
    }
    mismatches.push({key, expected:target, actual:absent ? null : found});
  }
  return {
    id:row.id, startedEmpty:row.startedEmpty === true, status:row.status || [],
    visibleCorrect:accepted, visible, withheld, missingSource, seconds:row.elapsed,
    missed: mismatches.filter(item => item.expected !== null && item.actual === null).length,
    wrongAccepted: mismatches.filter(item => item.actual !== null).length,
    extraProductRows: (actual.products || []).slice(fixture.unreadable ? 0 : 2),
    mismatches
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  if (process.argv.length < 3) throw Error('Supply the exported baseline and/or candidate JSONL paths.');
  for (const filename of process.argv.slice(2)) {
    const rows=(await readFile(filename,'utf8')).trim().split(/\n/).filter(Boolean).map(JSON.parse);
    console.log(JSON.stringify({filename, results:rows.map(score)}, null, 2));
  }
}
