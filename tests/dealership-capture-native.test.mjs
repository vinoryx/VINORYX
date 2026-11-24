import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {createContext, runInContext} from 'node:vm';
import {Document} from './helpers/admin-dom.cjs';
import {installDealerDirectorySource} from '../lib/hosted-program.mjs';

// The protected baseline is supplied locally, never copied into this test or
// committed as a second engine. Run with VINORYX_CURRENT_BUILD=/path/to/R5.10.9.html.
// These are integration tests of native OCR-box normalization/grouping, the
// parser wrappers, V59 import, session prepare/merge/commit and dealer identity.
// OCR responses are synthetic. Unrelated finance, product, VIN/OEM and vehicle
// application helpers are stubbed; this does not test OCR accuracy or a browser.
const fixturePath = process.env.VINORYX_CURRENT_BUILD;
const source = fixturePath ? readFileSync(fixturePath, 'utf8') : null;
const addon = readFileSync(new URL('../lib/dealership-workflow.js', import.meta.url), 'utf8');
const directory = readFileSync(new URL('../lib/store-directory.js', import.meta.url), 'utf8');
const plain = value => JSON.parse(JSON.stringify(value));
const nativeTest = (name, body) => test(name, {skip: !source && 'Set VINORYX_CURRENT_BUILD to the protected R5.10.9 fixture'}, body);

function section(text, start, end) {
  const first = text.indexOf(start), last = text.indexOf(end, first + start.length);
  assert.ok(first >= 0 && last > first, `Missing native source boundary: ${start}`);
  return text.slice(first, last);
}

function script(text, id) {
  const matches = [...text.matchAll(new RegExp('<script\\b[^>]*\\bid="' + id + '"[^>]*>([\\s\\S]*?)<\\/script>', 'g'))];
  assert.equal(matches.length, 1, `Expected one native ${id} script`);
  return matches[0][1];
}

function nativeParts() {
  const anchors = script(source, 'vxDarwinAnchors');
  const session = script(source, 'vxDealSessionModule');
  return {
    identity: script(installDealerDirectorySource(source), 'vxDealerIdentityIntegration'),
    parser: [
      section(source, 'function v58OcrWords(', '\nfunction v58Median('),
      section(source, 'function v58Median(', '\nfunction v58GroupLines('),
      section(source, 'function v58GroupLines(', '\nfunction v58ReadSections('),
      section(source, 'function v58ExtractDeal(', '\nasync function v58RecheckNames('),
    ].join('\n'),
    header: section(anchors, 'function header(lines){', '\nfunction vehicleDates('),
    wrapper: section(anchors, 'const original=v58ExtractDeal;', '\nfunction blueInk('),
    reader: section(source, 'async function v59ReadFullScreenshot(', '\nv34ReadFullScreenshot=v59ReadFullScreenshot;'),
    coreFields: section(source, 'function v20CoreFields(', '\nfunction v20DisplayReview('),
    session: [
      section(session, 'async function prepare(token,', '\nfunction merge(prior,'),
      section(session, 'function merge(prior,', '\nfunction committed(token)'),
      section(session, 'function committed(token)', '\nfunction failed(token,'),
    ].join('\n'),
  };
}
const native = source ? nativeParts() : null;

function wordBoxes(text, x, y, height, scale = 1) {
  let at = x;
  return text.split(' ').map(text => {
    const width = Math.max(8, text.length * height * .52);
    const word = {text, bbox: {x0: at * scale, y0: y * scale, x1: (at + width) * scale, y1: (y + height) * scale}};
    at += width + height * .45;
    return word;
  });
}

function screenshot(lines, {scale = 1, wholeLines = false, title = 'FI DASHBOARD'} = {}) {
  const rows = [...(title ? [{text: title, y: 126, height: 23}] : []), ...lines.map((text, i) => ({text, y: 151 + i * 14, height: 11}))];
  if (wholeLines) return {data: {lines: rows.map(({text, y, height}) => ({
    text, bbox: {x0: 209 * scale, y0: y * scale, x1: (209 + text.length * height * .6) * scale, y1: (y + height) * scale},
  }))}};
  return {data: {words: rows.flatMap(({text, y, height}) => wordBoxes(text, 209, y, height, scale))}};
}

async function capture(ocr, {storeId = ''} = {}) {
  const document = new Document();document.body.innerHTML = '<div id="formArea"></div>';
  const vin = '1G1YB2D45R5103813', phases = [];
  const seed = {customer: 'Test Customer', vin, make: 'Chevrolet', model: 'Corvette', year: '2024',
    term: 60, apr: 5, amountFinanced: 30000, darwinDealNumber: 'QA518', inservice: '2024-01-01'};
  if (storeId) seed.darwinStoreId = storeId;
  const context = createContext({
    document, console, queueMicrotask, state: {form: {}}, v34Deal: {facts: {}, products: []},
    v57Directory: [], v38Manager: null, v59QC: {importBusy: false}, v49Restoring: false, v50StoreFallback: '',
    v20Busy: false, v21CatalogBusy: false, v34Reading: false, v34Dirty: false, v38Fingerprint: '',
    v50GetStore: () => '', v50SetStore() {}, v57ApplyStore: () => null,
    v38RenderManager() {}, v38OpenManager() {}, v38RenderMenu() {}, v41AfterImport() {},
    v59Missing: value => value == null || value === '',
    v34Num: value => value == null || value === '' ? null : Number(value),
    v33CleanScreenshotValue: value => value == null ? '' : String(value),
    v20GetWorker: async () => ({setParameters: async () => {}, recognize: async () => ocr}),
    v20ImageForOCR: async () => ({width: 1920, height: 1080}),
    vxRecoverVehicleHeadings: async (_worker, _canvas, lines) => lines,
    v59FindTable: () => ({headerY: 500, bottomY: 950, tableStart: 800, nameRight: 1000, priceLeft: 1100, monthLeft: 1200}),
    v58ReadSections: lines => ({left: '', mid: '', right: '', all: lines.map(row => row.text).join('\n')}),
    v34ParseDealFacts: () => ({facts: plain(seed), fields: plain(seed)}),
    v57MergeOverview() {}, vxVehicleDateCell: () => null, v58AnchoredValue: () => null, v55ApplyLeaseFacts() {},
    vxReadFinanceRows: () => ({}), vxFinanceRows: () => [], vxApplyFinance() {}, v50ParseDarwinHeader: () => ({}),
    vx57PurchasedVehicle: () => ({}), vxApplyVehicleRows() {},
    v59VINFromVehicleRow: () => vin, v59RetryVIN: async () => '', vxVehicleRow: () => null,
    vxRecoverMissingProductNames: async (_worker, _canvas, lines) => lines,
    v59ReadProducts: () => ({warnings: [], products: [], productTotal: null}),
    v59ValidateSnapshot: () => ({type: 'FINANCE'}),
    v59Snapshot: () => ({facts: {}, products: [], hadFingerprint: false}),
    v34SyncCoreDealData() {}, v34ReviewImport() {}, v59Restore() {},
    v59CleanupApplyVSCDefault() {}, v59CleanupSyncDate() {}, v34Status() {},
    __phases: phases, __copy: plain,
  });

  // Native preparation and commit run in a fresh-deal session; identity choice,
  // archive persistence and unrelated UI are controlled dependencies here.
  runInContext(`(function () {
    const copy = __copy;let epoch = 1, lastImport;
    const assert = token => {if (token.epoch !== epoch) throw Error('stale capture');};
    const identity = () => 'new', hasDeal = () => false, archive = () => true;
    const reset = () => {state.form = {};v34Deal.facts = {};}, status = () => {}, ask = async () => 'new';
    const snapshot = () => ({state: copy(state), tier: v59Snapshot(), manual: copy(state.form._vxManualFields || {})});
    ${native.session}
    globalThis.VXDealSession = {begin: () => ({epoch, snapshot: snapshot()}), assert, prepare, merge, committed,
      failed: (_token, error) => {throw error;}, finish() {}, get epoch() {return epoch;}};
  })();`, context);

  // Preserve the actual core-field allowlist: dealership fields must survive
  // through native dealer commit, not by a permissive Object.assign stub.
  runInContext(native.coreFields + `\nasync function v20ApplyDeal(fields) {
    __phases.push({phase: 'apply', fields: __copy(fields), core: __copy(v20CoreFields(fields))});
    Object.assign(state.form, v20CoreFields(fields));
  }`, context);
  runInContext(directory, context);
  runInContext(native.identity, context);
  runInContext(native.parser, context);
  runInContext(`(function () {
    const clean = value => String(value || '').normalize('NFKC').replace(/[^a-z0-9]+/gi, ' ').trim().toLowerCase();
    ${native.header}
    function vehicleDates() {return {};}
    function declaredType() {return '';}
    ${native.wrapper}
  })();`, context);
  runInContext(addon, context);

  const prepare = context.VXDealSession.prepare;
  context.VXDealSession.prepare = async function (token, facts, fields, ...rest) {
    phases.push({phase: 'beforePrepare', facts: plain(facts), fields: plain(fields)});
    const result = await prepare.call(this, token, facts, fields, ...rest);
    phases.push({phase: 'afterPrepare', facts: plain(facts), fields: plain(fields)});
    return result;
  };
  let commits = 0;
  const committed = context.VXDealSession.committed;
  context.VXDealSession.committed = function (...args) {commits++;return committed.apply(this, args);};
  runInContext(native.reader, context);
  await context.v59ReadFullScreenshot({name: 'synthetic-dealership.png', size: 1, lastModified: 1});
  assert.equal(commits, 1, 'the actual V59 reader reaches native commit');
  assert.equal(context.v59QC.importBusy, false, 'native import cleanup completes');
  return {context, phases, current: plain(context.VXDealerIdentity.snapshot()), facts: plain(context.v34Deal.facts), form: plain(context.state.form)};
}

function assertIdentity(result, {storeId, name, region}) {
  for (const phase of result.phases.filter(item => /Prepare$/.test(item.phase))) {
    for (const target of [phase.facts, phase.fields]) {
      assert.equal(target.darwinStoreId, storeId, phase.phase);
      assert.equal(target.dealershipName, name, phase.phase);
      assert.equal(target.dealershipRegion, region, phase.phase);
    }
  }
  const applied = result.phases.find(item => item.phase === 'apply');
  assert.ok(applied, 'native V59 exercises vehicle application before commit');
  for (const key of ['darwinStoreId', 'dealershipName', 'dealershipRegion']) assert.equal(applied.core[key], undefined);
  assert.deepEqual({storeId: result.current.storeId, name: result.current.name, region: result.current.region}, {storeId, name, region});
  for (const target of [result.facts, result.form]) {
    assert.equal(target.darwinStoreId, storeId);
    assert.equal(target.dealershipName, name);
    assert.equal(target.dealershipRegion, region);
    assert.equal(target._vxDealerIdentity.storeId, storeId);
  }
}

const lexus = {storeId: '102', name: 'Sterling McCall Lexus', region: 'McCall'};
nativeTest('native full-screen capture commits the single-line Lexus alias as store 102', async () => {
  assertIdentity(await capture(screenshot(['Lexus Southwest Houston'])), lexus);
});

for (const scale of [.5, 1, 2]) {
  for (const lines of [['Lexus Southwest', 'Houston'], ['Lexus', 'Southwest', 'Houston']]) {
    nativeTest(`native full-screen capture joins ${lines.length} smaller dealership lines at ${scale} scale`, async () => {
      assertIdentity(await capture(screenshot(lines, {scale})), lexus);
    });
  }
}

for (const lines of [['Lexus Southwest Houston'], ['Lexus Southwest', 'Houston']]) {
  nativeTest(`native data.lines fallback resolves ${lines.length} dealership line(s) without invented word boxes`, async () => {
    assertIdentity(await capture(screenshot(lines, {wholeLines: true})), lexus);
  });
}

for (const entry of [
  {captured: 'Group 1 Chevrolet Spring', storeId: '125', name: 'Group 1 Chevrolet Spring', region: 'McCall'},
  {captured: 'Ira Ford Auburn', storeId: '327', name: 'Ira Ford Auburn', region: 'North East'},
]) {
  nativeTest(`native full-screen capture commits ledger store ${entry.storeId}`, async () => {
    assertIdentity(await capture(screenshot([entry.captured])), entry);
  });
}

nativeTest('native prepare and commit keep conflicting store 103 and Lexus 102 evidence unresolved', async () => {
  const result = await capture(screenshot(['Lexus Southwest Houston']), {storeId: '103'});
  for (const phase of result.phases.filter(item => /Prepare$/.test(item.phase))) {
    assert.match(phase.facts.vxStoreMatchReview, /conflict/i, phase.phase);
    for (const target of [phase.facts, phase.fields]) {
      assert.ok(!target.darwinStoreId, `${phase.phase} must not resurrect a store number`);
      assert.ok(!target.dealershipName, `${phase.phase} must not choose a canonical name`);
      assert.ok(!target.dealershipRegion, `${phase.phase} must not choose a region`);
    }
  }
  assert.equal(result.current.storeId, '');
  for (const target of [result.facts, result.form]) {
    assert.ok(!target.darwinStoreId);
    assert.ok(!target.dealershipName);
    assert.ok(!target.dealershipRegion);
  }
  assert.match(result.facts.vxStoreMatchReview, /conflict/i);
  assert.ok(result.facts.vxCapturedStoreName, 'raw captured text remains available for review');
});

// Pixel regression for a title and dealer on the same visual line. Tesseract
// recognizes a fictional dashboard, then native normalization, parsing, prepare,
// merge and commit run as above. The production browser worker is tested separately.
nativeTest('pixel OCR retains the dealer beside the Dashboard heading through native commit', async t => {
  const image = fileURLToPath(new URL('./fixtures/darwin-store-125-synthetic.png', import.meta.url));
  const ocr = spawnSync('tesseract', [image, 'stdout', '-l', 'eng', '--psm', '11', 'tsv'], {encoding: 'utf8'});
  if (ocr.error?.code === 'ENOENT') return t.skip('Tesseract CLI is required for the pixel OCR integration');
  assert.equal(ocr.status, 0, ocr.stderr);
  const words = ocr.stdout.trim().split('\n').slice(1).map(line => line.split('\t')).filter(cols => cols[0] === '5').map(cols => {
    const [x0, y0, width, height] = cols.slice(6, 10).map(Number);
    return {text: cols[11], confidence: Number(cols[10]), bbox: {x0, y0, x1: x0 + width, y1: y0 + height}};
  });
  assert.match(words.map(word => word.text).join(' '), /Group 1 Chevrolet Spring/);
  assertIdentity(await capture({data: {words}}), {storeId: '125', name: 'Group 1 Chevrolet Spring', region: 'McCall'});
});

nativeTest('whole-line OCR can place the dashboard title and verified dealer in the same box', async () => {
  const result = {data: {lines: [{text: 'FI Dashboard | Lexus Southwest Houston', bbox: {x0: 20, y0: 50, x1: 570, y1: 76}}]}};
  assertIdentity(await capture(result), lexus);
});


const hyundai = {storeId: '115', name: 'Sterling McCall Hyundai', region: 'McCall'};
nativeTest('Darwin Sterling Hyundai resolves on Finance, Cash, and cropped labelled headers', async () => {
  assertIdentity(await capture(screenshot(['Sterling Hyundai'])), hyundai);
  assertIdentity(await capture(screenshot(['Sterling Hyundai'], {title:'Cash Transaction Dashboard'})), hyundai);
  assertIdentity(await capture(screenshot(['Selling Dealer — Sterling Hyundai'], {title:'', wholeLines:true})), hyundai);
  assertIdentity(await capture(screenshot(['Sterling Hyundai'], {title:'', wholeLines:true})), hyundai);
  assertIdentity(await capture(screenshot(['Store # 0115'], {wholeLines:true})), hyundai);
});
