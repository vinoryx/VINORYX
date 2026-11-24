import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createContext, runInContext} from 'node:vm';
import {Document, Event} from './helpers/admin-dom.cjs';
import {installDealerDirectorySource} from '../lib/hosted-program.mjs';

const addon = readFileSync(new URL('../lib/dealership-workflow.js', import.meta.url), 'utf8');
const index = readFileSync(new URL('../lib/store-directory.js', import.meta.url), 'utf8');
const original = process.env.VINORYX_CURRENT_BUILD ? readFileSync(process.env.VINORYX_CURRENT_BUILD, 'utf8') : null;
const identityTemplate = original || '<script id="vxDealerIdentityIntegration">' + readFileSync(new URL('../lib/dealer-identity.js', import.meta.url), 'utf8') + '</script>';
const identityCode = installDealerDirectorySource(identityTemplate).match(/<script\b[^>]*\bid="vxDealerIdentityIntegration"[^>]*>([\s\S]*?)<\/script>/)[1];
const plain = value => JSON.parse(JSON.stringify(value));

function fixture({storeId = '', captured = '', directory = [], privateManager = true} = {}) {
  const root = new Document(), doc = new Document();
  const create = doc.createElement.bind(doc);
  doc.createElement = tag => {
    const node = create(tag);
    node.contains = other => {for (let x = other; x; x = x.parentElement) if (x === node) return true;return false;};
    node.select = () => {node.selected = true;};
    return node;
  };
  doc.body.className = privateManager ? 'vx-private vx-deal-desk' : '';
  doc.body.innerHTML = '<header><div id="vxManagerLocation"><label>Store<input id="v50StoreId"></label><button id="v57StoreToggle">Stores</button><label>Region<input id="vxManagerRegion"></label><button id="save">Save deal</button></div></header><main><input id="privateDraft" value="unsaved"><div id="v46CurrentAmount">$800.00</div></main>';
  let epoch = 1, parserResult = {facts: {}, fields: {}}, context;
  const calls = {parser: 0, prepare: 0, commit: 0, render: 0, save: 0};
  context = createContext({document: root, console, queueMicrotask,
    state: {form: {darwinStoreId: storeId, vin: '1G1YB2D45R5103813', darwinDealNumber: '146372'}},
    v34Deal: {facts: {darwinStoreId: storeId, vxCapturedStoreName: captured}, products: [{id: 'vsc', price: 4000}]},
    v38Manager: {document: doc, closed: false}, v57Directory: directory, v59QC: {importBusy: false}, v49Restoring: false,
    v50GetStore: () => '', v50SetStore: () => {}, v57ApplyStore: () => null, v50StoreFallback: '',
    v38RenderManager: () => {calls.render++;return 'manager';}, v38OpenManager: () => 'opened', v38RenderMenu: () => 'menu',
    v41AfterImport: () => 'imported', v49ScheduleSave: () => calls.save++, v49Recall: async () => true,
    v58ExtractDeal: () => {calls.parser++;return plain(parserResult);},
    VXDealSession: {
      get epoch() {return epoch;},
      mark(key, value) {context.state.form._vxManualFields = {...context.state.form._vxManualFields, [key]: value};},
      async prepare(token, facts, fields) {
        calls.prepare++;if (token.epoch !== epoch) throw Error('stale');
        token.choice ||= 'same';
        if (token.choice === 'same') for (const [key, value] of Object.entries(token.snapshot.manual || {})) {facts[key] = value;if (key in fields) fields[key] = value;}
        context.v34Deal.facts = {...context.v34Deal.facts, ...facts};Object.assign(context.state.form, fields);return 'same';
      },
      committed(token) {calls.commit++;if (token.epoch !== epoch) throw Error('stale');},
    },
  });
  runInContext(index, context);runInContext(identityCode, context);runInContext(addon, context);
  return {context, root, doc, calls, api: context.VXDealershipWorkflow,
    setRead(value) {parserResult = value;},
    token() {return {epoch, snapshot: {manual: plain(context.state.form._vxManualFields || {})}};},
    newDeal() {epoch++;context.state.form = {};context.v34Deal.facts = {};context.v38RenderManager();},
  };
}

function row(text, x, y, glyph = 12) {
  let at = x;
  const words = text.split(' ').map(text => {
    const width = Math.max(8, text.length * glyph * .52), x0 = at;at += width + glyph * .45;
    return {text, x0, x1: x0 + width, y0: y, y1: y + glyph, x: x0 + width / 2, y: y + glyph / 2};
  });
  return {words, text, x0: x, x1: at, y: y + glyph / 2};
}

test('normalizes complete dealership names against the actual staff-free directory', () => {
  const f = fixture();
  for (const name of ['Sterling McCall Chevrolet', 'STERLING MCCALL CHEVROLET', 'Sterling-McCall Chevy', 'SterlingMcCallChevrolet', 'Group 1 Chevrolet Spring', 'Group1 Chevrolet Spring', 'Group 1 Chevy Spring']) {
    const hit = f.api.matchName(name).match;
    assert.equal(hit?.storeId, '125', name);assert.equal(hit.region, 'McCall');
    assert.equal(hit.name, 'Group 1 Chevrolet Spring');
  }
  assert.equal(f.api.matchName('Ira Ford-Auburn').match?.storeId, '327');
  assert.equal(f.api.matchName('BMW Tulsa').match?.storeId, '17');
  assert.equal(f.api.matchName('South Pointe Chrysler Dodge Jeep Ram').match?.storeId, '13');
  assert.equal(f.api.matchName('Sterling McCall').match, null);
  assert.equal(f.api.matchName('Chevrolet').match, null);
  for (const name of ['Group 1', 'Group 1 Chevrolet', 'Chevrolet Spring', 'Group 1 Chevrolet North'])
    assert.equal(f.api.matchName(name, {ocr: true}).match, null, name);
});

test('small OCR repair requires a long, unique name and rejects competing matches', () => {
  const f = fixture();
  assert.equal(f.api.matchName('Sterling McCalI Chevrolet', {ocr: true}).match?.storeId, '125');
  assert.equal(f.api.matchName('lra Ford Auburn', {ocr: true}).match?.storeId, '327');
  assert.equal(f.api.matchName('Sterling McCalI Chevrolet').match, null);
  assert.equal(f.api.matchName('Group l Chevrolet Spring', {ocr: true}).match?.storeId, '125');
  assert.equal(f.api.matchName('Group l Chevrolet Spring').match, null);
  const ambiguous = fixture({directory: [{id: '900', name: 'Long Valley Chevrolet', region: 'A'}, {id: '901', name: 'Long Valleys Chevrolet', region: 'B'}]});
  assert.equal(ambiguous.api.matchName('Long Vallez Chevrolet', {ocr: true}).match, null);
  assert.ok(ambiguous.api.matchName('Long Vallez Chevrolet', {ocr: true}).candidates.length > 1);
});

test('owner-confirmed Lexus names and store number search return the same canonical dealership', () => {
  const f = fixture();
  for (const name of ['Sterling McCall Lexus', 'Lexus Southwest Houston', 'Lexus Southwest Housten', 'LEXUS SOUTHWEST HOUSTON']) {
    const hit = f.api.matchName(name).match;
    assert.equal(hit?.storeId, '102', name);assert.equal(hit.name, 'Sterling McCall Lexus');assert.equal(hit.region, 'McCall');
    const matches = f.api.search(name);
    assert.equal(matches.length, 1, name);assert.equal(matches[0].storeId, '102');assert.equal(matches[0].name, 'Sterling McCall Lexus');
  }
  assert.equal(f.api.search('102 McCall')[0]?.storeId, '102');
  assert.equal(f.api.search('').length, 145, 'Darwin aliases do not create duplicate stores');
  assert.equal(f.api.matchName('Lexus of Clear Lake').match?.storeId, '103');
  const sameStore = f.api.enrichRead({facts: {vxCapturedStoreName: 'Lexus Southwest Houston', dealershipName: 'Sterling McCall Lexus'}, fields: {}});
  assert.equal(sameStore.facts.darwinStoreId, '102');assert.equal(sameStore.facts.vxStoreMatchReview, undefined);
});

test('Lexus Southwest aliases permit ordinary OCR repairs without changing known directions or resolving conflicts', () => {
  const f = fixture();
  for (const name of ['Lexus Northwest Houston', 'Lexus North West Houston', 'LexusNorthwestHouston', 'Lexus North Houston', 'Lexus Southeast Houston']) {
    assert.equal(f.api.matchName(name, {ocr: true}).match, null, name);
    const read = f.api.enrichRead({facts: {}, fields: {}}, [row('FI DASHBOARD', 209, 126, 23), row(name, 209, 151, 11)]);
    assert.equal(read.facts.darwinStoreId, undefined, name);assert.match(read.facts.vxStoreMatchReview, /choose its store number/);
  }
  for (const name of ['Sterling McCalI Lexus', 'Lexus Southwest Houslon', 'Lexus Southwast Houston'])
    assert.equal(f.api.matchName(name, {ocr: true}).match?.storeId, '102', name);
  const conflict = f.api.enrichRead({facts: {darwinStoreId: '103', vxCapturedStoreName: 'Lexus Southwest Houston'}, fields: {}});
  assert.equal(conflict.facts.darwinStoreId, undefined);assert.equal(conflict.fields.darwinStoreId, undefined);
  assert.match(conflict.facts.vxStoreMatchReview, /conflicting/);
  const duplicate = fixture({directory: [{id: '900', name: 'Lexus Southwest Houston', region: 'Another region'}]});
  const match = duplicate.api.matchName('Lexus Southwest Houston', {ocr: true});
  assert.equal(match.match, null);assert.deepEqual(plain(match.candidates).sort(), ['102', '900']);
});

test('reads the full name under the Dashboard heading across scaling and wide spacing', () => {
  const f = fixture();
  for (const glyph of [7, 12, 22]) {
    const lines = [row('Finance Manager Dashboard', 80, 30, glyph), row('Sterling McCall Chevrolet', 80, 30 + glyph * 2, glyph), row('Customer Alex Morgan', 80, 30 + glyph * 9, glyph)];
    const read = f.api.enrichRead({facts: {}, fields: {}}, lines);
    assert.equal(read.facts.darwinStoreId, '125');assert.equal(read.fields.dealershipName, 'Group 1 Chevrolet Spring');assert.equal(read.fields.dealershipRegion, 'McCall');
    assert.match(read.facts.vxStoreMatchSource, /Screenshot dealership name/);
  }
  const labelled = f.api.enrichRead({facts: {}, fields: {}}, [row('Dealership: Ira Ford Auburn', 30, 20)]);
  assert.equal(labelled.facts.darwinStoreId, '327');
  const wrapped = f.api.enrichRead({facts: {}, fields: {}}, [row('Finance Manager Dashboard', 80, 30), row('Sterling McCall', 80, 54), row('Chevrolet', 80, 71)]);
  assert.equal(wrapped.facts.darwinStoreId, '125');assert.equal(wrapped.facts.vxCapturedStoreName, 'Sterling McCall Chevrolet');
});

test('screenshot capture joins smaller wrapped dealership lines beneath a larger Dashboard heading at every scale', async () => {
  for (const scale of [.5, 1, 2]) for (const [parts,id,name,region] of [
    [['Lexus Southwest','Houston'],'102','Sterling McCall Lexus','McCall'],
    [['Group 1 Chevrolet','Spring'],'125','Group 1 Chevrolet Spring','McCall'],
    [['Ira Ford','Auburn'],'327','Ira Ford Auburn','North East'],
    [['Group 1','Chevrolet','Spring'],'125','Group 1 Chevrolet Spring','McCall'],
  ]) {
    const f = fixture(), lines = [row('FI DASHBOARD',209 * scale,126 * scale,23 * scale),
      ...parts.map((part,n) => row(part,209 * scale,(151 + n * 14) * scale,11 * scale)),
      row('Customer Alex Morgan',100 * scale,235 * scale,16 * scale)];
    const read = f.context.v58ExtractDeal({},[],lines,null);
    assert.equal(f.calls.parser,1);
    for (const data of [read.facts,read.fields]) {
      assert.equal(data.darwinStoreId,id,parts.join(' ') + ' at scale ' + scale);
      assert.equal(data.dealershipName,name);assert.equal(data.dealershipRegion,region);
    }
    assert.equal(read.facts.vxCapturedStoreName,parts.join(' '));
    const token = f.token();await f.context.VXDealSession.prepare(token,read.facts,read.fields,[]);f.context.VXDealSession.committed(token);
    assert.equal(f.context.VXDealerIdentity.snapshot().storeId,id);
    assert.equal(f.doc.getElementById('vxQuickStoreSearch').value,name);
    assert.equal(f.doc.getElementById('v50StoreId').value,id);
    assert.equal(f.doc.getElementById('vxManagerRegion').value,region);
  }
});

test('native whole-line OCR boxes retain the Dashboard anchor and resolve the exact dealership without extra recognition', async () => {
  for (const heading of ['FI DASHBOARD','DARWIN FI DASHBOARD','Finance Manager Dashboard']) {
    const f = fixture();
    const whole = (text,x,y,glyph) => {
      const line = row(text,x,y,glyph);
      return {...line,words:[{text,x0:x,x1:line.x1,y0:y,y1:y + glyph,x:(x + line.x1) / 2,y:y + glyph / 2,wholeLine:true}]};
    };
    const lines = [whole(heading,209,126,23),whole('Lexus Southwest Houston',209,151,11),whole('Customer Alex Morgan',100,235,16)];
    const read = f.context.v58ExtractDeal({},lines.flatMap(line => line.words),lines,null);
    assert.equal(f.calls.parser,1);
    assert.equal(read.facts.darwinStoreId,'102');assert.equal(read.fields.dealershipName,'Sterling McCall Lexus');assert.equal(read.fields.dealershipRegion,'McCall');
    const token = f.token();await f.context.VXDealSession.prepare(token,read.facts,read.fields,[]);f.context.VXDealSession.committed(token);
    assert.equal(f.doc.getElementById('v50StoreId').value,'102');assert.equal(f.doc.getElementById('vxManagerRegion').value,'McCall');
    assert.equal(f.doc.getElementById('vxQuickStoreSearch').value,'Sterling McCall Lexus');
  }
});

test('wrapped header matching neither skips unrelated rows nor combines neighboring dealership columns', () => {
  const f = fixture();
  const separated = [row('FI DASHBOARD',209,126,23),row('Lexus Southwest',209,151,11),row('Customer Alex Morgan',209,161,5),row('Houston',209,171,11)];
  assert.equal(f.api.enrichRead({facts:{},fields:{}},separated).facts.darwinStoreId,undefined);
  const columns = [row('FI DASHBOARD',209,126,23),row('Lexus Southwest',209,151,11),row('Houston',550,165,11)];
  assert.equal(f.api.enrichRead({facts:{},fields:{}},columns).facts.darwinStoreId,undefined);
  const unrelatedTitle = [row('Customer Dashboard',209,126,23),row('Lexus Southwest Houston',209,151,11)];
  unrelatedTitle[0].words = [{...unrelatedTitle[0].words[0],text:'Customer Dashboard'}];
  assert.equal(f.api.enrichRead({facts:{},fields:{}},unrelatedTitle).facts.darwinStoreId,undefined);
});

test('conflicting captured dealership identities stay unresolved through repeated enrichment and native prepare/commit', async () => {
  const f = fixture(), read = f.api.enrichRead({facts:{darwinStoreId:'103',vxCapturedStoreName:'Lexus Southwest Houston'},fields:{}});
  assert.equal(read.facts.darwinStoreId,undefined);assert.equal(read.facts.vxStoreMatchConflict,true);
  f.api.enrichRead(read);
  assert.equal(read.facts.darwinStoreId,undefined);assert.match(read.facts.vxStoreMatchReview,/conflicting/);
  const token = f.token();await f.context.VXDealSession.prepare(token,read.facts,read.fields,[]);f.context.VXDealSession.committed(token);f.context.v38RenderManager();
  assert.equal(f.context.VXDealerIdentity.snapshot().storeId,'');
  assert.equal(f.doc.getElementById('v50StoreId').value,'');assert.equal(f.doc.getElementById('vxManagerRegion').value,'');
  assert.equal(f.context.v34Deal.facts.vxStoreMatchConflict,true);
  assert.match(f.context.v34Deal.facts.vxStoreMatchReview,/conflicting/);
  assert.equal(f.context.VXDealerIdentity.selectStore('103'),true,'the manager can explicitly resolve the conflict');
  assert.equal(f.context.VXDealerIdentity.snapshot().name,'Lexus of Clear Lake');
});

test('the exact Darwin screenshot header fills store 125 and McCall through native import', async () => {
  const f = fixture(), name = 'Group 1 Chevrolet Spring';
  const lines = [row('FI DASHBOARD', 209, 126, 23), row(name, 209, 151, 11), row('Customer', 100, 235, 16)];
  f.setRead({facts: {vin: '1G1YB2D45R5103813', darwinDealNumber: 'QA518', vxCapturedStoreName: name}, fields: {}});
  const read = f.context.v58ExtractDeal({}, [], lines, null);
  assert.equal(f.calls.parser, 1);
  for (const data of [read.facts, read.fields]) {
    assert.equal(data.darwinStoreId, '125');assert.equal(data.dealershipName, name);assert.equal(data.dealershipRegion, 'McCall');
  }
  assert.equal(read.facts.vxCapturedStoreName, name);
  const headerOnly = f.api.enrichRead({facts: {}, fields: {}}, lines);
  assert.equal(headerOnly.facts.darwinStoreId, '125');assert.equal(headerOnly.fields.dealershipRegion, 'McCall');
  const token = f.token();await f.context.VXDealSession.prepare(token, read.facts, read.fields, []);f.context.VXDealSession.committed(token);
  f.context.v38RenderManager();
  assert.equal(f.context.VXDealerIdentity.snapshot().storeId, '125');
  assert.equal(f.doc.getElementById('v50StoreId').value, '125');
  assert.equal(f.doc.getElementById('vxManagerRegion').value, 'McCall');
  assert.equal(f.doc.getElementById('vxQuickStoreSearch').value, name);
  assert.equal(f.context.state.form.dealershipName, name);assert.equal(f.context.v34Deal.facts.dealershipName, name);
  assert.equal(f.context.v34Deal.products[0].price, 4000);assert.equal(f.doc.getElementById('v46CurrentAmount').textContent, '$800.00');
});

test('Darwin Lexus Southwest header fills store 102, canonical dealership name and McCall through native import', async () => {
  const f = fixture(), name = 'Lexus Southwest Houston';
  const lines = [row('FI DASHBOARD', 209, 126, 23), row(name, 209, 151, 11), row('Customer', 100, 235, 16)];
  const read = f.context.v58ExtractDeal({}, [], lines, null);
  assert.equal(f.calls.parser, 1);
  for (const data of [read.facts, read.fields]) {
    assert.equal(data.darwinStoreId, '102');assert.equal(data.dealershipName, 'Sterling McCall Lexus');assert.equal(data.dealershipRegion, 'McCall');
  }
  assert.equal(read.facts.vxCapturedStoreName, name);
  const typo = f.api.enrichRead({facts: {}, fields: {}}, [row('FI DASHBOARD', 209, 126, 23), row('Lexus Southwest Housten', 209, 151, 11)]);
  assert.equal(typo.facts.darwinStoreId, '102');assert.equal(typo.fields.dealershipName, 'Sterling McCall Lexus');
  const token = f.token();await f.context.VXDealSession.prepare(token, read.facts, read.fields, []);f.context.VXDealSession.committed(token);
  f.context.v38RenderManager();
  assert.equal(f.context.VXDealerIdentity.snapshot().storeId, '102');
  assert.equal(f.doc.getElementById('v50StoreId').value, '102');assert.equal(f.doc.getElementById('vxManagerRegion').value, 'McCall');
  assert.equal(f.doc.getElementById('vxQuickStoreSearch').value, 'Sterling McCall Lexus');
  assert.equal(f.context.state.form.dealershipName, 'Sterling McCall Lexus');assert.equal(f.context.v34Deal.facts.dealershipName, 'Sterling McCall Lexus');
  assert.equal(f.context.v34Deal.products[0].price, 4000);assert.equal(f.doc.getElementById('v46CurrentAmount').textContent, '$800.00');
  assert.equal(f.context.state.form.taxstate, undefined, 'store identity does not infer a tax state');
});

test('rebranded and ledger names share one store while cross-store alias collisions and capture conflicts remain unresolved', () => {
  const f = fixture();
  const both = f.api.enrichRead({facts: {vxCapturedStoreName: 'Group 1 Chevrolet Spring', dealershipName: 'Sterling McCall Chevrolet'}, fields: {}});
  assert.equal(both.facts.darwinStoreId, '125');assert.equal(both.facts.vxStoreMatchReview, undefined);
  const conflict = f.api.enrichRead({facts: {darwinStoreId: '327', vxCapturedStoreName: 'Group 1 Chevrolet Spring'}, fields: {}});
  assert.equal(conflict.facts.darwinStoreId, undefined);assert.match(conflict.facts.vxStoreMatchReview, /conflicting/);
  const duplicate = fixture({directory: [{id: '900', name: 'Group 1 Chevrolet Spring', region: 'Another region'}]});
  const match = duplicate.api.matchName('Group 1 Chevrolet Spring', {ocr: true});
  assert.equal(match.match, null);assert.deepEqual(plain(match.candidates).sort(), ['125', '900']);
  const read = duplicate.api.enrichRead({facts: {vxCapturedStoreName: 'Group 1 Chevrolet Spring'}, fields: {}});
  assert.equal(read.facts.darwinStoreId, undefined);assert.match(read.facts.vxStoreMatchReview, /More than one dealership/);
});

test('both store names remain searchable when an imported directory controls the current display details', () => {
  const f = fixture();
  for (const name of ['Group 1 Chevrolet Spring', 'Group1 Chevrolet Spring', 'Sterling McCall Chevrolet', '125 McCall']) {
    const matches = f.api.search(name);
    assert.equal(matches.length, 1, name);assert.equal(matches[0].storeId, '125');assert.equal(matches[0].name, 'Group 1 Chevrolet Spring');
  }
  assert.equal(f.api.search('').length, 145, 'aliases do not create duplicate stores');
  const override = fixture({directory: [{id: '125', name: 'Confirmed local display', region: 'Confirmed region'}]});
  for (const name of ['Group 1 Chevrolet Spring', 'Sterling McCall Chevrolet']) {
    const match = override.api.matchName(name).match;
    assert.equal(match?.storeId, '125');assert.equal(match.name, 'Confirmed local display');assert.equal(match.region, 'Confirmed region');
    assert.equal(override.api.search(name)[0].name, 'Confirmed local display');
  }
});

test('does not mine a dealership name out of product or customer body text', () => {
  const f = fixture(), lines = [row('Dashboard', 50, 30), row('Customer Alex Morgan', 50, 180), row('Sterling McCall Chevrolet', 50, 300)];
  const read = f.api.enrichRead({facts: {}, fields: {}}, lines);
  assert.equal(read.facts.darwinStoreId, undefined);
  assert.equal(f.api.headerNames([row('GM VSC Sterling McCall Chevrolet', 50, 300)]).length, 0);
});

test('canonical store numbers and names agree, conflicts remain visible, and region disagreements are never guessed', () => {
  const f = fixture();
  let read = f.api.enrichRead({facts: {darwinStoreId: '00125'}, fields: {}});
  assert.equal(read.facts.darwinStoreId, '125');assert.equal(read.fields.dealershipRegion, 'McCall');
  read = f.api.enrichRead({facts: {darwinStoreId: '125', vxCapturedStoreName: 'Ira Ford Auburn'}, fields: {}});
  assert.equal(read.facts.darwinStoreId, undefined);assert.match(read.facts.vxStoreMatchReview, /conflicting/);
  for (const id of ['202','209','403']) {
    const missing = f.context.VXStoreDirectory.rows.find(row => row.id === id);
    read = f.api.enrichRead({facts: {vxCapturedStoreName: missing.name}, fields: {}});
    assert.equal(read.facts.darwinStoreId, id);assert.equal(read.facts.dealershipRegion, '');
  }
  const conflict = fixture({directory: [{id: '263', name: 'Rivertown Buick GMC', region: 'Confirmed A'}, {id: '263', name: 'Rivertown Buick GMC', region: 'Confirmed B'}]});
  read = conflict.api.enrichRead({facts: {vxCapturedStoreName: 'Rivertown Buick GMC'}, fields: {}});
  assert.equal(read.facts.darwinStoreId, '263');assert.equal(read.facts.dealershipRegion, '');
});

test('the supplied ledger repairs missing regions through capture and current-deal lookup', async () => {
  const f = fixture();
  for (const [name,id,region] of [['Rivertown Buick GMC','263','Southeast'],['Pat Peck Honda','233','Southeast'],['Honda of Bay County','555','North Atlantic'],['BMW of Mobile','582','North Atlantic']]) {
    const read = f.api.enrichRead({facts: {vxCapturedStoreName: name}, fields: {}});
    assert.equal(read.facts.darwinStoreId, id);assert.equal(read.fields.dealershipRegion, region);
    const token = {...f.token(), choice: 'new'};
    await f.context.VXDealSession.prepare(token, read.facts, read.fields, []);f.context.VXDealSession.committed(token);
    assert.equal(f.doc.getElementById('vxManagerRegion').value, region);
  }
  const saved = fixture({storeId: '263'});
  saved.context.state.form._vxDealerIdentity = {version: 1, storeId: '263', name: 'Rivertown Buick GMC', region: '', manual: false, regionConflict: true};
  saved.context.v38RenderManager();
  assert.equal(saved.context.VXDealerIdentity.snapshot().region, 'Southeast');
  saved.context.VXDealerIdentity.save({storeId: '263', name: 'Confirmed local display', region: 'Manager-confirmed region'});
  saved.context.v38RenderManager();
  assert.equal(saved.context.VXDealerIdentity.snapshot().region, 'Manager-confirmed region');
});

test('captured stores with no supplied ledger region display their identity and an explicit unconfirmed region', async () => {
  for (const id of ['202','209','403']) {
    const f = fixture(), store = f.context.VXStoreDirectory.rows.find(row => row.id === id);
    const lines = [row('FI DASHBOARD',209,126,23),row(store.name,209,151,11)];
    const read = f.context.v58ExtractDeal({},lines.flatMap(line => line.words),lines,null);
    const token = f.token();await f.context.VXDealSession.prepare(token,read.facts,read.fields,[]);f.context.VXDealSession.committed(token);
    assert.equal(f.doc.getElementById('v50StoreId').value,id);
    assert.equal(f.doc.getElementById('vxQuickStoreSearch').value,store.name);
    const region = f.doc.getElementById('vxManagerRegion');
    assert.equal(region.value,'');assert.equal(region.placeholder,'Not confirmed');
    assert.match(f.doc.getElementById('vxQuickStoreSearch').title,/Region needs confirmation/);
    assert.equal(f.context.VXDealerIdentity.snapshot().region,'');assert.equal(f.context.v34Deal.facts.dealershipRegion,'');
  }
});

test('ledger and DMS codes are searchable references without becoming tax states or replacing deal overrides', () => {
  const f = fixture({storeId: '125'});
  assert.equal(f.api.search('TX500').length, 23);
  assert.equal(f.api.search('C210651').length, 22);
  assert.equal(f.api.search('South East').length, 15);
  assert.equal(f.api.search('South West').length, 26);
  assert.ok(f.api.search('BH').some(row => row.storeId === '1'));
  assert.equal(f.api.search('607 TX600')[0].dmsAccount, 'C210551');
  assert.equal(f.api.search('KZ').find(row => row.storeId === '403').region, '');
  const input = f.doc.getElementById('vxQuickStoreSearch');input.value = 'C133248';input.dispatchEvent(new Event('input', {bubbles: true}));
  const button = f.doc.getElementById('vxQuickStoreResults').querySelector('[data-vx-quick-store-id="263"]');
  assert.match(button.textContent, /Southeast.*250 \/ 260 \/ 550.*C133248/);
  assert.equal(f.context.VXDealerIdentity.snapshot().storeId, '125');
  assert.equal(f.context.state.form.state, undefined);assert.equal(f.context.state.form.taxstate, undefined);
  const imported = fixture({directory: [{id: '555', name: 'Honda of Bay County', region: 'Confirmed region override'}]});
  const match = imported.api.search('555 C210651')[0];
  assert.equal(match.region, 'Confirmed region override');
  assert.equal(match.ledgerRegion, 'North Atlantic');
});

test('the existing parser and native import receive recovered identity with no additional recognition', async () => {
  const f = fixture();f.setRead({facts: {vin: '1G1YB2D45R5103813', vxCapturedStoreName: 'Ira Ford Auburn'}, fields: {}});
  const read = f.context.v58ExtractDeal({}, [], [], null);
  assert.equal(f.calls.parser, 1);assert.equal(read.facts.darwinStoreId, '327');
  const token = f.token();await f.context.VXDealSession.prepare(token, read.facts, read.fields, []);f.context.VXDealSession.committed(token);
  assert.equal(f.calls.prepare, 1);assert.equal(f.calls.commit, 1);
  assert.equal(f.context.VXDealerIdentity.snapshot().storeId, '327');
  assert.equal(f.context.VXDealerIdentity.snapshot().name, 'Ira Ford Auburn');
  assert.equal(f.doc.getElementById('v50StoreId').value, '327');assert.equal(f.doc.getElementById('vxManagerRegion').value, 'North East');
  assert.equal(f.doc.getElementById('vxQuickStoreSearch').value, 'Ira Ford Auburn');
  assert.equal(f.context.v34Deal.products[0].price, 4000);assert.equal(f.doc.getElementById('v46CurrentAmount').textContent, '$800.00');
});

test('an old saved screenshot name repairs an unresolved dealership while manual same-store details survive import', async () => {
  const recovered = fixture({captured: 'Sterling McCall Chevrolet'});
  assert.equal(recovered.context.VXDealerIdentity.snapshot().storeId, '125');assert.equal(recovered.doc.getElementById('vxQuickStoreSearch').value, 'Group 1 Chevrolet Spring');
  recovered.context.VXDealerIdentity.save({storeId: '125', name: 'Confirmed store display', region: 'Confirmed region'});
  const token = recovered.token(), read = recovered.api.enrichRead({facts: {vxCapturedStoreName: 'Group 1 Chevrolet Spring'}, fields: {}});
  await recovered.context.VXDealSession.prepare(token, read.facts, read.fields, []);recovered.context.VXDealSession.committed(token);recovered.context.v38RenderManager();
  assert.equal(recovered.context.VXDealerIdentity.snapshot().name, 'Confirmed store display');
  assert.equal(recovered.context.VXDealerIdentity.snapshot().region, 'Confirmed region');
  recovered.newDeal();assert.equal(recovered.context.VXDealerIdentity.snapshot().storeId, '');assert.equal(recovered.doc.getElementById('vxQuickStoreSearch').value, '');
});

test('a saved unresolved Group 1 screenshot name repairs at startup and after recall without reupload', async () => {
  const f = fixture({captured: 'Group 1 Chevrolet Spring'});
  assert.equal(f.context.VXDealerIdentity.snapshot().storeId, '125');assert.equal(f.context.VXDealerIdentity.snapshot().region, 'McCall');
  assert.equal(f.doc.getElementById('vxQuickStoreSearch').value, 'Group 1 Chevrolet Spring');
  f.newDeal();
  f.context.v34Deal.facts.vxCapturedStoreName = 'Group 1 Chevrolet Spring';
  f.context.v34Deal.facts.vxStoreMatchReview = 'Dealership name read. Search to choose its store number and region.';
  await f.context.v49Recall('QA518');
  assert.equal(f.context.VXDealerIdentity.snapshot().storeId, '125');assert.equal(f.doc.getElementById('vxManagerRegion').value, 'McCall');
  assert.equal(f.context.v34Deal.facts.vxStoreMatchReview, undefined);
  assert.equal(f.context.VXDealerIdentity.snapshot().name, 'Group 1 Chevrolet Spring');
});

test('saved unresolved Lexus Southwest names recover store 102 without replacing a manual store selection', async () => {
  const f = fixture({captured: 'Lexus Southwest Houston'});
  assert.equal(f.context.VXDealerIdentity.snapshot().storeId, '102');assert.equal(f.context.VXDealerIdentity.snapshot().region, 'McCall');
  assert.equal(f.doc.getElementById('vxQuickStoreSearch').value, 'Sterling McCall Lexus');
  f.newDeal();
  f.context.v34Deal.facts.vxCapturedStoreName = 'Lexus Southwest Housten';
  f.context.v34Deal.facts.vxStoreMatchReview = 'Dealership name read. Search to choose its store number and region.';
  await f.context.v49Recall('QA102');
  assert.equal(f.context.VXDealerIdentity.snapshot().storeId, '102');assert.equal(f.doc.getElementById('vxManagerRegion').value, 'McCall');
  assert.equal(f.context.VXDealerIdentity.snapshot().name, 'Sterling McCall Lexus');
  assert.equal(f.context.v34Deal.facts.vxStoreMatchReview, undefined);
  assert.equal(f.context.VXDealerIdentity.selectStore('103'), true);f.context.v38RenderManager();
  assert.equal(f.context.VXDealerIdentity.snapshot().storeId, '103');assert.equal(f.doc.getElementById('vxQuickStoreSearch').value, 'Lexus of Clear Lake');
});

test('an expired import token cannot enrich or mutate a newer dealership', async () => {
  const f = fixture(), token = f.token();f.newDeal();f.context.VXDealerIdentity.selectStore('125');
  const incoming = {vxCapturedStoreName: 'Ira Ford Auburn'};
  await assert.rejects(f.context.VXDealSession.prepare(token, incoming, {}, []), /stale/);
  assert.equal(incoming.darwinStoreId, undefined);assert.equal(f.context.VXDealerIdentity.snapshot().storeId, '125');
});

test('native same-deal commit preserves an explicit store-number override while a new-deal capture replaces it', async () => {
  const f = fixture({storeId: '125'});
  assert.equal(f.context.VXDealerIdentity.selectStore('327'), true);
  assert.equal(f.context.state.form._vxManualFields.darwinStoreId, '327');
  let token = f.token(), read = f.api.enrichRead({facts: {vxCapturedStoreName: 'Group 1 Chevrolet Spring'}, fields: {}});
  await f.context.VXDealSession.prepare(token, read.facts, read.fields, []);
  assert.equal(token.choice, 'same');
  f.context.VXDealSession.committed(token);
  assert.equal(f.context.VXDealerIdentity.snapshot().storeId, '327');
  assert.equal(f.context.VXDealerIdentity.snapshot().name, 'Ira Ford Auburn');
  assert.equal(f.context.state.form._vxManualFields.darwinStoreId, '327');
  assert.equal(f.doc.getElementById('v50StoreId').value, '327');
  token = {...f.token(), choice: 'new'};read = f.api.enrichRead({facts: {vxCapturedStoreName: 'Sterling McCall Chevrolet'}, fields: {}});
  await f.context.VXDealSession.prepare(token, read.facts, read.fields, []);f.context.VXDealSession.committed(token);
  assert.equal(f.context.VXDealerIdentity.snapshot().storeId, '125');
  assert.equal(f.context.VXDealerIdentity.snapshot().name, 'Group 1 Chevrolet Spring');
  assert.equal(f.context.state.form._vxManualFields.darwinStoreId, undefined);
  const old = f.token();f.newDeal();f.context.VXDealerIdentity.selectStore('327');
  assert.throws(() => f.context.VXDealSession.committed(old), /stale/);
  assert.equal(f.context.VXDealerIdentity.snapshot().storeId, '327');
});

test('header search finds number, full name and region without changing the current deal until selection', () => {
  const f = fixture({storeId: '125'}), input = f.doc.getElementById('vxQuickStoreSearch'), results = f.doc.getElementById('vxQuickStoreResults');
  assert.equal(input.getAttribute('aria-label'), 'Search Store Ledger by number, name, or region');
  assert.equal(f.api.search('#327')[0].storeId, '327');
  assert.equal(f.api.search('00327')[0].storeId, '327');assert.ok(f.api.search('NorthEast').some(row => row.storeId === '327'));
  assert.equal(f.api.search('Store125')[0].storeId, '125');assert.equal(f.api.search('Store #125')[0].storeId, '125');assert.equal(f.api.search('125 McCall')[0].storeId, '125');
  assert.equal(f.api.search('').length, 145);
  assert.ok(f.api.search('McCall').some(row => row.storeId === '125'));assert.equal(f.api.search('Ira Ford Auburn')[0].storeId, '327');
  input.value = '327';input.dispatchEvent(new Event('input', {bubbles: true}));
  assert.equal(f.context.VXDealerIdentity.snapshot().storeId, '125');assert.equal(results.hidden, false);
  const button = results.querySelector('button');assert.match(button.getAttribute('aria-label'), /327.*Ira Ford Auburn.*North East/);
  button.click();
  assert.equal(f.context.VXDealerIdentity.snapshot().storeId, '327');assert.equal(input.value, 'Ira Ford Auburn');assert.equal(results.hidden, true);
  assert.equal(f.doc.getElementById('v50StoreId').value, '327');assert.equal(f.doc.getElementById('vxManagerRegion').value, 'North East');
});

test('the store picker is an independent listbox instead of inheriting compact header button layout', () => {
  const f = fixture({storeId: '125'}), input = f.doc.getElementById('vxQuickStoreSearch');
  input.value = '12';input.dispatchEvent(new Event('input', {bubbles: true}));
  const results = f.doc.getElementById('vxQuickStoreResults'), list = f.doc.getElementById('vxQuickStoreList');
  assert.equal(results.parentElement, f.doc.body);
  assert.equal(f.doc.getElementById('vxManagerLocation').querySelector('#vxQuickStoreResults'), null);
  assert.equal(input.getAttribute('role'), 'combobox');assert.equal(input.getAttribute('aria-controls'), list.id);
  assert.equal(input.getAttribute('aria-expanded'), 'true');assert.equal(list.getAttribute('role'), 'listbox');
  const options = list.querySelectorAll('button');
  assert.ok(options.length > 1);
  for (const option of options) {
    assert.equal(option.getAttribute('role'), 'option');
    assert.equal(option.id, 'vxStoreOption' + option.dataset.vxQuickStoreId);
    assert.ok(option.textContent.includes(option.dataset.vxQuickStoreId));
  }
  assert.equal(f.context.VXDealerIdentity.snapshot().storeId, '125');
});

test('arrow navigation retains search focus and changes a store only when Enter confirms the active result', () => {
  const f = fixture({storeId: '327'}), input = f.doc.getElementById('vxQuickStoreSearch');
  const press = key => input.dispatchEvent(new Event('keydown', {key, bubbles: true}));
  input.focus();input.dispatchEvent(new Event('focus', {bubbles: false}));
  input.value = '12';input.dispatchEvent(new Event('input', {bubbles: true}));
  press('Enter');assert.equal(f.context.VXDealerIdentity.snapshot().storeId, '327', 'ambiguous typing alone cannot select a store');
  press('ArrowDown');assert.equal(input.getAttribute('aria-activedescendant'), 'vxStoreOption123');
  press('ArrowDown');assert.equal(input.getAttribute('aria-activedescendant'), 'vxStoreOption124');
  press('ArrowDown');assert.equal(input.getAttribute('aria-activedescendant'), 'vxStoreOption125');
  press('ArrowUp');assert.equal(input.getAttribute('aria-activedescendant'), 'vxStoreOption124');
  press('ArrowDown');
  assert.equal(f.doc.activeElement, input);
  assert.equal(f.context.VXDealerIdentity.snapshot().storeId, '327');
  assert.equal(f.doc.getElementById('vxStoreOption125').getAttribute('aria-selected'), 'true');
  press('Enter');
  assert.equal(f.context.VXDealerIdentity.snapshot().storeId, '125');
  assert.equal(f.doc.getElementById('vxManagerRegion').value, 'McCall');
  assert.equal(input.value, 'Group 1 Chevrolet Spring');
  assert.equal(f.doc.getElementById('vxQuickStoreResults').hidden, true);
  assert.equal(input.getAttribute('aria-expanded'), 'false');
  assert.equal(input.getAttribute('aria-activedescendant'), null);
});

test('Escape and Tab dismiss lookup drafts without replacing the current dealership or trapping Tab', () => {
  for (const key of ['Escape', 'Tab']) {
    const f = fixture({storeId: '125'}), input = f.doc.getElementById('vxQuickStoreSearch');
    const before = plain(f.context.state.form);
    input.focus();input.dispatchEvent(new Event('focus', {bubbles: false}));
    input.value = '327';input.dispatchEvent(new Event('input', {bubbles: true}));
    input.dispatchEvent(new Event('keydown', {key: 'ArrowDown', bubbles: true}));
    const event = new Event('keydown', {key, bubbles: true});input.dispatchEvent(event);
    assert.equal(f.doc.getElementById('vxQuickStoreResults').hidden, true, key);
    assert.equal(input.getAttribute('aria-expanded'), 'false', key);
    assert.equal(input.getAttribute('aria-activedescendant'), null, key);
    assert.equal(input.value, 'Group 1 Chevrolet Spring', key);
    assert.deepEqual(plain(f.context.state.form), before, key);
    if (key === 'Tab') assert.ok(!event.defaultPrevented, 'the browser keeps ordinary Tab navigation');
  }
});

test('Enter selects an exact Store Ledger number even with a prefix and other matches', () => {
  const f = fixture({storeId: '125',directory: [{id:'900',name:'327 Demo Dealership',region:'Demo'}]});
  const input = f.doc.getElementById('vxQuickStoreSearch');
  input.value = 'Store #327';
  input.dispatchEvent(new Event('input', {bubbles:true}));
  assert.ok(f.api.search(input.value).length>1);
  const event = new Event('keydown', {bubbles:true});
  event.key = 'Enter';
  input.dispatchEvent(event);
  assert.equal(f.context.VXDealerIdentity.snapshot().storeId,'327');
});

test('empty results and an in-flight screenshot cannot accidentally commit a keyboard or pointer selection', () => {
  const f = fixture({storeId: '125'}), input = f.doc.getElementById('vxQuickStoreSearch'), results = f.doc.getElementById('vxQuickStoreResults');
  const press = key => input.dispatchEvent(new Event('keydown', {key, bubbles: true}));
  input.value = 'NoSuchDealershipZZQ';input.dispatchEvent(new Event('input', {bubbles: true}));
  press('ArrowDown');press('ArrowUp');press('Enter');
  assert.equal(f.context.VXDealerIdentity.snapshot().storeId, '125');
  assert.equal(input.getAttribute('aria-activedescendant'), null);
  assert.equal(results.querySelectorAll('button').length, 0);
  input.value = '327';input.dispatchEvent(new Event('input', {bubbles: true}));
  press('ArrowDown');f.context.v59QC.importBusy = true;
  press('Enter');assert.equal(f.context.VXDealerIdentity.snapshot().storeId, '125');
  results.querySelector('[data-vx-quick-store-id="327"]').click();
  assert.equal(f.context.VXDealerIdentity.snapshot().storeId, '125');
  assert.match(results.textContent, /Finish the current screenshot or recall/);
  f.context.v59QC.importBusy = false;press('Enter');
  assert.equal(f.context.VXDealerIdentity.snapshot().storeId, '327');
});

test('cached lookup observes imported names, regions and IDs edited in place', () => {
  const directory = [{id: '900', name: 'Hillcrest Kia', region: 'North Valley'}], f = fixture({directory});
  assert.equal(f.api.search('Hillcrest Kia')[0].storeId, '900');
  assert.equal(f.api.matchName('Hillcrest Kia').match.region, 'North Valley');
  directory[0].name = 'River Kia';directory[0].region = 'South Valley';
  assert.equal(f.api.search('Hillcrest Kia').length, 0);assert.equal(f.api.matchName('Hillcrest Kia').match, null);
  assert.equal(f.api.search('River Kia')[0].region, 'South Valley');
  assert.equal(f.api.search('South Valley')[0].storeId, '900');
  directory[0].id = '901';
  assert.equal(f.api.matchName('River Kia').match.storeId, '901');
  assert.ok(!f.api.search('900').some(row => row.storeId === '900'));
  directory.push({id: '901', name: 'Competing Kia', region: 'Other Region'});
  assert.equal(f.api.matchName('River Kia').match, null, 'cache refresh must preserve an imported identity conflict');
  assert.equal(f.api.search('901')[0].conflict, true);
});

test('search drafts survive normal redraws and stale results cannot change a new deal', () => {
  const f = fixture({storeId: '125'}), input = f.doc.getElementById('vxQuickStoreSearch'), results = f.doc.getElementById('vxQuickStoreResults');
  input.value = '327';input.dispatchEvent(new Event('input', {bubbles: true}));const oldButton = results.querySelector('button');
  f.context.v38RenderManager();assert.equal(input.value, '327');assert.equal(results.hidden, false);
  f.newDeal();assert.equal(input.value, '');assert.equal(results.hidden, true);oldButton.click();
  assert.equal(f.context.VXDealerIdentity.snapshot().storeId, '');
  assert.equal(input.getAttribute('aria-expanded'), 'false');assert.equal(input.getAttribute('aria-activedescendant'), null);
  input.dispatchEvent(new Event('keydown', {key: 'Enter', bubbles: true}));
  assert.equal(f.context.VXDealerIdentity.snapshot().storeId, '', 'stale keyboard choice cannot select a store for the next deal');
});

test('repeated mounting preserves native controls, drafts and one header lookup, and skips customer documents', () => {
  const f = fixture({storeId: '125'}), store = f.doc.getElementById('v50StoreId'), draft = f.doc.getElementById('privateDraft');
  draft.value = 'still editing';
  for (let n = 0; n < 5; n++) {f.context.v38RenderManager();f.context.v38OpenManager();f.api.mount();}
  runInContext(addon, f.context);
  assert.equal(f.doc.getElementById('v50StoreId'), store);assert.equal(f.doc.getElementById('privateDraft'), draft);assert.equal(draft.value, 'still editing');
  assert.equal(f.doc.querySelectorAll('#vxManagerDealershipName').length, 1);assert.equal(f.doc.querySelectorAll('#vxDealershipWorkflowStyles').length, 1);
  const customer = fixture({privateManager: false});assert.equal(customer.doc.getElementById('vxManagerDealershipName'), null);
});

test('a captured number absent from the ledger cannot be overwritten by a conflicting verified name', async () => {
  const f = fixture();
  const read = f.api.enrichRead({facts: {darwinStoreId: '990', vxCapturedStoreName: 'Lexus Southwest Houston'}, fields: {}});
  assert.equal(read.facts.darwinStoreId, undefined);
  assert.equal(read.facts.vxStoreMatchConflict, true);
  assert.match(read.facts.vxStoreMatchReview, /990/);
  assert.match(read.facts.vxStoreMatchReview, /Lexus Southwest Houston.*102/);
  const token = f.token();
  await f.context.VXDealSession.prepare(token, read.facts, read.fields, []);
  f.context.VXDealSession.committed(token);
  f.context.v38RenderManager();
  const review = f.doc.getElementById('vxStoreCaptureReview');
  assert.equal(review.hidden, false);
  assert.equal(review.textContent, read.facts.vxStoreMatchReview);
  assert.equal(f.context.VXDealerIdentity.snapshot().storeId, '');
  f.context.VXDealerIdentity.selectStore('102');
  f.context.v38RenderManager();
  assert.equal(review.hidden, true);
});

test('a successful recall clears only the blank-deal instructions and preserves validation warnings', async () => {
  const f=fixture();
  for (const [id,text] of [
    ['vxDealSessionStatus','New deal ready. Paste a Darwin screenshot or choose a file.'],
    ['v41ManagerMessage','Check the APR before presenting.'],
    ['vxCustomerWindowStatus','Customer window ready for the next deal.'],
  ]) {
    const note=f.doc.createElement('small');note.id=id;note.textContent=text;f.doc.body.append(note);
  }
  assert.equal(await f.context.v49Recall('820001'),true);
  assert.equal(f.doc.getElementById('vxDealSessionStatus').textContent,'');
  assert.equal(f.doc.getElementById('v41ManagerMessage').textContent,'Check the APR before presenting.');
  assert.equal(f.doc.getElementById('vxCustomerWindowStatus').textContent,'Ready to present the recalled deal.');
});


test('Sterling Hyundai searches the canonical Ledger and conflicting store evidence stays unresolved', () => {
  const f = fixture();
  const hit=f.api.matchName('Sterling Hyundai').match;
  assert.equal(hit?.storeId,'115');
  assert.equal(hit?.name,'Sterling McCall Hyundai');
  assert.equal(hit?.region,'McCall');
  assert.deepEqual(plain(f.api.search('Sterling Hyundai').map(x=>x.storeId)),['115']);
  assert.equal(f.api.matchName('Hyundai',{ocr:true}).match,null);
  const conflict=f.api.enrichRead({facts:{},fields:{}},[
    row('Cash Transaction Dashboard',80,30),row('Sterling Hyundai',80,52),
    row('Store Number: 103',80,74)
  ]);
  assert.equal(conflict.fields.darwinStoreId,undefined);
  assert.match(conflict.facts.vxStoreMatchReview,/conflicting.*103.*115/i);
  const body=f.api.enrichRead({facts:{},fields:{}},[
    row('Customer information',80,30),row('Sterling Hyundai',80,300)
  ]);
  assert.equal(body.fields.darwinStoreId,undefined);
});
