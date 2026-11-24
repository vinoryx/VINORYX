import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createContext, runInContext} from 'node:vm';

const script = readFileSync(new URL('../lib/store-directory.js', import.meta.url), 'utf8');
const sourceSha256 = '4a67e16011ee23d426aafebc9d35e91ff52c2a91f14f2e42a4ec85270a304743';
// Independent projection of both store columns in the supplied November 19 ledger.
// Staff columns are excluded. This checksum keeps the complete 145-store match
// test reproducible when the original uploaded Markdown is not on the machine.
const ledgerSha256 = '12ea442afffd8e5618dc66af018a7f7161964f70e80bf0a8bc9f7886c58f5e7b';
const hash = data => createHash('sha256').update(data).digest('hex');
const plain = value => JSON.parse(JSON.stringify(value));
function fixture() {
  const context = createContext({}); runInContext(script, context);
  return {context, directory: context.VXStoreDirectory};
}
function projection(rows) {
  return [...rows].sort((a, b) => Number(a.id) - Number(b.id)).map(row =>
    Object.fromEntries(['id','name','ledgerCode','dmsRegion'].map(key => [key, row[key]])));
}

test('all 145 store identities and source codes match the reconciled ledger exactly', () => {
  const {directory} = fixture(), rows = plain(directory.rows);
  assert.equal(rows.length, 145); assert.equal(directory.count, 145);
  assert.equal(new Set(rows.map(row => row.id)).size, 145);
  assert.equal(hash(JSON.stringify(projection(rows))), ledgerSha256);
  if (process.env.VINORYX_STORE_LEDGER_SOURCE) {
    const raw = readFileSync(process.env.VINORYX_STORE_LEDGER_SOURCE);
    assert.equal(hash(raw), sourceSha256, 'the optional attachment must be the audited source');
    const left = [], right = [];
    for (const line of raw.toString('utf8').split(/\r?\n/)) {
      const cells = line.split('|').slice(1, -1).map(cell => cell.trim());
      if (cells.length !== 10) continue;
      for (const [target, column, codeColumn] of [[left,4,3], [right,9,8]]) {
        const match = /^(\d+)\s+(.+)$/.exec(cells[column]); if (!match) continue;
        target.push({id:match[1], name:match[2], ledgerCode:cells[codeColumn], ...(column === 4 ? {dmsRegion:cells[5]} : {})});
      }
    }
    assert.equal(left.length, 145); assert.equal(right.length, 145);
    assert.equal(new Set(left.map(row => row.id)).size, 145);
    assert.equal(new Set(right.map(row => row.id)).size, 145);
    const byID = new Map(right.map(row => [row.id,row]));
    for (const {id,name,ledgerCode} of left) assert.deepEqual(byID.get(id), {id,name,ledgerCode});
    assert.deepEqual(projection(rows), projection(left));
  }
});

test('the explicit ledger resolves all 16 formerly unresolved region assignments', () => {
  const {directory} = fixture(), byID = new Map(directory.rows.map(row => [row.id,row]));
  const expected = {
    '233':['Pat Peck Honda','Southeast'], '251':['World Toyota','Southeast'],
    '253':['Jim Tidwell Ford','Southeast'], '258':['Mercedes-Benz of Augusta','Southeast'],
    '259':['Rivertown Ford','Southeast'], '261':['Rivertown Toyota','Southeast'],
    '263':['Rivertown Buick GMC','Southeast'], '264':['Rivertown Subaru of Columbus','Southeast'],
    '266':['Mercedes-Benz of Buckhead','Southeast'],
    '555':['Honda of Bay County','North Atlantic'], '556':['VW of Panama City','North Atlantic'],
    '558':['Audi North Miami','North Atlantic'], '559':['Estero Bay Chevrolet','North Atlantic'],
    '560':['Lexus of Fort Myers','North Atlantic'], '561':['Acura of Fort Myers','North Atlantic'],
    '582':['BMW of Mobile','North Atlantic'],
  };
  for (const [id,[name,region]] of Object.entries(expected)) {
    const row = byID.get(id);
    assert.equal(row.name, name); assert.equal(row.region, region);
    assert.equal(row.regionConflict, false); assert.equal(row.regionStatus, 'confirmed');
  }
  assert.equal(byID.get('607').region, 'North Texas');
});

test('all nine DMS groups retain exact ledger account, tenant codes and counts', () => {
  const {directory} = fixture();
  const expected = {
    Howard:['OK25, KS50','C133043',14], McCall:['TX500','C143091',23],
    Southeast:['250, 260, 550','C133248',15], 'North Atlantic':['NJ780','C210651',22],
    'North East':['MA300','C134341',21], 'South Central':['TX400','C211092',9],
    Southwest:['TX525','C135277',26], 'North Texas':['TX600','C210551',7],
    West:['CA700','C137585',5],
  };
  assert.equal(directory.rows.filter(row => row.regionStatus === 'confirmed').length, 142);
  for (const [region,[codes,account,count]] of Object.entries(expected)) {
    const members = directory.rows.filter(row => row.region === region);
    assert.equal(members.length, count, region);
    for (const row of members) {
      assert.equal(row.dmsRegion, `${region} (${codes}) [${account}]`);
      assert.deepEqual(plain(row.dmsCodes), codes.split(', '));
      assert.equal(row.dmsAccount, account);
    }
  }
  assert.equal(directory.rows.some(row => ['South East','South West'].includes(row.region)), false);
});

test('the three source blanks stay missing without row or geographic fill-down', () => {
  const {directory} = fixture(), missing = directory.rows.filter(row => row.regionStatus === 'missing');
  assert.deepEqual(plain(missing.map(row => row.id)), ['202','209','403']);
  assert.equal(directory.unresolvedCount, 3);
  assert.deepEqual(plain(directory.unresolvedStoreIds), ['202','209','403']);
  for (const row of missing) {
    assert.equal(row.region, ''); assert.equal(row.dmsRegion, '');
    assert.equal(row.dmsAccount, ''); assert.deepEqual(plain(row.dmsCodes), []);
    assert.equal(row.regionConflict, false, 'a blank is missing, not contradictory evidence');
  }
  assert.equal(directory.rows.some(row => row.regionConflict), false);
});

test('mixed source codes remain neutral metadata without staff or tax-state fields', () => {
  const {directory} = fixture(), byID = new Map(directory.rows.map(row => [row.id,row]));
  for (const [id,code] of Object.entries({'1':'BH','101':'SM','202':'BN','315':'IR','403':'KZ','501':'MX','209':'LA'}))
    assert.equal(byID.get(id).ledgerCode, code);
  const base = ['id','name','region','regionConflict','regionStatus','ledgerCode','dmsRegion','dmsCodes','dmsAccount'];
  const aliasFields = ['aliases','aliasSource','aliasVerifiedAt'];
  for (const row of directory.rows) assert.deepEqual(Object.keys(row).sort(), [...base,
    ...(['102','115','125'].includes(row.id) ? aliasFields : []), ...(row.id === '125' ? ['displayName'] : [])].sort());
  // Florida and Alabama do not determine the DMS region: the ledger explicitly
  // assigns these to North Atlantic. No state/tax property is synthesized.
  assert.equal(byID.get('555').ledgerCode, 'FL'); assert.equal(byID.get('555').region, 'North Atlantic');
  assert.equal(byID.get('582').ledgerCode, 'AL'); assert.equal(byID.get('582').region, 'North Atlantic');
});

test('owner-confirmed Darwin Lexus aliases retain store 102 and its original ledger identity', () => {
  const {directory} = fixture(), store = directory.rows.find(row => row.id === '102');
  assert.equal(store.name, 'Sterling McCall Lexus');assert.equal(store.displayName, undefined);
  assert.deepEqual(plain(store.aliases), ['Lexus Southwest Houston', 'Lexus Southwest Housten']);
  assert.equal(store.aliasSource, 'Owner-confirmed Darwin dealership alias for store 102');
  assert.equal(store.aliasVerifiedAt, '2026-11-20');
  assert.equal(store.region, 'McCall');assert.equal(store.regionStatus, 'confirmed');
  assert.equal(store.ledgerCode, 'SM');assert.equal(store.dmsRegion, 'McCall (TX500) [C143091]');
  assert.deepEqual(plain(store.dmsCodes), ['TX500']);assert.equal(store.dmsAccount, 'C143091');
  assert.equal(Object.isFrozen(store.aliases), true);
  assert.throws(() => store.aliases.push('unverified dealership'), /extensible|read only/);
  assert.equal(directory.rows.find(row => row.id === '103').name, 'Lexus of Clear Lake');
  assert.equal(hash(JSON.stringify(projection(plain(directory.rows)))), ledgerSha256);
});

test('the verified Spring rebrand adds a current display name while preserving the original ledger identity', () => {
  const {directory} = fixture(), store = directory.rows.find(row => row.id === '125');
  assert.equal(store.name, 'Sterling McCall Chevrolet');
  assert.equal(store.displayName, 'Group 1 Chevrolet Spring');
  assert.deepEqual(plain(store.aliases), ['Group 1 Chevrolet Spring']);
  assert.equal(store.region, 'McCall');assert.equal(store.dmsRegion, 'McCall (TX500) [C143091]');
  assert.equal(store.aliasSource, 'https://www.group1chevroletspring.com/about-us/group-1-rebrand/');
  assert.equal(store.aliasVerifiedAt, '2026-11-19');
  assert.equal(Object.isFrozen(store.aliases), true);
  assert.throws(() => store.aliases.push('unverified dealership'), /extensible|read only/);
  assert.equal(directory.rows.filter(row => row.displayName).length, 1, 'other ledger stores are not renamed speculatively');
  assert.equal(hash(JSON.stringify(projection(plain(directory.rows)))), ledgerSha256);
});

test('ledger provenance and nested arrays remain immutable and reload-safe', () => {
  const {context,directory} = fixture();
  assert.equal(directory.version, '5.10.18');
  assert.equal(directory.source, 'user-provided Group 1 store ledger');
  assert.equal(directory.sourceDate, '2026-11-19');
  assert.equal(directory.sourceLibraryFileId, 'libfile_e462de53312481918f98eaab5de608c4');
  assert.equal(directory.sourceSha256, sourceSha256);
  assert.equal(Object.isFrozen(directory), true); assert.equal(Object.isFrozen(directory.rows), true);
  assert.equal(Object.isFrozen(directory.unresolvedStoreIds), true);
  for (const row of directory.rows) {
    assert.equal(Object.isFrozen(row), true); assert.equal(Object.isFrozen(row.dmsCodes), true);
  }
  assert.throws(() => directory.rows[0].dmsCodes.push('unverified'), /extensible|read only/);
  runInContext(script, context); assert.equal(context.VXStoreDirectory, directory);
});
