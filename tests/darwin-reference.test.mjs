import test from 'node:test';
import assert from 'node:assert/strict';
import '../lib/darwin-reference.js';

const {read, collect, apply, snapshot} = globalThis.VXDarwinReference;
const vin = '1HGCM82633A004352';
const vehicle = {vin, darwinDealNumber: '4210', darwinStoreId: '125'};

function fixture(scale = 1, shift = 0) {
  const word = (text, x, y) => ({text, x0: (x + shift) * scale, x1: (x + shift + text.length * 5) * scale,
    y0: (y - 5) * scale, y1: (y + 5) * scale});
  const line = (y, contents, x = 800) => {
    const words = contents.split(' ').map(text => {const item = word(text, x, y);x += text.length * 5 + 4;return item;});
    return {y: y * scale, words: [word('Unrelated Left Panel', 720, y), ...words]};
  };
  return [
    line(250, vin, 828), line(280, '3 Years / 36,000 miles Basic Warranty'),
    line(298, '5 Years / 60,000 miles Roadside'), line(315, 'Warranty'),
    line(333, '5 Years / 0 miles Rust Warranty'), line(362, 'Deal Factors', 820),
    line(384, 'GAP Insurance'), line(401, 'Amount Financed is greater than 80%'),
    line(416, 'of the Purchase Price.'), line(438, 'Vehicle Recovery'), line(454, 'Top 50 NICB hotspot'),
    line(486, 'Previously Purchased', 820), line(514, 'No previous purchases found'),
    line(551, 'Similar Customers', 820), line(570, 'Also Purchased:'),
    line(597, 'Tire & Wheel Coverage 15%'), line(643, 'Latest Interview', 820),
    line(667, 'Interview Not Yet'), line(681, 'Completed.')
  ];
}

test('Darwin sidebar reads five sections across zoom and shifted columns', () => {
  for (const [scale, shift] of [[1, 0], [.6, 140], [2, 65]]) {
    const response = read(fixture(scale, shift));
    assert.equal(response.vin, vin);
    assert.deepEqual(response.rows.coverage, [
      {name: 'Basic Warranty', term: '3 Years', miles: '36,000'},
      {name: 'Roadside Warranty', term: '5 Years', miles: '60,000'},
      {name: 'Rust Warranty', term: '5 Years', miles: '0'}
    ]);
    assert.match(response.rows.factors[0].detail, /80%/);
    assert.match(response.rows.factors[1].detail, /50 NICB/);
    assert.deepEqual(response.rows.previous, []);
    assert.deepEqual(response.rows.similar, [{name: 'Tire & Wheel Coverage', percent: 15}]);
    assert.equal(response.rows.interview, 'Not yet completed');
  }
  assert.equal(read(fixture().slice(0, 5)), null);
});

test('conflicts drop the affected section and cannot carry data across deals', () => {
  const fromImage = read(fixture());
  const form = {...vehicle};
  assert.equal(apply(form, collect([fromImage], vin), vehicle, false), true);
  assert.deepEqual(snapshot(form), fromImage.rows);
  assert.deepEqual(snapshot({...form, darwinDealNumber: '4211'}), {});
  assert.deepEqual(snapshot({...form, darwinStoreId: '126'}), {});
  assert.deepEqual(snapshot({...form, vin: '1M8GDM9AXKP042788'}), {});
  const update = collect([fromImage, {...fromImage, rows: {interview: 'Completed'}}], vin);
  assert.equal(apply(form, update, vehicle, true), true);
  assert.equal(snapshot(form).interview, undefined);
  assert.equal(snapshot(form).coverage.length, 3);
  assert.equal(collect([fromImage], '1M8GDM9AXKP042788'), null);
  assert.equal(apply(form, collect([{...fromImage, vin: ''}], ''), {}, false), false);
});
